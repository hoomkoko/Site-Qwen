export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { prisma } from '@/lib/prisma';
import { applyCatalogVersionToDraft } from '@/features/admin/catalog/lib/catalog-release-engine';

type Params = { params: Promise<{ versionId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('tours:write');
    const { versionId } = await params;
    const body = (await req.json().catch(() => null)) as { changeNote?: unknown } | null;
    const changeNote =
      typeof body?.changeNote === 'string' && body.changeNote.trim().length > 0
        ? body.changeNote.trim()
        : null;

    const result = await prisma.$transaction(async (tx) =>
      applyCatalogVersionToDraft({
        tx,
        versionId,
        changeNote,
        actor: { id: admin.id, email: admin.email },
      })
    );

    if (!result) {
      logAdminOperationFailure({
        operation: 'catalog.version.apply',
        durationMs: Date.now() - startedAt,
        statusCode: 404,
        userId: admin.id,
        details: {
          versionId,
          reason: 'version-not-found',
        },
      });
      return errorResponse('Catalog version not found.', 404);
    }

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'APPLY_CATALOG_VERSION',
      targetType: result.sourceVersion.entityType,
      targetId: result.sourceVersion.entityId,
      metadata: {
        sourceVersionId: result.sourceVersion.id,
        sourceVersionNumber: result.sourceVersion.versionNumber,
        appliedDraftVersion: result.appliedDraftVersion,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');
    revalidatePath('/admin');
    revalidatePath('/governance/releases');
    revalidatePath('/catalog/tours');
    revalidatePath('/catalog/options');
    revalidatePath('/releases');

    if (result.sourceVersion.entityType === 'Tour') {
      revalidatePath(`/catalog/tours/${result.sourceVersion.entityId}`);
      revalidatePath(`/catalog/tours/${result.sourceVersion.entityId}/preview`);
    }

    if (result.sourceVersion.entityType === 'TourOption' && result.sourceVersion.parentEntityId) {
      revalidatePath(`/catalog/tours/${result.sourceVersion.parentEntityId}`);
      revalidatePath(`/catalog/options/${result.sourceVersion.entityId}`);
      revalidatePath(`/catalog/options?tour=${result.sourceVersion.parentEntityId}`);
    }

    logAdminOperationSuccess({
      operation: 'catalog.version.apply',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        versionId: result.sourceVersion.id,
        entityType: result.sourceVersion.entityType,
        entityId: result.sourceVersion.entityId,
      },
    });

    return successResponse({
      message: `Applied ${result.sourceVersion.entityType} version ${result.sourceVersion.versionNumber} to draft workspace.`,
      sourceVersion: result.sourceVersion,
      appliedDraftVersion: result.appliedDraftVersion,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'catalog.version.apply',
        durationMs: Date.now() - startedAt,
        statusCode: err.status,
        details: { reason: err.message },
      });
      return errorResponse(err.message, err.status);
    }

    if (err instanceof Error) {
      logAdminOperationFailure({
        operation: 'catalog.version.apply',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        details: { reason: err.message },
      });
      return errorResponse(err.message, 400);
    }

    logAdminOperationFailure({
      operation: 'catalog.version.apply',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: String(err) },
    });

    return errorResponse('Internal server error', 500);
  }
}
