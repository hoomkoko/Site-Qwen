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

type Params = { params: Promise<{ id: string }> };

function diffFields(before: Record<string, unknown>, after: Record<string, unknown>) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();

  return keys.filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id } = await params;

    const [tour, latestDraft, latestPublished] = await Promise.all([
      prisma.tour.findUnique({ where: { id } }),
      getLatestCatalogEntityVersion({
        entityType: 'Tour',
        entityId: id,
        statuses: catalogDraftWorkspaceStatuses,
      }),
      getLatestCatalogEntityVersion({
        entityType: 'Tour',
        entityId: id,
        statuses: ['published'],
      }),
    ]);

    if (!tour) {
      return errorResponse('Tour not found', 404);
    }

    const liveSnapshot = latestPublished?.snapshot ?? normalizeCatalogSnapshot(tour);
    const draftSnapshot = latestDraft?.snapshot ?? liveSnapshot;
    const changedFields = diffFields(
      normalizeCatalogSnapshot(liveSnapshot),
      normalizeCatalogSnapshot(draftSnapshot)
    );

    return successResponse({
      entityType: 'Tour',
      entityId: id,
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
