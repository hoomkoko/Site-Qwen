export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { completeAdminJobRun, failAdminJobRun, startAdminJobRun } from '@/lib/admin-job-runs';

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
    await requireAdminCapability('reviews:moderate');
    return successResponse(await buildSnapshot());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function POST(req: NextRequest) {
  let jobRunId: string | null = null;
  try {
    const admin = await requireAdminCapability('reviews:moderate');
    const jobRun = await startAdminJobRun(
      'sync-reviews',
      admin,
      '/api/admin/sync-external-reviews'
    );
    jobRunId = jobRun.id;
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

    const persistedRun = await completeAdminJobRun(jobRun.id, {
      recordsTouched: snapshot.recentSyncCount ?? snapshot.total,
      metadata: snapshot,
    });

    return successResponse({
      message: 'External review snapshot refreshed.',
      ...snapshot,
      jobRun: {
        id: persistedRun.id,
        status: persistedRun.status,
        recordsTouched: persistedRun.recordsTouched,
        startedAt: persistedRun.startedAt.toISOString(),
        completedAt: persistedRun.completedAt?.toISOString() ?? null,
      },
    });
  } catch (err: unknown) {
    if (jobRunId) {
      await failAdminJobRun(jobRunId, err);
    }
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
