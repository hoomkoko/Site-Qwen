export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  applyHomepageSnapshot,
  createHomepageVersion,
  getHomepageAdminState,
  getHomepageVersionSnapshot,
} from '@/features/admin/homepage/lib/homepage-admin-store';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('homepage:manage');
    const body = (await req.json()) as { versionId?: string };

    if (!body.versionId) {
      return errorResponse('A homepage version is required for rollback.', 400);
    }

    const targetSnapshot = await getHomepageVersionSnapshot(body.versionId);
    if (!targetSnapshot) {
      return errorResponse('Homepage version not found.', 404);
    }

    const currentState = await getHomepageAdminState();

    const result = await prisma.$transaction(async (tx) => {
      await applyHomepageSnapshot(tx, targetSnapshot);

      const homepageVersion = await createHomepageVersion({
        tx,
        snapshot: targetSnapshot,
        status: 'rollback',
        before: currentState.liveSnapshot,
        createdById: admin.id,
        createdByEmail: admin.email,
        rolledBackFromVersion: body.versionId,
      });

      const catalogVersion = await createCatalogEntityVersion({
        tx,
        entityType: 'Homepage',
        entityId: 'homepage',
        snapshot: targetSnapshot,
        before: currentState.liveSnapshot,
        status: 'rollback',
        changeNote: 'Homepage rollback applied from selected version.',
        createdById: admin.id,
        createdByEmail: admin.email,
        rolledBackFromVersion: body.versionId,
      });

      return { homepageVersion, catalogVersion };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'ROLLBACK_HOMEPAGE',
      targetType: 'Homepage',
      targetId: result.homepageVersion.id,
      metadata: {
        version: result.homepageVersion,
        catalogVersion: result.catalogVersion,
        before: currentState.liveSnapshot,
        after: targetSnapshot,
        rolledBackFromVersion: body.versionId,
        summary: result.homepageVersion.changeSummary,
      },
      ip: getClientIp(req),
    });

    return successResponse({
      message: 'Homepage rolled back to the selected version.',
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
