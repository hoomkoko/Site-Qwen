export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
  successResponse,
} from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { getExperimentStats } from '@/lib/feature-flags';

const featureFlagSchema = z
  .object({
    key: z
      .string()
      .min(2, 'Key must be at least 2 characters')
      .max(80, 'Key cannot exceed 80 characters')
      .regex(/^[a-z0-9-]+$/, 'Key must use lowercase letters, numbers, and dashes only'),
    name: z.string().min(2, 'Name must be at least 2 characters').max(120),
    description: z.string().max(500).optional().nullable(),
    variants: z
      .array(z.string().min(1).max(64))
      .min(1, 'At least one variant is required')
      .max(6, 'Use up to 6 variants'),
    allocation: z.record(z.string(), z.number().int().min(0).max(100)),
    isActive: z.boolean().default(false),
    startDate: z.union([z.string().datetime(), z.null()]).optional(),
    endDate: z.union([z.string().datetime(), z.null()]).optional(),
    targetAudience: z.record(z.string(), z.unknown()).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    const normalizedVariants = value.variants.map((variant) => variant.trim()).filter(Boolean);
    const uniqueVariants = new Set(normalizedVariants);

    if (uniqueVariants.size !== normalizedVariants.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['variants'],
        message: 'Variant names must be unique.',
      });
    }

    const allocationKeys = Object.keys(value.allocation);

    if (allocationKeys.length !== normalizedVariants.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Allocation entries must match the provided variants.',
      });
    }

    if (!normalizedVariants.every((variant) => allocationKeys.includes(variant))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Every variant needs an allocation entry.',
      });
    }

    const totalAllocation = normalizedVariants.reduce(
      (sum, variant) => sum + (value.allocation[variant] ?? 0),
      0
    );

    if (totalAllocation !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Allocation must total exactly 100%.',
      });
    }

    if (value.startDate && value.endDate && new Date(value.startDate) > new Date(value.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be after the start date.',
      });
    }
  });

function normalizeFlag(flag: {
  id: string;
  key: string;
  name: string;
  description: string | null;
  variants: Prisma.JsonValue;
  allocation: Prisma.JsonValue;
  isActive: boolean;
  startDate: Date | null;
  endDate: Date | null;
  targetAudience: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: flag.id,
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
    createdAt: flag.createdAt.toISOString(),
    updatedAt: flag.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    await requireAdminCapability('featureFlags:manage');

    const flags = await prisma.featureFlag.findMany({
      orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
    });

    const flagsWithStats = await Promise.all(
      flags.map(async (flag) => ({
        ...normalizeFlag(flag),
        stats: await getExperimentStats(flag.id),
      }))
    );

    const now = Date.now();

    return successResponse({
      flags: flagsWithStats,
      counts: {
        total: flagsWithStats.length,
        active: flagsWithStats.filter((flag) => flag.isActive).length,
        scheduled: flagsWithStats.filter(
          (flag) => flag.startDate && new Date(flag.startDate).getTime() > now
        ).length,
        expired: flagsWithStats.filter(
          (flag) => flag.endDate && new Date(flag.endDate).getTime() < now
        ).length,
      },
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
    const admin = await requireAdminCapability('featureFlags:manage');
    const body = await req.json();
    const result = featureFlagSchema.safeParse(body);

    if (!result.success) {
      return errorResponse(result.error.issues[0]?.message ?? 'Validation error', 400);
    }

    const data = result.data;
    const created = await prisma.featureFlag.create({
      data: {
        key: data.key,
        name: data.name,
        description: data.description ?? null,
        variants: data.variants as Prisma.InputJsonValue,
        allocation: data.allocation as Prisma.InputJsonValue,
        isActive: data.isActive,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        targetAudience: (data.targetAudience ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_FEATURE_FLAG',
      targetType: 'FeatureFlag',
      targetId: created.id,
      metadata: {
        key: created.key,
        name: created.name,
        isActive: created.isActive,
      },
      ip: getClientIp(req),
    });

    return successResponse(normalizeFlag(created), 201);
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    const uniqueError = handlePrismaUniqueError(error);
    if (uniqueError) {
      return uniqueError;
    }

    return errorResponse('Internal server error', 500);
  }
}
