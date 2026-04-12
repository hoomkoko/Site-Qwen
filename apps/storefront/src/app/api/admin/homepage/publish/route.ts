export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  applyHomepageSnapshot,
  createHomepageVersion,
  getHomepageAdminState,
} from '@/features/admin/homepage/lib/homepage-admin-store';
import { evaluateHomepageReadiness } from '@/features/admin/homepage/lib/homepage-readiness';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('homepage:manage');
    const currentState = await getHomepageAdminState();
    const readiness = evaluateHomepageReadiness(currentState.draftSnapshot);

    if (readiness.blockers.length) {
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

    return successResponse({
      message: 'Homepage changes published.',
      version: result.homepageVersion,
      catalogVersion: result.catalogVersion,
      homepage: await getHomepageAdminState(),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
