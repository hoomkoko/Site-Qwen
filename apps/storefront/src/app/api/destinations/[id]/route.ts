export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  logAudit,
  getClientIp,
  safeJsonParse,
  handlePrismaUniqueError,
} from '@/lib/api-utils';
import { buildDestinationAuditSnapshot } from '@/lib/control-plane/audit-snapshots';
import { getDestinationSlugSource, normalizeDestinationSlug } from '@/lib/destinations';
import { updateDestinationSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { Prisma } from '@/generated/prisma';

type Params = { params: Promise<{ id: string }> };

async function resolveUniqueDestinationSlug(slugSource: string, currentId: string) {
  const baseSlug = normalizeDestinationSlug(slugSource) ?? 'destination';
  let candidate = baseSlug;
  let suffix = 2;

  while (
    await prisma.destination.findFirst({
      where: { slug: candidate, id: { not: currentId } },
      select: { id: true },
    })
  ) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

// PUT /api/destinations/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) return errorResponse('Destination not found', 404);

    const validation = validateBody(updateDestinationSchema, body);
    if (!validation.success) return validation.response;
    const validatedData = validation.data;
    const beforeSnapshot = buildDestinationAuditSnapshot(existing);

    const data: Prisma.DestinationUpdateInput = {};
    if (validatedData.name !== undefined) data.name = validatedData.name;
    if (validatedData.description !== undefined) {
      data.description = validatedData.description || null;
    }
    if (validatedData.image !== undefined) data.image = validatedData.image || null;
    if (validatedData.tourCount !== undefined) data.tourCount = validatedData.tourCount;
    if (validatedData.langKey !== undefined) data.langKey = validatedData.langKey;
    if (validatedData.isActive !== undefined) data.isActive = validatedData.isActive;
    if (validatedData.isTop !== undefined) {
      data.isTop = (validatedData.isActive ?? existing.isActive) ? validatedData.isTop : false;
    } else if (validatedData.isActive === false) {
      data.isTop = false;
    }
    if (validatedData.metadata !== undefined) {
      data.metadata =
        validatedData.metadata === null
          ? Prisma.JsonNull
          : (validatedData.metadata as Prisma.InputJsonValue);
    }
    if (validatedData.orderIndex !== undefined) data.orderIndex = validatedData.orderIndex;
    if (
      validatedData.slug !== undefined ||
      validatedData.langKey !== undefined ||
      (!existing.slug && validatedData.name !== undefined)
    ) {
      data.slug = await resolveUniqueDestinationSlug(
        getDestinationSlugSource({
          slug: validatedData.slug ?? undefined,
          langKey: validatedData.langKey === undefined ? existing.langKey : validatedData.langKey,
          name: validatedData.name ?? existing.name,
        }),
        id
      );
    }

    const updated = await prisma.destination.update({ where: { id }, data });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_DESTINATION',
      targetType: 'Destination',
      targetId: id,
      metadata: {
        name: updated.name,
        before: beforeSnapshot,
        after: buildDestinationAuditSnapshot(updated),
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'UPDATE_DESTINATION', targetId: id },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/destinations/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;

    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) return errorResponse('Destination not found', 404);

    await prisma.destination.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_DESTINATION',
      targetType: 'Destination',
      targetId: id,
      metadata: {
        name: existing.name,
        before: buildDestinationAuditSnapshot(existing),
        after: { deleted: true },
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_DESTINATION', targetId: id },
    });

    return successResponse({ message: 'Destination deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
