export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, parsePagination } from '@/lib/api-utils';
import { log } from '@/lib/logger';

// GET /api/loyalty/history — paginated loyalty history for current user
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { limit, skip } = parsePagination(req.nextUrl.searchParams);

    const [history, total] = await Promise.all([
      prisma.loyaltyHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.loyaltyHistory.count({ where: { userId: user.id } }),
    ]);

    return successResponse({ history, total });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'LOYALTY_HISTORY_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
