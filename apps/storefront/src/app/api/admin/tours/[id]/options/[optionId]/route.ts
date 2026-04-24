export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { superAdminOptionStudioPatchSchema } from '@sealand/validation';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { applyOptionPayloadToSnapshot } from '@/lib/canonical-tour-option';
import { revalidateTourPublicSurfaces } from '@/lib/catalog-cache';
import {
  archiveLiveTourOption,
  upsertLiveTourOptionFromSnapshot,
} from '@/features/admin/catalog/lib/catalog-release-engine';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string; optionId: string }> };

// GET /api/admin/tours/[id]/options/[optionId]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId, optionId } = await params;

    const option = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!option) return errorResponse('Option not found', 404);

    const draftVersion = await getLatestCatalogEntityVersion({
      entityType: 'TourOption',
      entityId: optionId,
      statuses: [...catalogDraftWorkspaceStatuses, 'archived'],
    });

    const merged = draftVersion?.snapshot
      ? { ...option, ...(draftVersion.snapshot as Record<string, unknown>), id: option.id, tourId }
      : option;

    return successResponse(merged);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/admin/tours/[id]/options/[optionId]
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const parsed = superAdminOptionStudioPatchSchema.safeParse({ tourId, optionId, ...body });
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(', ');
      return errorResponse(msg, 400);
    }
    const latestDraftVersion = await getLatestCatalogEntityVersion({
      entityType: 'TourOption',
      entityId: optionId,
      statuses: [...catalogDraftWorkspaceStatuses, 'archived'],
    });

    const result = await prisma.$transaction(async (tx) => {
      const baseSnapshot = {
        ...existing,
        ...(latestDraftVersion?.snapshot as Record<string, unknown> | undefined),
        id: optionId,
        tourId,
      };

      const updated = applyOptionPayloadToSnapshot(
        baseSnapshot,
        parsed.data,
        body as Record<string, unknown>
      );

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'TourOption',
        entityId: optionId,
        parentEntityType: 'Tour',
        parentEntityId: tourId,
        snapshot: updated,
        before: latestDraftVersion?.snapshot ?? existing,
        status: updated.status === 'inactive' ? 'archived' : 'draft',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      const liveOption = await upsertLiveTourOptionFromSnapshot({
        tx,
        tourId,
        optionId,
        snapshot: updated,
      });

      return { option: updated, version, liveOption };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: {
        tourId,
        before: existing,
        after: result.option,
        changes: parsed.data,
        version: result.version,
      },
      ip: getClientIp(req),
    });

    await revalidateTourPublicSurfaces(tourId);

    return successResponse(result.option);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/admin/tours/[id]/options/[optionId]
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    const version = await prisma.$transaction(async (tx) => {
      const archivedSnapshot = {
        ...existing,
        status: 'inactive',
        isDefault: false,
      };

      const archivedVersion = await createCatalogEntityVersion({
        tx,
        entityType: 'TourOption',
        entityId: optionId,
        parentEntityType: 'Tour',
        parentEntityId: tourId,
        snapshot: archivedSnapshot,
        before: existing,
        status: 'archived',
        changeNote: 'Option archived in draft workspace. Publish to apply live removal.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      await archiveLiveTourOption({ tx, tourId, optionId });

      return archivedVersion;
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: { tourId, title: existing.title, before: existing, version },
      ip: getClientIp(req),
    });

    await revalidateTourPublicSurfaces(tourId);

    return successResponse({ message: 'Option moved to archived draft state.' });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
