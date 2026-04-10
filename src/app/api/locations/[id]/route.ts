export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  slugify,
  logAudit,
  getClientIp,
  safeJsonParse,
  handlePrismaUniqueError,
} from '@/lib/api-utils';
import { buildLocationAuditSnapshot } from '@/features/admin/shared/lib/admin-audit-snapshots';
import { updateLocationSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

type Params = { params: Promise<{ id: string }> };

// PUT /api/locations/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const existing = await prisma.tourLocation.findUnique({ where: { id } });
    if (!existing) return errorResponse('Location not found', 404);

    const validation = validateBody(updateLocationSchema, body);
    if (!validation.success) return validation.response;
    const validatedData = validation.data;
    const beforeSnapshot = buildLocationAuditSnapshot(existing);

    const data: Record<string, unknown> = {};
    if (validatedData.name !== undefined) {
      data.name = validatedData.name;
      data.slug = validatedData.slug || slugify(validatedData.name);
    } else if (validatedData.slug !== undefined) {
      data.slug = slugify(validatedData.slug);
    }
    if (validatedData.image !== undefined) data.image = validatedData.image || null;
    if (validatedData.country !== undefined) data.country = validatedData.country || null;
    if (validatedData.latitude !== undefined) data.latitude = validatedData.latitude ?? null;
    if (validatedData.longitude !== undefined) data.longitude = validatedData.longitude ?? null;
    if (validatedData.timezone !== undefined) data.timezone = validatedData.timezone || null;

    const updated = await prisma.tourLocation.update({ where: { id }, data });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_LOCATION',
      targetType: 'TourLocation',
      targetId: id,
      metadata: {
        slug: updated.slug,
        name: updated.name,
        before: beforeSnapshot,
        after: buildLocationAuditSnapshot(updated),
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'UPDATE_LOCATION', targetId: id },
    });

    revalidateTag('tour-facets', 'max');

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/locations/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;

    const existing = await prisma.tourLocation.findUnique({ where: { id } });
    if (!existing) return errorResponse('Location not found', 404);

    await prisma.tourLocation.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_LOCATION',
      targetType: 'TourLocation',
      targetId: id,
      metadata: {
        slug: existing.slug,
        name: existing.name,
        before: buildLocationAuditSnapshot(existing),
        after: { deleted: true },
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_LOCATION', targetId: id },
    });

    revalidateTag('tour-facets', 'max');

    return successResponse({ message: 'Location deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
