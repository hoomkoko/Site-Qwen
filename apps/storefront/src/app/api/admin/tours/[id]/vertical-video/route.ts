export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string }> };

function mapTourStatusToVersionStatus(status?: string | null) {
  return status === 'inactive' ? 'archived' : 'draft';
}

// DELETE /api/admin/tours/[id]/vertical-video
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id } = await params;

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse('Tour not found', 404);

    const latestDraftVersion = await getLatestCatalogEntityVersion({
      entityType: 'Tour',
      entityId: id,
      statuses: catalogDraftWorkspaceStatuses,
    });

    const baseSnapshot = {
      ...existing,
      ...(latestDraftVersion?.snapshot as Record<string, unknown> | undefined),
      id,
    };
    const snapshot = {
      ...baseSnapshot,
      verticalVideo: null,
    };

    const result = await prisma.$transaction(async (tx) => {
      const tour = await tx.tour.update({
        where: { id },
        data: { verticalVideo: null },
      });

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'Tour',
        entityId: id,
        snapshot,
        before: latestDraftVersion?.snapshot ?? existing,
        status: mapTourStatusToVersionStatus(
          typeof snapshot.status === 'string' ? snapshot.status : existing.status
        ),
        changeNote: 'Vertical video URL deleted from Tour Studio.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      return { tour, version };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR_VERTICAL_VIDEO',
      targetType: 'Tour',
      targetId: id,
      metadata: {
        before: existing.verticalVideo,
        after: null,
        version: result.version,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');
    if (typeof existing.slug === 'string' && existing.slug.length > 0) {
      revalidatePath(`/tours/${existing.slug}`);
    }
    if (typeof result.tour.slug === 'string' && result.tour.slug.length > 0) {
      revalidatePath(`/tours/${result.tour.slug}`);
    }

    return successResponse({
      id: result.tour.id,
      verticalVideo: result.tour.verticalVideo,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
