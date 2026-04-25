export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { cancellationPolicySchema, validateBody } from '@/lib/validations';

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id]/cancellation-policy — public
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id: tourId } = await params;

    const policy = await prisma.cancellationPolicy.findUnique({ where: { tourId } });
    if (!policy) return errorResponse('No cancellation policy defined for this tour', 404);

    return successResponse(policy);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/tours/[id]/cancellation-policy — admin only
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse('Tour not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(cancellationPolicySchema, body);
    if (!validation.success) return validation.response;

    const existing = await prisma.cancellationPolicy.findUnique({ where: { tourId } });
    if (existing) return errorResponse('Policy already exists. Use PUT to update.', 409);

    const policy = await prisma.cancellationPolicy.create({
      data: { tourId, ...validation.data },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_CANCELLATION_POLICY',
      targetType: 'Tour',
      targetId: tourId,
      metadata: validation.data,
      ip: getClientIp(req),
    });

    return successResponse(policy, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/tours/[id]/cancellation-policy — admin only
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId } = await params;

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(cancellationPolicySchema.partial(), body);
    if (!validation.success) return validation.response;

    const policy = await prisma.cancellationPolicy.upsert({
      where: { tourId },
      create: { tourId, ...validation.data },
      update: validation.data,
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_CANCELLATION_POLICY',
      targetType: 'Tour',
      targetId: tourId,
      metadata: validation.data,
      ip: getClientIp(req),
    });

    return successResponse(policy);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/tours/[id]/cancellation-policy — admin only
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId } = await params;

    const policy = await prisma.cancellationPolicy.findUnique({ where: { tourId } });
    if (!policy) return errorResponse('Policy not found', 404);

    await prisma.cancellationPolicy.delete({ where: { tourId } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_CANCELLATION_POLICY',
      targetType: 'Tour',
      targetId: tourId,
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Policy deleted' });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
