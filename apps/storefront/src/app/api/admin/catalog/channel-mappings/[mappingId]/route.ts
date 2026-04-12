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
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';

type Params = { params: Promise<{ mappingId: string }> };

function normalizeString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { mappingId } = await params;
    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const existing = await prisma.catalogChannelMapping.findUnique({
      where: { id: mappingId },
    });
    if (!existing) {
      return errorResponse('Channel mapping not found.', 404);
    }

    const nextChannelCode =
      payload.channelCode !== undefined ? normalizeString(payload.channelCode) : undefined;
    const nextExternalRef =
      payload.externalRef !== undefined ? normalizeString(payload.externalRef) : undefined;
    const nextSyncedRaw =
      payload.lastSyncedAt !== undefined ? normalizeString(payload.lastSyncedAt) : undefined;
    const nextSyncedAt = nextSyncedRaw ? new Date(nextSyncedRaw) : null;

    if (payload.channelCode !== undefined && !nextChannelCode) {
      return errorResponse('channelCode cannot be empty.', 400);
    }

    if (payload.externalRef !== undefined && !nextExternalRef) {
      return errorResponse('externalRef cannot be empty.', 400);
    }

    if (nextSyncedRaw && (!nextSyncedAt || Number.isNaN(nextSyncedAt.getTime()))) {
      return errorResponse('lastSyncedAt must be a valid datetime.', 400);
    }

    const updated = await prisma.catalogChannelMapping.update({
      where: { id: mappingId },
      data: {
        parentEntityId:
          payload.parentEntityId !== undefined
            ? normalizeString(payload.parentEntityId)
            : undefined,
        channelCode: nextChannelCode ?? undefined,
        externalRef: nextExternalRef ?? undefined,
        mappingStatus:
          payload.mappingStatus !== undefined
            ? (normalizeString(payload.mappingStatus) ?? existing.mappingStatus)
            : undefined,
        readiness:
          payload.readiness !== undefined
            ? (normalizeString(payload.readiness) ?? existing.readiness)
            : undefined,
        notes: payload.notes !== undefined ? normalizeString(payload.notes) : undefined,
        attributes:
          payload.attributes !== undefined
            ? payload.attributes && typeof payload.attributes === 'object'
              ? (payload.attributes as Prisma.InputJsonValue)
              : Prisma.DbNull
            : undefined,
        lastSyncedAt:
          payload.lastSyncedAt !== undefined ? (nextSyncedRaw ? nextSyncedAt : null) : undefined,
        updatedById: admin.id,
        updatedByEmail: admin.email,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_CATALOG_CHANNEL_MAPPING',
      targetType: 'CatalogChannelMapping',
      targetId: mappingId,
      metadata: {
        before: existing,
        after: updated,
      },
      ip: getClientIp(req),
    });

    return successResponse({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      lastSyncedAt: updated.lastSyncedAt?.toISOString() ?? null,
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { mappingId } = await params;

    const existing = await prisma.catalogChannelMapping.findUnique({
      where: { id: mappingId },
    });
    if (!existing) {
      return errorResponse('Channel mapping not found.', 404);
    }

    await prisma.catalogChannelMapping.delete({
      where: { id: mappingId },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_CATALOG_CHANNEL_MAPPING',
      targetType: 'CatalogChannelMapping',
      targetId: mappingId,
      metadata: {
        deleted: existing,
      },
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Channel mapping deleted.' });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
