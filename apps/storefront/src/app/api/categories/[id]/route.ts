export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  slugify,
  handlePrismaUniqueError,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { updateCategorySchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

type Params = { params: Promise<{ id: string }> };

// GET /api/categories/[id] — public single category
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const category = await prisma.tourCategory.findUnique({
      where: { id },
      include: { _count: { select: { tours: true } } },
    });
    if (!category) return errorResponse('Category not found', 404);
    return successResponse(category);
  } catch (err: unknown) {
    log('error', 'CATEGORY_DETAIL_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// PATCH /api/categories/[id] — admin update
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const existing = await prisma.tourCategory.findUnique({ where: { id } });
    if (!existing) return errorResponse('Category not found', 404);

    const validation = validateBody(updateCategorySchema, body);
    if (!validation.success) return validation.response;
    const data = validation.data;

    const slug = data.slug ? slugify(data.slug) : data.name ? slugify(data.name) : undefined;

    const category = await prisma.tourCategory.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(slug !== undefined && { slug }),
        ...(data.color !== undefined && { color: data.color ? data.color.toLowerCase() : null }),
        ...(data.image !== undefined && { image: data.image || null }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.isVisible !== undefined && { isVisible: data.isVisible }),
        ...(data.orderIndex !== undefined && { orderIndex: data.orderIndex }),
      },
      include: { _count: { select: { tours: true } } },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_CATEGORY',
      targetType: 'TourCategory',
      targetId: id,
      metadata: { name: category.name },
      ip: getClientIp(req),
    });

    revalidateTag('tour-facets', 'max');

    return successResponse(category);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    log('error', 'CATEGORY_UPDATE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/categories/[id] — admin delete
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const { id } = await params;

    const category = await prisma.tourCategory.findUnique({
      where: { id },
      include: { _count: { select: { tours: true } } },
    });
    if (!category) return errorResponse('Category not found', 404);

    if (category._count.tours > 0) {
      return errorResponse(
        `${category._count.tours} tour${category._count.tours > 1 ? 's' : ''} use this category — reassign before deleting`,
        409
      );
    }

    await prisma.tourCategory.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_CATEGORY',
      targetType: 'TourCategory',
      targetId: id,
      metadata: { name: category.name },
      ip: getClientIp(req),
    });

    revalidateTag('tour-facets', 'max');

    return successResponse({ message: 'Category deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'CATEGORY_DELETE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
