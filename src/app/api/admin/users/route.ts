export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, AuthError } from '@/lib/auth';
import {
  errorResponse,
  isDatabaseUnavailableError,
  successResponse,
  parsePagination,
} from '@/lib/api-utils';

// GET /api/admin/users — admin only
export async function GET(req: NextRequest) {
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

  try {
    await requireAdmin();

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          image: true,
          isGuest: true,
          referralCode: true,
          createdAt: true,
          userLoyalty: {
            select: {
              totalPoints: true,
              currentTier: true,
              bookingCount: true,
              totalSpent: true,
            },
          },
          _count: {
            select: {
              bookings: true,
              reviews: true,
              notifications: true,
              referrals: true,
              purchasedGiftCards: true,
              redeemedGiftCards: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count(),
    ]);

    return successResponse({
      users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    if (isDatabaseUnavailableError(err)) {
      return successResponse({
        degraded: true,
        degradedReason: 'database_unavailable',
        degradedMessage:
          'The database could not be reached, so live user records are temporarily unavailable.',
        users: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      });
    }
    return errorResponse('Internal server error', 500);
  }
}
