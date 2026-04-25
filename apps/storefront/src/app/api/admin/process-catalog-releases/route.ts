import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { completeAdminJobRun, failAdminJobRun, startAdminJobRun } from '@/lib/admin-job-runs';
import { revalidateTourPublicSurfaces } from '@/lib/catalog-cache';
import { executeScheduledCatalogReleases } from '@/lib/control-plane/catalog-release-engine';

// POST /api/admin/process-catalog-releases
// Runs due scheduled catalog releases (tour + option snapshots).
export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let jobRunId: string | null = null;

  try {
    const admin = await requireAdminCapability('tours:write');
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

    await Promise.all(
      result.results
        .filter((entry) => entry.status === 'published')
        .map((entry) => revalidateTourPublicSurfaces(entry.tourId))
    );

    logAdminOperationSuccess({
      operation: 'catalog.release.process-scheduled',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        limit,
        scanned: result.scanned,
        published: result.published,
        failed: result.failed,
      },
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
      logAdminOperationFailure({
        operation: 'catalog.release.process-scheduled',
        durationMs: Date.now() - startedAt,
        statusCode: err.status,
        details: {
          reason: err.message,
        },
      });
      return errorResponse(err.message, err.status);
    }

    logAdminOperationFailure({
      operation: 'catalog.release.process-scheduled',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: {
        reason: err instanceof Error ? err.message : String(err),
      },
    });

    return errorResponse('Catalog release processing failed', 500);
  }
}
