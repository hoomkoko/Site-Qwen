import { NextRequest } from 'next/server';

import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { completeAdminJobRun, failAdminJobRun, startAdminJobRun } from '@/lib/admin-job-runs';
import { executeScheduledCatalogReleases } from '@/features/admin/catalog/lib/catalog-release-engine';

// POST /api/admin/process-catalog-releases
// Runs due scheduled catalog releases (tour + option snapshots).
export async function POST(req: NextRequest) {
  let jobRunId: string | null = null;

  try {
    const admin = await requireAdmin();
    const limitRaw = Number(req.nextUrl.searchParams.get('limit') ?? '25');
    const limit = Number.isFinite(limitRaw) ? limitRaw : 25;

    const jobRun = await startAdminJobRun(
      'process-catalog-releases',
      admin,
      '/api/admin/process-catalog-releases'
    );
    jobRunId = jobRun.id;

    const result = await executeScheduledCatalogReleases({
      limit,
      actor: { id: admin.id, email: admin.email },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'PROCESS_SCHEDULED_CATALOG_RELEASES',
      targetType: 'CatalogRelease',
      targetId: 'scheduled',
      metadata: result,
      ip: getClientIp(req),
    });

    const persistedRun = await completeAdminJobRun(jobRun.id, {
      recordsTouched: result.published + result.failed,
      metadata: result,
    });

    return successResponse({
      ...result,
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

    return errorResponse('Catalog release processing failed', 500);
  }
}
