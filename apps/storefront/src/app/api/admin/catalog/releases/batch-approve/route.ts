export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  logAudit,
  safeJsonParse,
  successResponse,
} from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { prisma } from '@/lib/prisma';
import { syncCatalogQaIssuesForTour } from '@/features/admin/catalog/lib/catalog-qa-issue-store';
import {
  recordCatalogReleaseApproval,
  upsertCatalogReleaseBySourceVersion,
} from '@/features/admin/catalog/lib/catalog-release-store';

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('tours:write');
    const body = await safeJsonParse(req);

    if (!body || typeof body !== 'object') {
      logAdminOperationFailure({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-json-body' },
      });
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const rawVersionIds = payload.versionIds;
    const versionIds = Array.isArray(rawVersionIds)
      ? rawVersionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (!versionIds.length) {
      logAdminOperationFailure({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'missing-version-ids' },
      });
      return errorResponse('At least one version id is required.', 400);
    }

    if (versionIds.length > 100) {
      logAdminOperationFailure({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'batch-limit-exceeded', requestedCount: versionIds.length },
      });
      return errorResponse('Batch approve supports up to 100 versions at a time.', 400);
    }

    const versions = await prisma.catalogEntityVersion.findMany({
      where: {
        id: { in: versionIds },
        entityType: 'Tour',
        status: { in: ['draft', 'in_review', 'approved'] },
      },
      select: {
        id: true,
        entityType: true,
        entityId: true,
        status: true,
        changeNote: true,
      },
    });

    if (!versions.length) {
      logAdminOperationSuccess({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: 200,
        userId: admin.id,
        details: {
          approved: 0,
          skipped: versionIds.length,
          reason: 'no-eligible-versions',
        },
      });
      return successResponse({
        approved: 0,
        skipped: versionIds.length,
        ids: [],
      });
    }

    const rawChangeNote = payload.changeNote;
    const normalizedNote =
      typeof rawChangeNote === 'string' && rawChangeNote.trim().length > 0
        ? rawChangeNote.trim()
        : null;
    const uniqueTourIds = [...new Set(versions.map((version) => version.entityId))];
    const blockerCountsByTour = new Map<string, number>();

    for (const tourId of uniqueTourIds) {
      await syncCatalogQaIssuesForTour(tourId);

      const blockerCount = await prisma.catalogQaIssue.count({
        where: {
          severity: 'blocker',
          status: { in: ['open', 'acknowledged'] },
          OR: [{ entityType: 'Tour', entityId: tourId }, { parentEntityId: tourId }],
        },
      });

      blockerCountsByTour.set(tourId, blockerCount);
    }

    const eligibleVersions = versions.filter(
      (version) => (blockerCountsByTour.get(version.entityId) ?? 0) === 0
    );
    const blockedVersions = versions.filter(
      (version) => (blockerCountsByTour.get(version.entityId) ?? 0) > 0
    );

    if (!eligibleVersions.length) {
      logAdminOperationSuccess({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: 200,
        userId: admin.id,
        details: {
          approved: 0,
          skipped: versionIds.length,
          blockedTourCount: [...new Set(blockedVersions.map((version) => version.entityId))].length,
        },
      });
      return successResponse({
        approved: 0,
        skipped: versionIds.length,
        ids: [],
        blockedTourIds: [...new Set(blockedVersions.map((version) => version.entityId))],
      });
    }

    const releaseIds = await prisma.$transaction(async (tx) => {
      const ids: string[] = [];

      for (const version of eligibleVersions) {
        await tx.catalogEntityVersion.update({
          where: { id: version.id },
          data: {
            status: 'approved',
            changeNote: normalizedNote ?? version.changeNote,
          },
        });

        const release = await upsertCatalogReleaseBySourceVersion({
          tx,
          entityType: version.entityType,
          entityId: version.entityId,
          sourceVersionId: version.id,
          status: 'approved',
          changeNote: normalizedNote ?? version.changeNote,
          actor: { id: admin.id, email: admin.email },
          metadata: { action: 'batch-approve' },
        });

        ids.push(release.id);

        await recordCatalogReleaseApproval({
          tx,
          releaseId: release.id,
          decision: 'approved',
          note: normalizedNote ?? 'Batch-approved from release queue.',
          actor: { id: admin.id, email: admin.email },
          metadata: { action: 'batch-approve', sourceVersionId: version.id },
        });
      }

      return ids;
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'BATCH_APPROVE_CATALOG_RELEASES',
      targetType: 'CatalogRelease',
      targetId: 'batch',
      metadata: {
        versionIds: eligibleVersions.map((version) => version.id),
        tourIds: eligibleVersions.map((version) => version.entityId),
        releaseIds,
        changeNote: normalizedNote,
        blockedTourIds: [...new Set(blockedVersions.map((version) => version.entityId))],
      },
      ip: getClientIp(req),
    });

    logAdminOperationSuccess({
      operation: 'catalog.release.batch-approve',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        approved: eligibleVersions.length,
        skipped: versionIds.length - eligibleVersions.length,
        blockedTourCount: [...new Set(blockedVersions.map((version) => version.entityId))].length,
      },
    });

    return successResponse({
      approved: eligibleVersions.length,
      skipped: versionIds.length - eligibleVersions.length,
      ids: eligibleVersions.map((version) => version.id),
      releaseIds,
      blockedTourIds: [...new Set(blockedVersions.map((version) => version.entityId))],
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'catalog.release.batch-approve',
        durationMs: Date.now() - startedAt,
        statusCode: error.status,
        details: { reason: error.message },
      });
      return errorResponse(error.message, error.status);
    }

    logAdminOperationFailure({
      operation: 'catalog.release.batch-approve',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: {
        reason: error instanceof Error ? error.message : String(error),
      },
    });

    return errorResponse('Internal server error', 500);
  }
}
