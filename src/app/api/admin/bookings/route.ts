export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, parsePagination, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const status = req.nextUrl.searchParams.get('status');
    const paymentStatus = req.nextUrl.searchParams.get('paymentStatus');
    const tourId = req.nextUrl.searchParams.get('tourId');
    const query = req.nextUrl.searchParams.get('q')?.trim();
    const bookingId = req.nextUrl.searchParams.get('bookingId')?.trim();
    const dateFrom = req.nextUrl.searchParams.get('dateFrom');
    const dateTo = req.nextUrl.searchParams.get('dateTo');
    const upcoming = req.nextUrl.searchParams.get('upcoming');

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    if (paymentStatus && paymentStatus !== 'all') {
      where.paymentStatus = paymentStatus.toUpperCase();
    }

    if (tourId && tourId !== 'all') {
      where.tourId = tourId;
    }

    if (bookingId) {
      where.id = { contains: bookingId, mode: 'insensitive' };
    }

    if (query) {
      where.OR = [
        { id: { contains: query, mode: 'insensitive' } },
        { user: { name: { contains: query, mode: 'insensitive' } } },
        { user: { email: { contains: query, mode: 'insensitive' } } },
        { user: { phone: { contains: query, mode: 'insensitive' } } },
        { tour: { title: { contains: query, mode: 'insensitive' } } },
      ];
    }

    if (dateFrom || dateTo) {
      where.bookingDate = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    if (upcoming === 'today' || upcoming === 'tomorrow') {
      const now = new Date();
      const dayOffset = upcoming === 'today' ? 0 : 1;
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset + 1);
      where.bookingDate = { gte: start, lt: end };
    }

    const [bookings, total, counts] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          tour: {
            select: {
              id: true,
              title: true,
              slug: true,
              mainImage: true,
              price: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              isGuest: true,
            },
          },
          refunds: {
            select: {
              id: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.booking.count({ where }),
      prisma.$transaction([
        prisma.booking.count(),
        prisma.booking.count({ where: { status: 'PENDING' } }),
        prisma.booking.count({ where: { paymentStatus: 'PAID' } }),
        prisma.booking.count({ where: { status: 'CANCELLED' } }),
        prisma.booking.count({ where: { paymentStatus: 'REFUNDED' } }),
        prisma.booking.count({ where: { paymentStatus: 'FAILED' } }),
      ]),
    ]);

    const bookingIds = bookings.map((booking) => booking.id);
    const communicationCounts =
      bookingIds.length > 0
        ? await prisma.emailQueue.groupBy({
            by: ['bookingId'],
            where: { bookingId: { in: bookingIds } },
            _count: { bookingId: true },
          })
        : [];

    const communicationMap = new Map(
      communicationCounts.map((entry) => [entry.bookingId, entry._count.bookingId])
    );

    return successResponse({
      bookings: bookings.map((booking) => {
        const sourceChannel = booking.sourceCartItemId
          ? 'Cart'
          : booking.promoCode
            ? 'Promo'
            : booking.user?.isGuest
              ? 'Guest'
              : 'Direct';

        const refundCount = booking.refunds.length;
        const communicationCount = communicationMap.get(booking.id) ?? 0;
        const isRisky =
          booking.paymentStatus === 'FAILED' ||
          booking.status === 'CANCELLED' ||
          booking.refunds.some((refund) => refund.status === 'PENDING');

        return {
          ...booking,
          sourceChannel,
          refundCount,
          communicationCount,
          fraudEventCount: 0,
          isRisky,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        total: counts[0],
        pending: counts[1],
        paid: counts[2],
        cancelled: counts[3],
        refunded: counts[4],
        failedPayments: counts[5],
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
