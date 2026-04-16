export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import {
  getHomepageAdminState,
  normalizeHomepageSnapshot,
  saveHomepageDraft,
  summarizeHomepageChange,
} from '@/features/admin/homepage/lib/homepage-admin-store';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';

function extractSnapshotPatch(body: unknown) {
  const source = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};

  return {
    hero: source.hero,
    featuredTourIds: source.featuredTourIds,
    featuredReviewIds: source.featuredReviewIds,
    destinationOrderIds: source.destinationOrderIds,
    visibleDestinationIds: source.visibleDestinationIds,
    similarExperienceRules: source.similarExperienceRules,
    blocks: source.blocks,
  };
}

export async function GET() {
  try {
    await requireAdminCapability('homepage:manage');
    return successResponse(await getHomepageAdminState());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function PUT(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('homepage:manage');
    const currentState = await getHomepageAdminState();
    const patch = extractSnapshotPatch(await req.json());

    const nextDraft = normalizeHomepageSnapshot(
      {
        ...currentState.draftSnapshot,
        ...patch,
        hero: {
          ...currentState.draftSnapshot.hero,
          ...(patch.hero && typeof patch.hero === 'object' ? patch.hero : {}),
        },
      },
      currentState.draftSnapshot
    );

    const draftVersion = await prisma.$transaction(async (tx) => {
      await saveHomepageDraft(tx, nextDraft);

      return createCatalogEntityVersion({
        tx,
        entityType: 'Homepage',
        entityId: 'homepage',
        snapshot: nextDraft,
        before: currentState.draftSnapshot,
        status: 'draft',
        changeNote: 'Homepage draft saved.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'SAVE_HOMEPAGE_DRAFT',
      targetType: 'Homepage',
      targetId: 'draft',
      metadata: {
        before: currentState.draftSnapshot,
        after: nextDraft,
        summary: summarizeHomepageChange(currentState.draftSnapshot, nextDraft),
        version: draftVersion,
      },
      ip: getClientIp(req),
    });

    logAdminOperationSuccess({
      operation: 'homepage.draft.save',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        versionId: draftVersion.id,
      },
    });

    return successResponse(await getHomepageAdminState());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'homepage.draft.save',
        durationMs: Date.now() - startedAt,
        statusCode: err.status,
        details: { reason: err.message },
      });
      return errorResponse(err.message, err.status);
    }

    logAdminOperationFailure({
      operation: 'homepage.draft.save',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: err instanceof Error ? err.message : String(err) },
    });

    return errorResponse('Internal server error', 500);
  }
}
