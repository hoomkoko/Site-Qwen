export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { log } from '@/lib/logger';

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(req: NextRequest) {
  // Security: only Coolify cron or admin with secret can access
  const authHeader = req.headers.get('authorization');
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();
    const EXPIRY_HOURS = parseInt(process.env.BOOKING_EXPIRY_HOURS || '4', 10);

    // 1) Find PENDING bookings older than EXPIRY_HOURS (individually, to decrement slots)
    const pendingCutoff = new Date(now.getTime() - EXPIRY_HOURS * 60 * 60 * 1000);
    const pendingBookings = await prisma.booking.findMany({
      where: {
        status: 'PENDING',
        paymentStatus: 'PENDING',
        createdAt: { lt: pendingCutoff },
      },
      select: {
        id: true,
        tourId: true,
        bookingDate: true,
        adultCount: true,
        childCount: true,
        infantCount: true,
      },
    });

    let expiredCount = 0;
    let slotErrors = 0;

    // Expire each booking in a transaction and release its slots
    for (const booking of pendingBookings) {
      try {
        const guests = booking.adultCount + booking.childCount + booking.infantCount;

        await prisma.$transaction(async (tx) => {
          // Mark booking as EXPIRED
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: 'EXPIRED', paymentStatus: 'EXPIRED' },
          });

          // Decrement bookedSlots if bookingDate exists
          if (booking.bookingDate) {
            const availability = await tx.tourAvailability.findUnique({
              where: {
                tourId_date: {
                  tourId: booking.tourId,
                  date: booking.bookingDate!,
                },
              },
            });

            if (availability) {
              await tx.tourAvailability.update({
                where: { id: availability.id },
                data: {
                  bookedSlots: Math.max(0, availability.bookedSlots - guests),
                },
              });
            }
          }
        });

        expiredCount++;
      } catch (err) {
        slotErrors++;
        log('error', 'CRON_EXPIRE_BOOKING_ERROR', {
          details: { bookingId: booking.id, error: String(err) },
        });
      }
    }

    // 2) Clean up expired CartReservations
    const expiredReservations = await prisma.cartReservation.deleteMany({
      where: { expiresAt: { lt: now } },
    });

    const result = {
      expiredBookings: expiredCount,
      slotErrors,
      cleanedReservations: expiredReservations.count,
      timestamp: now.toISOString(),
    };

    log('info', 'CRON_CLEANUP_COMPLETE', { details: result });

    return NextResponse.json(result);
  } catch (err) {
    log('error', 'CRON_CLEANUP_ERROR', { details: { error: String(err) } });
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
  }
}
