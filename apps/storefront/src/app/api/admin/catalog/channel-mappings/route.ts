export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
  safeJsonParse,
  successResponse,
} from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';

function normalizeString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeStatus(value: unknown, fallback: string) {
  const normalized = normalizeString(value);
  return normalized ?? fallback;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

    const entityType = req.nextUrl.searchParams.get('entityType');
    const entityId = req.nextUrl.searchParams.get('entityId');
    const parentEntityId = req.nextUrl.searchParams.get('parentEntityId');
    const channelCode = req.nextUrl.searchParams.get('channelCode');
    const mappingStatus = req.nextUrl.searchParams.get('mappingStatus');
    const limit = Math.min(
      200,
      Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '120'))
    );

    const mappings = await prisma.catalogChannelMapping.findMany({
      where: {
        ...(entityType ? { entityType } : {}),
        ...(entityId ? { entityId } : {}),
        ...(parentEntityId ? { parentEntityId } : {}),
        ...(channelCode ? { channelCode } : {}),
        ...(mappingStatus ? { mappingStatus } : {}),
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });

    return successResponse({
      mappings: mappings.map((mapping) => ({
        ...mapping,
        createdAt: mapping.createdAt.toISOString(),
        updatedAt: mapping.updatedAt.toISOString(),
        lastSyncedAt: mapping.lastSyncedAt?.toISOString() ?? null,
      })),
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const entityType = normalizeString(payload.entityType);
    const entityId = normalizeString(payload.entityId);
    const channelCode = normalizeString(payload.channelCode);
    const externalRef = normalizeString(payload.externalRef);

    if (!entityType || !entityId || !channelCode || !externalRef) {
      return errorResponse('entityType, entityId, channelCode, and externalRef are required.', 400);
    }

    const mapping = await prisma.catalogChannelMapping.create({
      data: {
        entityType,
        entityId,
        parentEntityId: normalizeString(payload.parentEntityId),
        channelCode,
        externalRef,
        mappingStatus: normalizeStatus(payload.mappingStatus, 'pending'),
        readiness: normalizeStatus(payload.readiness, 'watch'),
        notes: normalizeString(payload.notes),
        attributes:
          payload.attributes && typeof payload.attributes === 'object'
            ? (payload.attributes as Prisma.InputJsonValue)
            : Prisma.DbNull,
        createdById: admin.id,
        createdByEmail: admin.email,
        updatedById: admin.id,
        updatedByEmail: admin.email,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_CATALOG_CHANNEL_MAPPING',
      targetType: 'CatalogChannelMapping',
      targetId: mapping.id,
      metadata: {
        entityType: mapping.entityType,
        entityId: mapping.entityId,
        channelCode: mapping.channelCode,
        externalRef: mapping.externalRef,
      },
      ip: getClientIp(req),
    });

    return successResponse(
      {
        ...mapping,
        createdAt: mapping.createdAt.toISOString(),
        updatedAt: mapping.updatedAt.toISOString(),
        lastSyncedAt: mapping.lastSyncedAt?.toISOString() ?? null,
      },
      201
    );
  } catch (error: unknown) {
    const uniqueErr = handlePrismaUniqueError(error);
    if (uniqueErr) {
      return uniqueErr;
    }

    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
