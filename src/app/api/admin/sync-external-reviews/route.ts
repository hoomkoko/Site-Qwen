export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';

async function buildSnapshot() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [total, recentSyncCount, sources] = await Promise.all([
    prisma.externalReview.count(),
    prisma.externalReview.count({ where: { syncedAt: { gte: thirtyDaysAgo } } }),
    prisma.externalReview.groupBy({
      by: ['source'],
      _count: { source: true },
      orderBy: { _count: { source: 'desc' } },
    }),
  ]);

  return {
    total,
    recentSyncCount,
    sources: sources.map((entry) => ({
      source: entry.source,
      count: entry._count.source,
    })),
  };
}

export async function GET() {
  try {
    await requireAdmin();
    return successResponse(await buildSnapshot());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const snapshot = await buildSnapshot();

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'SYNC_EXTERNAL_REVIEWS',
      targetType: 'ExternalReview',
      targetId: 'snapshot',
      metadata: snapshot,
      ip: getClientIp(req),
    });

    return successResponse({
      message: 'External review snapshot refreshed.',
      ...snapshot,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
