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
import { updateTourOptionSchema } from '@/features/admin/tour-options/lib/tour-option-schema';

type Params = { params: Promise<{ id: string; optionId: string }> };

// GET /api/admin/tours/[id]/options/[optionId]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId, optionId } = await params;

    const option = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!option) return errorResponse('Option not found', 404);

    return successResponse(option);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/admin/tours/[id]/options/[optionId]
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const parsed = updateTourOptionSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(', ');
      return errorResponse(msg, 400);
    }
    const { meetingOverride, pricingTiers, ...restData } = parsed.data;
    const updateData = {
      ...restData,
      ...(meetingOverride !== undefined
        ? {
            meetingOverride:
              meetingOverride === null ? Prisma.DbNull : (meetingOverride as Prisma.InputJsonValue),
          }
        : {}),
      ...(pricingTiers !== undefined
        ? {
            pricingTiers:
              pricingTiers.length > 0 ? (pricingTiers as Prisma.InputJsonValue) : Prisma.DbNull,
          }
        : {}),
    };

    const option = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault === true) {
        await tx.tourOption.updateMany({
          where: { tourId, id: { not: optionId }, isDefault: true },
          data: { isDefault: false },
        });
      }

      const updated = await tx.tourOption.update({
        where: { id: optionId },
        data: updateData,
      });

      if (existing.isDefault && parsed.data.isDefault === false) {
        const replacement = await tx.tourOption.findFirst({
          where: { tourId, id: { not: optionId } },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });

        if (replacement) {
          await tx.tourOption.update({
            where: { id: replacement.id },
            data: { isDefault: true },
          });
        } else {
          return tx.tourOption.update({
            where: { id: optionId },
            data: { isDefault: true },
          });
        }
      }

      return updated;
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: { tourId, ...parsed.data },
      ip: getClientIp(req),
    });

    return successResponse(option);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/admin/tours/[id]/options/[optionId]
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    await prisma.tourOption.delete({ where: { id: optionId } });

    if (existing.isDefault) {
      const replacement = await prisma.tourOption.findFirst({
        where: { tourId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });

      if (replacement) {
        await prisma.tourOption.update({
          where: { id: replacement.id },
          data: { isDefault: true },
        });
      }
    }

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: { tourId, title: existing.title },
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Option deleted' });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
