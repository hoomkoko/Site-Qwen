export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { updateBookingSchema, validateBody } from '@/lib/validations';
import { sendBookingStatusEmail } from '@/lib/email';
import { log } from '@/lib/logger';
import { hasAdminCapability } from '@sealand/auth';
import {
  extractOptionIdFromSelection,
  validateTourOptionSelectionAvailability,
} from '@/lib/option-availability';

type Params = { params: Promise<{ id: string }> };

// GET /api/bookings/[id] — owner or admin
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        tour: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (!booking) return errorResponse('Booking not found', 404);
    if (booking.userId !== user.id && !hasAdminCapability(user.role, 'bookings:read')) {
      return errorResponse('Access denied', 403);
    }

    return successResponse(booking);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/bookings/[id] — admin updates status
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(updateBookingSchema, body);
    if (!validation.success) return validation.response;

    const { status, paymentStatus, rescheduleDate, iyzicoToken, iyzicoPaymentId } = validation.data;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse('Booking not found', 404);

    const isBookingOperator = hasAdminCapability(user.role, 'bookings:write');

    // User can only cancel or reschedule their own; booking operators can update any status.
    if (!isBookingOperator) {
      if (booking.userId !== user.id) return errorResponse('Access denied', 403);
      if (paymentStatus || iyzicoToken || iyzicoPaymentId) {
        return errorResponse('Access denied', 403);
      }

      // Reschedule flow
      if (rescheduleDate) {
        if (booking.status !== 'PENDING' && booking.status !== 'PAID') {
          return errorResponse('Only pending or paid bookings can be rescheduled', 400);
        }
        const newDate = new Date(rescheduleDate);
        if (isNaN(newDate.getTime()) || newDate <= new Date()) {
          return errorResponse('Invalid reschedule date', 400);
        }

        const slotsNeeded = booking.adultCount + booking.childCount + booking.infantCount;

        const availabilityCheck = await validateTourOptionSelectionAvailability(prisma, {
          tourId: booking.tourId,
          date: rescheduleDate,
          requestedSlots: slotsNeeded,
          optionId: extractOptionIdFromSelection(booking.bookingOption),
        });

        if (!availabilityCheck.ok) {
          if (availabilityCheck.reason === 'OPTION_NOT_FOUND') {
            return errorResponse('Seçilen seçenek artık geçerli değil', 409);
          }
          if (availabilityCheck.reason === 'OPTION_BLOCKED') {
            return errorResponse('Seçilen seçenek yeni tarihte müsait değil', 409);
          }
          const remaining =
            'option' in availabilityCheck
              ? (availabilityCheck.option?.availableSlots ?? 0)
              : (availabilityCheck.snapshot?.availableSlots ?? 0);
          return errorResponse(`Yeni tarihte yeterli slot yok. Kalan: ${remaining}`, 409);
        }

        const rescheduleTour = await prisma.tour.findUnique({
          where: { id: booking.tourId },
          select: { capacity: true },
        });

        // Transaction: move slots from old date to new date + update bookingDate
        await prisma.$transaction(async (tx) => {
          // Decrement old date slots (only if PAID and old date exists)
          if (booking.bookingDate && booking.status === 'PAID') {
            await tx.tourAvailability.updateMany({
              where: { tourId: booking.tourId, date: booking.bookingDate },
              data: { bookedSlots: { decrement: slotsNeeded } },
            });
            // Prevent negative
            await tx.tourAvailability.updateMany({
              where: { tourId: booking.tourId, date: booking.bookingDate, bookedSlots: { lt: 0 } },
              data: { bookedSlots: 0 },
            });
          }

          // Increment new date slots (only if PAID)
          if (booking.status === 'PAID') {
            await tx.tourAvailability.upsert({
              where: { tourId_date: { tourId: booking.tourId, date: newDate } },
              create: {
                tourId: booking.tourId,
                date: newDate,
                totalSlots: rescheduleTour?.capacity ?? 20,
                bookedSlots: slotsNeeded,
              },
              update: {
                bookedSlots: { increment: slotsNeeded },
              },
            });
          }

          await tx.booking.update({
            where: { id },
            data: { bookingDate: newDate },
          });
        });

        const rescheduled = await prisma.booking.findUnique({
          where: { id },
          include: { tour: { select: { id: true, title: true, slug: true } } },
        });

        log('info', 'BOOKING_RESCHEDULED', {
          userId: user.id,
          details: {
            bookingId: id,
            oldDate: booking.bookingDate,
            newDate,
            slotsMoved: slotsNeeded,
          },
        });

        return successResponse(rescheduled);
      }

      if (status !== 'CANCELLED') return errorResponse('You can only cancel your booking', 400);
      if (booking.status !== 'PENDING' && booking.status !== 'PAID') {
        return errorResponse('Only pending or paid bookings can be cancelled', 400);
      }

      // If cancelling a PAID booking, calculate refund based on cancellation policy
      if (status === 'CANCELLED' && booking.status === 'PAID') {
        const policy = await prisma.cancellationPolicy.findUnique({
          where: { tourId: booking.tourId },
        });

        let refundPercent = 0;
        if (policy && booking.bookingDate) {
          const hoursUntilTour = Math.floor(
            (booking.bookingDate.getTime() - Date.now()) / (1000 * 3600)
          );
          if (hoursUntilTour >= policy.freeCancelHours) {
            refundPercent = 100;
          } else if (hoursUntilTour >= policy.partialHours) {
            refundPercent = policy.partialRefund;
          }
        }

        const refundAmount = (booking.totalPrice * refundPercent) / 100;
        await prisma.booking.update({
          where: { id },
          data: { status: 'CANCELLED', paymentStatus: 'REFUNDED' },
        });

        // Release slots back to availability
        if (booking.bookingDate) {
          const slotsToFree = booking.adultCount + booking.childCount + booking.infantCount;
          await prisma.tourAvailability.updateMany({
            where: { tourId: booking.tourId, date: booking.bookingDate },
            data: { bookedSlots: { decrement: slotsToFree } },
          });
          // Prevent negative bookedSlots
          await prisma.tourAvailability.updateMany({
            where: { tourId: booking.tourId, date: booking.bookingDate, bookedSlots: { lt: 0 } },
            data: { bookedSlots: 0 },
          });
          log('info', 'SLOTS_FREED_ON_CANCEL', {
            userId: user.id,
            details: {
              bookingId: id,
              tourId: booking.tourId,
              date: booking.bookingDate,
              slotsFreed: slotsToFree,
            },
          });
        }

        const bookingUser = await prisma.user.findUnique({
          where: { id: booking.userId },
          select: { name: true, email: true },
        });
        const tourInfo = await prisma.tour.findUnique({
          where: { id: booking.tourId },
          select: { title: true },
        });
        if (bookingUser?.email) {
          sendBookingStatusEmail(
            { name: bookingUser.name, email: bookingUser.email },
            { title: tourInfo?.title ?? 'Tour' },
            'CANCELLED',
            id
          );
        }

        return successResponse({
          booking: { id, status: 'CANCELLED' },
          refund: {
            eligiblePercent: refundPercent,
            eligibleAmount: refundAmount,
            note:
              refundPercent === 100
                ? 'Tam iade uygulanacak'
                : refundPercent > 0
                  ? `%${refundPercent} iade uygulanacak (${refundAmount.toFixed(2)} TRY)`
                  : 'İptal koşulları nedeniyle iade yapılamaz',
          },
        });
      }

      const cancelled = await prisma.booking.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: { tour: { select: { id: true, title: true, slug: true } } },
      });

      const bookingUser = await prisma.user.findUnique({
        where: { id: booking.userId },
        select: { name: true, email: true },
      });
      if (bookingUser?.email) {
        sendBookingStatusEmail(
          { name: bookingUser.name, email: bookingUser.email },
          { title: cancelled.tour?.title ?? 'Tour' },
          'CANCELLED',
          id
        );
      }

      return successResponse(cancelled);
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: status ?? booking.status,
        paymentStatus: paymentStatus ?? booking.paymentStatus,
        iyzicoToken: iyzicoToken ?? booking.iyzicoToken,
        iyzicoPaymentId: iyzicoPaymentId ?? booking.iyzicoPaymentId,
      },
      include: { tour: { select: { id: true, title: true, slug: true } } },
    });

    if (isBookingOperator) {
      await logAudit({
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE_BOOKING',
        targetType: 'Booking',
        targetId: id,
        metadata: { status, paymentStatus },
        ip: getClientIp(req),
      });
      log('info', 'ADMIN_ACTION', {
        userId: user.id,
        ip: getClientIp(req),
        details: { action: 'UPDATE_BOOKING', targetId: id },
      });
    }

    // Send status notification email for PAID or CANCELLED
    if (status && ['PAID', 'CANCELLED'].includes(status)) {
      const bookingUser = await prisma.user.findUnique({
        where: { id: booking.userId },
        select: { name: true, email: true },
      });
      if (bookingUser?.email) {
        sendBookingStatusEmail(
          { name: bookingUser.name, email: bookingUser.email },
          { title: updated.tour?.title ?? 'Tour' },
          status,
          id
        );
      }
    }

    // B17 — Award loyalty points when booking marked as PAID (10 pts per €1)
    if (status === 'PAID' && booking.status !== 'PAID') {
      try {
        // Duplicate guard: check if points already awarded for this booking
        const existingAward = await prisma.loyaltyHistory.findFirst({
          where: {
            userId: booking.userId,
            reason: { contains: id },
            action: 'BOOKING',
          },
        });

        if (!existingAward) {
          const pointsEarned = Math.floor(booking.totalPrice * 10);
          if (pointsEarned > 0) {
            const currentUser = await prisma.user.findUnique({
              where: { id: booking.userId },
              select: { loyaltyPoints: true },
            });
            const pointsBefore = currentUser?.loyaltyPoints ?? 0;

            await prisma.$transaction([
              prisma.user.update({
                where: { id: booking.userId },
                data: { loyaltyPoints: { increment: pointsEarned } },
              }),
              prisma.loyaltyHistory.create({
                data: {
                  userId: booking.userId,
                  action: 'BOOKING',
                  pointsAdded: pointsEarned,
                  pointsBefore,
                  pointsAfter: pointsBefore + pointsEarned,
                  reason: `Booking payment: ${id}`,
                },
              }),
            ]);
            log('info', 'LOYALTY_POINTS_AWARDED', {
              userId: booking.userId,
              details: { pointsEarned, bookingId: id, source: 'admin_update' },
            });
          }
        } else {
          log('info', 'LOYALTY_POINTS_SKIPPED_DUPLICATE', {
            userId: booking.userId,
            details: { bookingId: id },
          });
        }
      } catch (loyaltyErr) {
        log('error', 'LOYALTY_POINTS_ERROR', { details: { error: String(loyaltyErr) } });
      }
    }

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/bookings/[id] — admin only
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('bookings:write');
    const { id } = await params;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse('Booking not found', 404);

    // Release slots if deleting a PAID booking
    if (booking.status === 'PAID' && booking.bookingDate) {
      const slotsToFree = booking.adultCount + booking.childCount + booking.infantCount;
      await prisma.tourAvailability.updateMany({
        where: { tourId: booking.tourId, date: booking.bookingDate },
        data: { bookedSlots: { decrement: slotsToFree } },
      });
      // Prevent negative
      await prisma.tourAvailability.updateMany({
        where: { tourId: booking.tourId, date: booking.bookingDate, bookedSlots: { lt: 0 } },
        data: { bookedSlots: 0 },
      });
    }

    await prisma.booking.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_BOOKING',
      targetType: 'Booking',
      targetId: id,
      metadata: { tourId: booking.tourId, totalPrice: booking.totalPrice },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_BOOKING', targetId: id },
    });

    return successResponse({ message: 'Booking deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
