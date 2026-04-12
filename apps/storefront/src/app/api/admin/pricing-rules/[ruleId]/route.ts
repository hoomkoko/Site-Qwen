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

type Params = { params: Promise<{ ruleId: string }> };

function normalizeString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeOptionalNumber(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeOptionalInt(value: unknown) {
  const parsed = normalizeOptionalNumber(value);
  return parsed === null ? null : Math.round(parsed);
}

function normalizeOptionalDate(value: unknown) {
  const raw = normalizeString(value);
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { ruleId } = await params;
    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const existing = await prisma.pricingRule.findUnique({ where: { id: ruleId } });
    if (!existing) {
      return errorResponse('Pricing rule not found.', 404);
    }

    const name = payload.name !== undefined ? normalizeString(payload.name) : undefined;
    if (payload.name !== undefined && !name) {
      return errorResponse('name cannot be empty.', 400);
    }

    const multiplier =
      payload.multiplier !== undefined ? normalizeOptionalNumber(payload.multiplier) : undefined;
    if (
      payload.multiplier !== undefined &&
      (typeof multiplier !== 'number' || !Number.isFinite(multiplier) || multiplier <= 0)
    ) {
      return errorResponse('multiplier must be a positive number.', 400);
    }

    const tourId = payload.tourId !== undefined ? normalizeString(payload.tourId) : undefined;
    if (tourId) {
      const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
      if (!tour) {
        return errorResponse('tourId does not exist.', 400);
      }
    }

    const updated = await prisma.pricingRule.update({
      where: { id: ruleId },
      data: {
        name: name ?? undefined,
        multiplier: multiplier ?? undefined,
        priority:
          payload.priority !== undefined
            ? (normalizeOptionalInt(payload.priority) ?? undefined)
            : undefined,
        isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : undefined,
        tourId: payload.tourId !== undefined ? tourId : undefined,
        startDate:
          payload.startDate !== undefined ? normalizeOptionalDate(payload.startDate) : undefined,
        endDate: payload.endDate !== undefined ? normalizeOptionalDate(payload.endDate) : undefined,
        minDaysBefore:
          payload.minDaysBefore !== undefined
            ? normalizeOptionalInt(payload.minDaysBefore)
            : undefined,
        maxDaysBefore:
          payload.maxDaysBefore !== undefined
            ? normalizeOptionalInt(payload.maxDaysBefore)
            : undefined,
        minOccupancy:
          payload.minOccupancy !== undefined
            ? normalizeOptionalNumber(payload.minOccupancy)
            : undefined,
        minGroupSize:
          payload.minGroupSize !== undefined
            ? normalizeOptionalInt(payload.minGroupSize)
            : undefined,
        maxGroupSize:
          payload.maxGroupSize !== undefined
            ? normalizeOptionalInt(payload.maxGroupSize)
            : undefined,
      },
      include: {
        tour: {
          select: { id: true, title: true, slug: true, status: true },
        },
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_PRICING_RULE',
      targetType: 'PricingRule',
      targetId: ruleId,
      metadata: { before: existing, after: updated },
      ip: getClientIp(req),
    });

    return successResponse({
      rule: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        startDate: updated.startDate?.toISOString() ?? null,
        endDate: updated.endDate?.toISOString() ?? null,
      },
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
    const { ruleId } = await params;

    const existing = await prisma.pricingRule.findUnique({ where: { id: ruleId } });
    if (!existing) {
      return errorResponse('Pricing rule not found.', 404);
    }

    await prisma.pricingRule.delete({ where: { id: ruleId } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_PRICING_RULE',
      targetType: 'PricingRule',
      targetId: ruleId,
      metadata: { deleted: existing },
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Pricing rule deleted.' });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
