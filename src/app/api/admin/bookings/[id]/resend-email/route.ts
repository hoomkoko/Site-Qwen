export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { sendBookingConfirmation, sendBookingStatusEmail } from '@/lib/email';
import { log } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('bookings:write');
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!booking) {
      return errorResponse('Booking not found', 404);
    }

    if (!booking.user?.email) {
      return errorResponse('This booking does not have a customer email address.', 400);
    }

    let template = '';
    if (booking.status === 'CANCELLED') {
      template = 'manual-cancellation-resend';
      await sendBookingStatusEmail(
        { name: booking.user.name, email: booking.user.email },
        { title: booking.tour?.title ?? 'Tour' },
        'CANCELLED',
        booking.id
      );
    } else if (booking.paymentStatus === 'PAID' || booking.status === 'PAID') {
      template = 'manual-confirmation-resend';
      await sendBookingConfirmation(
        {
          id: booking.id,
          adultCount: booking.adultCount,
          childCount: booking.childCount,
          totalPrice: booking.totalPrice,
          createdAt: booking.createdAt,
        },
        {
          title: booking.tour?.title ?? 'Tour',
          slug: booking.tour?.slug ?? '',
        },
        {
          name: booking.user.name,
          email: booking.user.email,
        }
      );
    } else {
      return errorResponse('No resend template is available for this booking state yet.', 400);
    }

    await prisma.emailQueue.create({
      data: {
        bookingId: booking.id,
        template,
        scheduledFor: new Date(),
        sentAt: new Date(),
        status: 'SENT',
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'RESEND_BOOKING_EMAIL',
      targetType: 'Booking',
      targetId: booking.id,
      metadata: {
        template,
        bookingStatus: booking.status,
        paymentStatus: booking.paymentStatus,
      },
      ip: getClientIp(req),
    });

    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: {
        action: 'RESEND_BOOKING_EMAIL',
        targetId: booking.id,
        template,
      },
    });

    return successResponse({ message: 'Booking email resent successfully.' });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
