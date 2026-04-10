export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { createTourOptionSchema } from '@/features/admin/tour-options/lib/tour-option-schema';

type Params = { params: Promise<{ id: string }> };

// GET /api/admin/tours/[id]/options
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse('Tour not found', 404);

    const options = await prisma.tourOption.findMany({
      where: { tourId },
      orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }],
    });

    return successResponse(options);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/admin/tours/[id]/options
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse('Tour not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const parsed = createTourOptionSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(', ');
      return errorResponse(msg, 400);
    }

    const optionsCount = await prisma.tourOption.count({ where: { tourId } });
    const nextData = {
      ...parsed.data,
      sortOrder: parsed.data.sortOrder ?? optionsCount,
      isDefault: parsed.data.isDefault || optionsCount === 0,
    };
    const createData = {
      ...nextData,
      meetingOverride:
        nextData.meetingOverride === null
          ? Prisma.DbNull
          : (nextData.meetingOverride as Prisma.InputJsonValue | undefined),
      pricingTiers:
        nextData.pricingTiers.length > 0
          ? (nextData.pricingTiers as Prisma.InputJsonValue)
          : Prisma.DbNull,
    };

    const option = await prisma.$transaction(async (tx) => {
      if (nextData.isDefault) {
        await tx.tourOption.updateMany({
          where: { tourId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.tourOption.create({
        data: { tourId, ...createData },
      });
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: option.id,
      metadata: { tourId, title: nextData.title, isDefault: nextData.isDefault },
      ip: getClientIp(req),
    });

    return successResponse(option, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
