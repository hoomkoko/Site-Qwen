export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  catalogDraftWorkspaceStatuses,
  getLatestCatalogEntityVersion,
  normalizeCatalogSnapshot,
} from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string; optionId: string }> };

function diffFields(before: Record<string, unknown>, after: Record<string, unknown>) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();

  return keys.filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId, optionId } = await params;

    const [option, latestDraft, latestPublished] = await Promise.all([
      prisma.tourOption.findFirst({
        where: { id: optionId, tourId },
      }),
      getLatestCatalogEntityVersion({
        entityType: 'TourOption',
        entityId: optionId,
        statuses: catalogDraftWorkspaceStatuses,
      }),
      getLatestCatalogEntityVersion({
        entityType: 'TourOption',
        entityId: optionId,
        statuses: ['published'],
      }),
    ]);

    if (!option) {
      return errorResponse('Tour option not found', 404);
    }

    const liveSnapshot = latestPublished?.snapshot ?? normalizeCatalogSnapshot(option);
    const draftSnapshot = latestDraft?.snapshot ?? liveSnapshot;
    const changedFields = diffFields(
      normalizeCatalogSnapshot(liveSnapshot),
      normalizeCatalogSnapshot(draftSnapshot)
    );

    return successResponse({
      entityType: 'TourOption',
      entityId: optionId,
      parentEntityType: 'Tour',
      parentEntityId: tourId,
      hasDraftChanges: changedFields.length > 0,
      changedFields,
      draftVersion: latestDraft,
      liveVersion: latestPublished,
      draftSnapshot,
      liveSnapshot,
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
