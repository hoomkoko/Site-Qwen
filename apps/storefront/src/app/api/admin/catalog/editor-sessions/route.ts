export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { Prisma } from '@/generated/prisma';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { errorResponse, safeJsonParse, successResponse } from '@/lib/api-utils';
import type { AdminCapability } from '@/features/admin/shared/utils/permissions';

const LEASE_SECONDS = 90;
const editableEntityTypes = ['Tour', 'TourOption', 'GalleryImage'] as const;

type EditableEntityType = (typeof editableEntityTypes)[number];

function isEditableEntityType(value: unknown): value is EditableEntityType {
  return typeof value === 'string' && editableEntityTypes.includes(value as EditableEntityType);
}

function resolveCapability(entityType: EditableEntityType): AdminCapability {
  switch (entityType) {
    case 'GalleryImage':
      return 'gallery:manage';
    case 'Tour':
    case 'TourOption':
    default:
      return 'tours:write';
  }
}

function toJsonField(value: object | null) {
  return value ? (value as Prisma.InputJsonValue) : Prisma.DbNull;
}

async function expireStaleSessions(entityType: EditableEntityType, entityId: string) {
  await prisma.catalogEditorSession.updateMany({
    where: {
      entityType,
      entityId,
      status: 'active',
      leaseExpiresAt: { lte: new Date() },
    },
    data: {
      status: 'expired',
    },
  });
}

async function buildSessionSummary(params: {
  entityType: EditableEntityType;
  entityId: string;
  currentUserId: string;
}) {
  await expireStaleSessions(params.entityType, params.entityId);

  const now = new Date();
  const activeEditors = await prisma.catalogEditorSession.findMany({
    where: {
      entityType: params.entityType,
      entityId: params.entityId,
      status: 'active',
      leaseExpiresAt: { gt: now },
    },
    orderBy: [{ createdAt: 'asc' }, { lastHeartbeatAt: 'desc' }],
  });

  const advisoryLockHolder = activeEditors[0] ?? null;
  const hasConflict = activeEditors.some((session) => session.userId !== params.currentUserId);
  const currentSession =
    activeEditors.find((session) => session.userId === params.currentUserId) ?? null;

  return {
    entityType: params.entityType,
    entityId: params.entityId,
    leaseSeconds: LEASE_SECONDS,
    lockState: hasConflict ? 'conflict' : currentSession ? 'owned' : 'clear',
    hasConflict,
    advisoryLockHolder: advisoryLockHolder
      ? {
          id: advisoryLockHolder.id,
          userId: advisoryLockHolder.userId,
          userEmail: advisoryLockHolder.userEmail,
          userName: advisoryLockHolder.userName,
          lastHeartbeatAt: advisoryLockHolder.lastHeartbeatAt.toISOString(),
          leaseExpiresAt: advisoryLockHolder.leaseExpiresAt.toISOString(),
          isCurrentUser: advisoryLockHolder.userId === params.currentUserId,
        }
      : null,
    currentSession: currentSession
      ? {
          id: currentSession.id,
          leaseExpiresAt: currentSession.leaseExpiresAt.toISOString(),
          lastHeartbeatAt: currentSession.lastHeartbeatAt.toISOString(),
        }
      : null,
    activeEditors: activeEditors.map((session) => ({
      id: session.id,
      userId: session.userId,
      userEmail: session.userEmail,
      userName: session.userName,
      lastHeartbeatAt: session.lastHeartbeatAt.toISOString(),
      leaseExpiresAt: session.leaseExpiresAt.toISOString(),
      isCurrentUser: session.userId === params.currentUserId,
    })),
  };
}

function readEntityParams(req: NextRequest) {
  const entityType = req.nextUrl.searchParams.get('entityType');
  const entityId = req.nextUrl.searchParams.get('entityId');

  if (
    !isEditableEntityType(entityType) ||
    typeof entityId !== 'string' ||
    entityId.trim().length === 0
  ) {
    return null;
  }

  return {
    entityType,
    entityId: entityId.trim(),
  };
}

export async function GET(req: NextRequest) {
  try {
    const params = readEntityParams(req);
    if (!params) {
      return errorResponse('entityType and entityId are required.', 400);
    }

    const user = await requireAdminCapability(resolveCapability(params.entityType));
    const summary = await buildSessionSummary({
      entityType: params.entityType,
      entityId: params.entityId,
      currentUserId: user.id,
    });

    return successResponse(summary);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    const entityType = body?.entityType;
    const entityId = body?.entityId;
    const metadata =
      body?.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
        ? body.metadata
        : null;

    if (
      !isEditableEntityType(entityType) ||
      typeof entityId !== 'string' ||
      entityId.trim().length === 0
    ) {
      return errorResponse('entityType and entityId are required.', 400);
    }

    const user = await requireAdminCapability(resolveCapability(entityType));
    const now = new Date();
    const leaseExpiresAt = new Date(now.getTime() + LEASE_SECONDS * 1000);

    await prisma.catalogEditorSession.upsert({
      where: {
        entityType_entityId_userId: {
          entityType,
          entityId: entityId.trim(),
          userId: user.id,
        },
      },
      update: {
        status: 'active',
        userEmail: user.email ?? null,
        userName: user.name ?? null,
        leaseExpiresAt,
        lastHeartbeatAt: now,
        metadata: toJsonField(metadata),
      },
      create: {
        entityType,
        entityId: entityId.trim(),
        userId: user.id,
        userEmail: user.email ?? null,
        userName: user.name ?? null,
        status: 'active',
        leaseExpiresAt,
        lastHeartbeatAt: now,
        metadata: toJsonField(metadata),
      },
    });

    const summary = await buildSessionSummary({
      entityType,
      entityId: entityId.trim(),
      currentUserId: user.id,
    });

    return successResponse(summary);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    const entityType = body?.entityType;
    const entityId = body?.entityId;

    if (
      !isEditableEntityType(entityType) ||
      typeof entityId !== 'string' ||
      entityId.trim().length === 0
    ) {
      return errorResponse('entityType and entityId are required.', 400);
    }

    const user = await requireAdminCapability(resolveCapability(entityType));
    const now = new Date();

    await prisma.catalogEditorSession.updateMany({
      where: {
        entityType,
        entityId: entityId.trim(),
        userId: user.id,
      },
      data: {
        status: 'released',
        leaseExpiresAt: now,
        lastHeartbeatAt: now,
      },
    });

    const summary = await buildSessionSummary({
      entityType,
      entityId: entityId.trim(),
      currentUserId: user.id,
    });

    return successResponse(summary);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
