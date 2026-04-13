export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { prisma } from '@/lib/prisma';
import {
  applyHomepageSnapshot,
  createHomepageVersion,
  getHomepageAdminState,
} from '@/features/admin/homepage/lib/homepage-admin-store';
import { evaluateHomepageReadiness } from '@/features/admin/homepage/lib/homepage-readiness';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('homepage:manage');
    const currentState = await getHomepageAdminState();
    const readiness = evaluateHomepageReadiness(currentState.draftSnapshot);

    if (readiness.blockers.length) {
      logAdminOperationFailure({
        operation: 'homepage.publish',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: {
          reason: 'readiness-blocker',
          blockerCount: readiness.blockers.length,
        },
      });
      return errorResponse(readiness.blockers[0], 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      await applyHomepageSnapshot(tx, currentState.draftSnapshot);

      const homepageVersion = await createHomepageVersion({
        tx,
        snapshot: currentState.draftSnapshot,
        status: 'published',
        before: currentState.liveSnapshot,
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      const catalogVersion = await createCatalogEntityVersion({
        tx,
        entityType: 'Homepage',
        entityId: 'homepage',
        snapshot: currentState.draftSnapshot,
        before: currentState.liveSnapshot,
        status: 'published',
        changeNote: 'Homepage draft published to live merchandising surfaces.',
        createdById: admin.id,
        createdByEmail: admin.email,
        publishedAt: new Date(),
      });

      return { homepageVersion, catalogVersion };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'PUBLISH_HOMEPAGE',
      targetType: 'Homepage',
      targetId: result.homepageVersion.id,
      metadata: {
        version: result.homepageVersion,
        catalogVersion: result.catalogVersion,
        before: currentState.liveSnapshot,
        after: currentState.draftSnapshot,
        summary: result.homepageVersion.changeSummary,
      },
      ip: getClientIp(req),
    });

    logAdminOperationSuccess({
      operation: 'homepage.publish',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        homepageVersionId: result.homepageVersion.id,
        catalogVersionId: result.catalogVersion.id,
      },
    });

    return successResponse({
      message: 'Homepage changes published.',
      version: result.homepageVersion,
      catalogVersion: result.catalogVersion,
      homepage: await getHomepageAdminState(),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'homepage.publish',
        durationMs: Date.now() - startedAt,
        statusCode: err.status,
        details: { reason: err.message },
      });
      return errorResponse(err.message, err.status);
    }

    logAdminOperationFailure({
      operation: 'homepage.publish',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: err instanceof Error ? err.message : String(err) },
    });

    return errorResponse('Internal server error', 500);
  }
}
