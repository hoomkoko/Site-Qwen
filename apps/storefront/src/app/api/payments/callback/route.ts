export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIyzipay } from '@/lib/iyzipay';
import { sendBookingStatusEmail, sendGuestBookingInvite } from '@/lib/email';
import { log } from '@/lib/logger';
import { verifyCallbackSignature } from '@/lib/security';
import { logApiTrace, startRequestTrace, withTraceHeaders } from '@/lib/api-utils';
import {
  adjustOptionBookedSlotsForBooking,
  extractOptionIdFromSelection,
} from '@/lib/option-availability';

export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/payments/callback');
  try {
    const formData = await req.formData();
    const token = formData.get('token') as string;
    const bookingIdsParam = req.nextUrl.searchParams.get('bookingIds') || '';
    const sig = req.nextUrl.searchParams.get('sig') || '';
    const bookingIds = bookingIdsParam.split(',').filter(Boolean);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    if (!token) {
      const response = NextResponse.redirect(new URL('/checkout/failure?reason=no_token', baseUrl));
      logApiTrace(trace, {
        event: 'PAYMENT_CALLBACK_API',
        statusCode: 400,
        level: 'warn',
        details: { reason: 'no_token' },
      });
      return withTraceHeaders(response, trace);
    }

    if (!verifyCallbackSignature(bookingIds, sig)) {
      log('warn', 'CALLBACK_SIG_INVALID', { details: { bookingIds } });
      const response = NextResponse.redirect(
        new URL('/checkout/failure?reason=invalid_sig', baseUrl)
      );
      logApiTrace(trace, {
        event: 'PAYMENT_CALLBACK_API',
        statusCode: 400,
        level: 'warn',
        details: { reason: 'invalid_sig', bookingCount: bookingIds.length },
      });
      return withTraceHeaders(response, trace);
    }

    const iyzipay = getIyzipay();
    const result = await new Promise<Record<string, unknown>>((resolve) => {
      iyzipay.checkoutForm.retrieve(
        { locale: 'tr', token },
        (_err: unknown, res: Record<string, unknown>) => resolve(res)
      );
    });

    if (result.paymentStatus === 'SUCCESS' || result.status === 'success') {
      const returnedPrice = parseFloat((result.paidPrice ?? result.price ?? '0') as string);
      const bookings = await prisma.booking.findMany({
        where: { id: { in: bookingIds } },
        include: {
          tour: { select: { title: true, capacity: true } },
          user: { select: { id: true, name: true, email: true, isGuest: true } },
        },
      });
      const expectedTotal = bookings.reduce((sum, booking) => sum + booking.totalPrice, 0);

      if (Math.abs(returnedPrice - expectedTotal) > 0.01) {
        log('error', 'CALLBACK_PRICE_MISMATCH', {
          details: { returnedPrice, expectedTotal, bookingIds, token },
        });
        const response = NextResponse.redirect(
          new URL('/checkout/failure?reason=price_mismatch', baseUrl)
        );
        logApiTrace(trace, {
          event: 'PAYMENT_CALLBACK_API',
          statusCode: 400,
          level: 'error',
          details: { reason: 'price_mismatch', bookingCount: bookingIds.length },
        });
        return withTraceHeaders(response, trace);
      }

      const sourceCartItemIds = bookings
        .map((booking) => booking.sourceCartItemId)
        .filter((value): value is string => Boolean(value));
      const newlyPaidBookings = bookings.filter((booking) => booking.paymentStatus !== 'PAID');

      // Idempotency: if all bookings already PAID, this is a duplicate callback
      if (newlyPaidBookings.length === 0) {
        log('warn', 'CALLBACK_DUPLICATE', {
          details: { bookingIds, token, message: 'All bookings already PAID, skipping' },
        });
        const response = NextResponse.redirect(
          new URL(`/checkout/success?bookingIds=${bookingIds.join(',')}`, baseUrl)
        );
        logApiTrace(trace, {
          event: 'PAYMENT_CALLBACK_API',
          statusCode: 302,
          details: { outcome: 'duplicate_skip', bookingCount: bookingIds.length },
        });
        return withTraceHeaders(response, trace);
      }

      await prisma.$transaction(async (tx) => {
        for (const booking of newlyPaidBookings) {
          await tx.booking.update({
            where: { id: booking.id },
            data: {
              status: 'PAID',
              paymentStatus: 'PAID',
              iyzicoPaymentId: (result.paymentId as string) || null,
              iyzicoToken: token,
            },
          });

          if (booking.bookingDate) {
            const slots = booking.adultCount + booking.childCount + booking.infantCount;
            await tx.tourAvailability.upsert({
              where: { tourId_date: { tourId: booking.tourId, date: booking.bookingDate } },
              create: {
                tourId: booking.tourId,
                date: booking.bookingDate,
                totalSlots: booking.tour.capacity ?? 20,
                bookedSlots: slots,
              },
              update: {
                bookedSlots: {
                  increment: slots,
                },
              },
            });
            await adjustOptionBookedSlotsForBooking(tx, {
              tourId: booking.tourId,
              optionId: extractOptionIdFromSelection(booking.bookingOption),
              bookingDate: booking.bookingDate,
              slots,
              delta: 'increment',
              fallbackTotalSlots: booking.tour.capacity ?? 20,
            });
          }
        }

        if (sourceCartItemIds.length > 0) {
          await tx.cartReservation.deleteMany({ where: { cartItemId: { in: sourceCartItemIds } } });
          await tx.cartItem.deleteMany({ where: { id: { in: sourceCartItemIds } } });
        }

        // Promo: increment usedCount only on successful payment (moved from initialize)
        const firstPaidBooking = newlyPaidBookings[0];
        if (firstPaidBooking?.promoCode) {
          await tx.promoCode.updateMany({
            where: { code: firstPaidBooking.promoCode },
            data: { usedCount: { increment: 1 } },
          });
        }
      });

      for (const booking of newlyPaidBookings) {
        if (booking.user?.email) {
          sendBookingStatusEmail(
            { name: booking.user.name, email: booking.user.email },
            { title: booking.tour.title },
            'PAID',
            booking.id
          );

          if (booking.user.isGuest) {
            sendGuestBookingInvite(
              { name: booking.user.name, email: booking.user.email },
              booking.id,
              booking.tour.title
            );
          }
        }
      }

      try {
        const totalSpent = newlyPaidBookings.reduce((sum, booking) => sum + booking.totalPrice, 0);
        const pointsEarned = Math.floor(totalSpent * 10);
        const userId = newlyPaidBookings[0]?.userId;
        if (userId && pointsEarned > 0) {
          // Duplicate guard: check if points already awarded for these bookings
          const bookingIdStr = newlyPaidBookings.map((b) => b.id).join(',');
          const existingAward = await prisma.loyaltyHistory.findFirst({
            where: {
              userId,
              reason: { contains: newlyPaidBookings[0].id },
              action: 'BOOKING',
            },
          });

          if (!existingAward) {
            const currentUser = await prisma.user.findUnique({
              where: { id: userId },
              select: { loyaltyPoints: true },
            });
            const pointsBefore = currentUser?.loyaltyPoints ?? 0;

            await prisma.$transaction([
              prisma.user.update({
                where: { id: userId },
                data: { loyaltyPoints: { increment: pointsEarned } },
              }),
              prisma.loyaltyHistory.create({
                data: {
                  userId,
                  action: 'BOOKING',
                  pointsAdded: pointsEarned,
                  pointsBefore,
                  pointsAfter: pointsBefore + pointsEarned,
                  reason: `Payment callback: ${bookingIdStr}`,
                },
              }),
            ]);
            log('info', 'LOYALTY_POINTS_AWARDED', {
              userId,
              details: { pointsEarned, totalSpent, source: 'payment_callback' },
            });
          } else {
            log('info', 'LOYALTY_POINTS_SKIPPED_DUPLICATE', {
              userId,
              details: { bookingIds: newlyPaidBookings.map((b) => b.id) },
            });
          }
        }

        // Referral completion: check if this is the user's first paid booking
        if (userId) {
          const paidBookingCount = await prisma.booking.count({
            where: { userId, status: 'PAID', id: { notIn: newlyPaidBookings.map((b) => b.id) } },
          });
          if (paidBookingCount === 0) {
            const pendingReferral = await prisma.referral.findUnique({
              where: { referredId: userId, status: 'PENDING' } as Parameters<
                typeof prisma.referral.findUnique
              >[0]['where'],
            });
            if (pendingReferral) {
              const REWARD = pendingReferral.rewardAmount;
              await prisma.$transaction([
                prisma.referral.update({
                  where: { id: pendingReferral.id },
                  data: {
                    status: 'COMPLETED',
                    completedAt: new Date(),
                    referrerPaid: true,
                    referredPaid: true,
                  },
                }),
                prisma.user.update({
                  where: { id: pendingReferral.referrerId },
                  data: { loyaltyPoints: { increment: Math.round(REWARD * 10) } },
                }),
                prisma.user.update({
                  where: { id: userId },
                  data: { loyaltyPoints: { increment: Math.round(REWARD * 10) } },
                }),
              ]);
              log('info', 'REFERRAL_COMPLETED', {
                userId,
                details: { referralId: pendingReferral.id, reward: REWARD },
              });
            }
          }
        }
      } catch (postPaymentErr) {
        log('error', 'POST_PAYMENT_CLEANUP_ERROR', { details: { error: String(postPaymentErr) } });
      }

      log('info', 'PAYMENT_SUCCESS', {
        details: { bookingIds, paymentId: result.paymentId, token },
      });

      const response = NextResponse.redirect(
        new URL(`/checkout/success?bookingIds=${bookingIds.join(',')}`, baseUrl)
      );
      logApiTrace(trace, {
        event: 'PAYMENT_CALLBACK_API',
        statusCode: 302,
        details: { outcome: 'success', bookingCount: bookingIds.length },
      });
      return withTraceHeaders(response, trace);
    }

    await prisma.booking.updateMany({
      where: { id: { in: bookingIds }, paymentStatus: { not: 'PAID' } },
      data: { status: 'FAILED', paymentStatus: 'FAILED' },
    });

    // Release cart reservations on failure so slots become available again
    const failedBookings = await prisma.booking.findMany({
      where: { id: { in: bookingIds } },
      select: { sourceCartItemId: true },
    });
    const failedCartItemIds = failedBookings
      .map((b) => b.sourceCartItemId)
      .filter((v): v is string => Boolean(v));
    if (failedCartItemIds.length > 0) {
      await prisma.cartReservation.deleteMany({
        where: { cartItemId: { in: failedCartItemIds } },
      });
    }

    const reason = (result.errorMessage as string) || 'payment_failed';
    log('warn', 'PAYMENT_FAILED', {
      details: { bookingIds, reason, token },
    });

    const response = NextResponse.redirect(
      new URL(`/checkout/failure?reason=${encodeURIComponent(reason)}`, baseUrl)
    );
    logApiTrace(trace, {
      event: 'PAYMENT_CALLBACK_API',
      statusCode: 302,
      level: 'warn',
      details: { outcome: 'failure', bookingCount: bookingIds.length, reason },
    });
    return withTraceHeaders(response, trace);
  } catch (err) {
    log('error', 'PAYMENT_CALLBACK_ERROR', {
      details: { error: err instanceof Error ? err.message : 'Unknown error' },
    });
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const response = NextResponse.redirect(
      new URL('/checkout/failure?reason=server_error', baseUrl)
    );
    logApiTrace(trace, {
      event: 'PAYMENT_CALLBACK_API',
      statusCode: 500,
      level: 'error',
      details: { error: err instanceof Error ? err.message : 'Unknown error' },
    });
    return withTraceHeaders(response, trace);
  }
}
