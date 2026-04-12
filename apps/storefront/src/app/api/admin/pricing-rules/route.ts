export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  logAudit,
  parsePagination,
  safeJsonParse,
  successResponse,
} from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

const pricingRuleTypes = ['SURGE', 'EARLY_BIRD', 'LAST_MINUTE', 'SEASONAL', 'GROUP'] as const;

type PricingRuleType = (typeof pricingRuleTypes)[number];

function asDateIso(value: Date | null) {
  return value ? value.toISOString() : null;
}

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

function parseType(value: unknown): PricingRuleType | null {
  if (typeof value !== 'string') {
    return null;
  }
  return pricingRuleTypes.includes(value as PricingRuleType) ? (value as PricingRuleType) : null;
}

function serializeRule(rule: {
  id: string;
  name: string;
  type: PricingRuleType;
  multiplier: number;
  priority: number;
  isActive: boolean;
  startDate: Date | null;
  endDate: Date | null;
  minDaysBefore: number | null;
  maxDaysBefore: number | null;
  minOccupancy: number | null;
  minGroupSize: number | null;
  maxGroupSize: number | null;
  createdAt: Date;
  updatedAt: Date;
  tourId: string | null;
  tour?: {
    id: string;
    title: string;
    slug: string | null;
    status: string;
  } | null;
}) {
  return {
    id: rule.id,
    name: rule.name,
    type: rule.type,
    multiplier: rule.multiplier,
    priority: rule.priority,
    isActive: rule.isActive,
    startDate: asDateIso(rule.startDate),
    endDate: asDateIso(rule.endDate),
    minDaysBefore: rule.minDaysBefore,
    maxDaysBefore: rule.maxDaysBefore,
    minOccupancy: rule.minOccupancy,
    minGroupSize: rule.minGroupSize,
    maxGroupSize: rule.maxGroupSize,
    createdAt: rule.createdAt.toISOString(),
    updatedAt: rule.updatedAt.toISOString(),
    scope: rule.tourId ? 'tour' : 'global',
    tour: rule.tour
      ? {
          id: rule.tour.id,
          title: rule.tour.title,
          slug: rule.tour.slug,
          status: rule.tour.status,
        }
      : null,
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const tourId = req.nextUrl.searchParams.get('tourId');
    const ruleType = req.nextUrl.searchParams.get('type');
    const activeOnly = req.nextUrl.searchParams.get('active') === '1';
    const query = req.nextUrl.searchParams.get('q')?.trim();

    const where: Record<string, unknown> = {};

    if (tourId && tourId !== 'all') {
      where.tourId = tourId;
    }

    if (ruleType && ruleType !== 'all') {
      where.type = ruleType;
    }

    if (activeOnly) {
      where.isActive = true;
    }

    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { tour: { title: { contains: query, mode: 'insensitive' } } },
      ];
    }

    const [rules, total, counts] = await Promise.all([
      prisma.pricingRule.findMany({
        where,
        include: {
          tour: {
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { priority: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.pricingRule.count({ where }),
      prisma.$transaction([
        prisma.pricingRule.count(),
        prisma.pricingRule.count({ where: { isActive: true } }),
        prisma.pricingRule.count({ where: { tourId: null } }),
        prisma.pricingRule.count({ where: { NOT: { tourId: null } } }),
        prisma.pricingRule.count({
          where: {
            endDate: {
              lte: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
              gte: new Date(),
            },
          },
        }),
      ]),
    ]);

    return successResponse({
      rules: rules.map((rule) => serializeRule(rule)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      counts: {
        total: counts[0],
        active: counts[1],
        global: counts[2],
        tourScoped: counts[3],
        expiringSoon: counts[4],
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
    const admin = await requireAdminCapability('tours:write');
    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const name = normalizeString(payload.name);
    const type = parseType(payload.type);
    const multiplier = normalizeOptionalNumber(payload.multiplier);
    const tourId = normalizeString(payload.tourId);

    if (!name || !type || multiplier === null) {
      return errorResponse('name, type, and multiplier are required.', 400);
    }

    if (multiplier <= 0) {
      return errorResponse('multiplier must be a positive number.', 400);
    }

    if (tourId) {
      const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
      if (!tour) {
        return errorResponse('tourId does not exist.', 400);
      }
    }

    const created = await prisma.pricingRule.create({
      data: {
        name,
        type,
        multiplier,
        priority: normalizeOptionalInt(payload.priority) ?? 0,
        tourId: tourId ?? null,
        isActive: payload.isActive === undefined ? true : Boolean(payload.isActive),
        startDate: normalizeOptionalDate(payload.startDate),
        endDate: normalizeOptionalDate(payload.endDate),
        minDaysBefore: normalizeOptionalInt(payload.minDaysBefore),
        maxDaysBefore: normalizeOptionalInt(payload.maxDaysBefore),
        minOccupancy: normalizeOptionalNumber(payload.minOccupancy),
        minGroupSize: normalizeOptionalInt(payload.minGroupSize),
        maxGroupSize: normalizeOptionalInt(payload.maxGroupSize),
      },
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
          },
        },
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_PRICING_RULE',
      targetType: 'PricingRule',
      targetId: created.id,
      metadata: {
        name: created.name,
        type: created.type,
        scope: created.tourId ? 'tour' : 'global',
      },
      ip: getClientIp(req),
    });

    return successResponse({ rule: serializeRule(created) }, 201);
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const action = normalizeString(payload.action);
    const ids = Array.isArray(payload.ids)
      ? payload.ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (!action || !ids.length) {
      return errorResponse('action and ids are required for batch operations.', 400);
    }

    if (ids.length > 200) {
      return errorResponse('Batch operations support up to 200 rules.', 400);
    }

    let touched = 0;

    if (action === 'activate' || action === 'deactivate') {
      const result = await prisma.pricingRule.updateMany({
        where: { id: { in: ids } },
        data: { isActive: action === 'activate' },
      });
      touched = result.count;
    } else if (action === 'set-priority') {
      const priority = normalizeOptionalInt(payload.priority);
      if (priority === null) {
        return errorResponse('priority is required for set-priority action.', 400);
      }
      const result = await prisma.pricingRule.updateMany({
        where: { id: { in: ids } },
        data: { priority },
      });
      touched = result.count;
    } else if (action === 'delete') {
      const result = await prisma.pricingRule.deleteMany({
        where: { id: { in: ids } },
      });
      touched = result.count;
    } else {
      return errorResponse('Unsupported batch action.', 400);
    }

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'BATCH_UPDATE_PRICING_RULES',
      targetType: 'PricingRule',
      targetId: 'batch',
      metadata: {
        action,
        ids,
        touched,
        priority: action === 'set-priority' ? normalizeOptionalInt(payload.priority) : undefined,
      },
      ip: getClientIp(req),
    });

    return successResponse({
      action,
      touched,
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
