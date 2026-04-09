export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

type Params = { params: Promise<{ id: string }> };

const featureFlagPatchSchema = z.object({
  key: z
    .string()
    .min(2, 'Key must be at least 2 characters')
    .max(80, 'Key cannot exceed 80 characters')
    .regex(/^[a-z0-9-]+$/, 'Key must use lowercase letters, numbers, and dashes only')
    .optional(),
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).optional().nullable(),
  variants: z.array(z.string().min(1).max(64)).min(1).max(6).optional(),
  allocation: z.record(z.string(), z.number().int().min(0).max(100)).optional(),
  isActive: z.boolean().optional(),
  startDate: z.union([z.string().datetime(), z.null()]).optional(),
  endDate: z.union([z.string().datetime(), z.null()]).optional(),
  targetAudience: z.record(z.string(), z.unknown()).optional().nullable(),
});

function normalizeExistingFlag(flag: {
  key: string;
  name: string;
  description: string | null;
  variants: Prisma.JsonValue;
  allocation: Prisma.JsonValue;
  isActive: boolean;
  startDate: Date | null;
  endDate: Date | null;
  targetAudience: Prisma.JsonValue;
}) {
  return {
    key: flag.key,
    name: flag.name,
    description: flag.description,
    variants: Array.isArray(flag.variants) ? (flag.variants as string[]) : [],
    allocation:
      flag.allocation && typeof flag.allocation === 'object' && !Array.isArray(flag.allocation)
        ? (flag.allocation as Record<string, number>)
        : {},
    isActive: flag.isActive,
    startDate: flag.startDate?.toISOString() ?? null,
    endDate: flag.endDate?.toISOString() ?? null,
    targetAudience:
      flag.targetAudience &&
      typeof flag.targetAudience === 'object' &&
      !Array.isArray(flag.targetAudience)
        ? (flag.targetAudience as Record<string, unknown>)
        : null,
  };
}

function validateMergedFlag(value: ReturnType<typeof normalizeExistingFlag>) {
  const normalizedVariants = value.variants.map((variant) => variant.trim()).filter(Boolean);
  const allocationKeys = Object.keys(value.allocation);
  const totalAllocation = normalizedVariants.reduce(
    (sum, variant) => sum + (value.allocation[variant] ?? 0),
    0
  );

  if (new Set(normalizedVariants).size !== normalizedVariants.length) {
    return 'Variant names must be unique.';
  }

  if (
    allocationKeys.length !== normalizedVariants.length ||
    !normalizedVariants.every((variant) => allocationKeys.includes(variant))
  ) {
    return 'Allocation entries must match the provided variants.';
  }

  if (totalAllocation !== 100) {
    return 'Allocation must total exactly 100%.';
  }

  if (value.startDate && value.endDate && new Date(value.startDate) > new Date(value.endDate)) {
    return 'End date must be after the start date.';
  }

  return null;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('featureFlags:manage');
    const { id } = await params;
    const existing = await prisma.featureFlag.findUnique({ where: { id } });

    if (!existing) {
      return errorResponse('Feature flag not found', 404);
    }

    const body = await req.json();
    const result = featureFlagPatchSchema.safeParse(body);

    if (!result.success) {
      return errorResponse(result.error.issues[0]?.message ?? 'Validation error', 400);
    }

    const merged = {
      ...normalizeExistingFlag(existing),
      ...result.data,
    };
    const validationError = validateMergedFlag(merged);

    if (validationError) {
      return errorResponse(validationError, 400);
    }

    const updated = await prisma.featureFlag.update({
      where: { id },
      data: {
        key: result.data.key,
        name: result.data.name,
        description: result.data.description,
        variants: result.data.variants
          ? (result.data.variants as Prisma.InputJsonValue)
          : undefined,
        allocation: result.data.allocation
          ? (result.data.allocation as Prisma.InputJsonValue)
          : undefined,
        isActive: result.data.isActive,
        startDate:
          result.data.startDate !== undefined
            ? result.data.startDate
              ? new Date(result.data.startDate)
              : null
            : undefined,
        endDate:
          result.data.endDate !== undefined
            ? result.data.endDate
              ? new Date(result.data.endDate)
              : null
            : undefined,
        targetAudience:
          result.data.targetAudience !== undefined
            ? ((result.data.targetAudience ?? Prisma.JsonNull) as Prisma.InputJsonValue)
            : undefined,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_FEATURE_FLAG',
      targetType: 'FeatureFlag',
      targetId: updated.id,
      metadata: {
        before: normalizeExistingFlag(existing),
        after: normalizeExistingFlag(updated),
      },
      ip: getClientIp(req),
    });

    return successResponse({
      id: updated.id,
      key: updated.key,
      name: updated.name,
      description: updated.description,
      variants: Array.isArray(updated.variants) ? (updated.variants as string[]) : [],
      allocation:
        updated.allocation &&
        typeof updated.allocation === 'object' &&
        !Array.isArray(updated.allocation)
          ? (updated.allocation as Record<string, number>)
          : {},
      isActive: updated.isActive,
      startDate: updated.startDate?.toISOString() ?? null,
      endDate: updated.endDate?.toISOString() ?? null,
      targetAudience:
        updated.targetAudience &&
        typeof updated.targetAudience === 'object' &&
        !Array.isArray(updated.targetAudience)
          ? (updated.targetAudience as Record<string, unknown>)
          : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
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
    const admin = await requireAdminCapability('featureFlags:manage');
    const { id } = await params;
    const existing = await prisma.featureFlag.findUnique({ where: { id } });

    if (!existing) {
      return errorResponse('Feature flag not found', 404);
    }

    await prisma.featureFlag.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_FEATURE_FLAG',
      targetType: 'FeatureFlag',
      targetId: id,
      metadata: {
        key: existing.key,
        name: existing.name,
      },
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Feature flag deleted.' });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
