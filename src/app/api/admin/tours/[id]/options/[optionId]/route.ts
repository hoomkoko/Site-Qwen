export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, logAudit, getClientIp } from "@/lib/api-utils";
import { z } from "zod";

type Params = { params: Promise<{ id: string; optionId: string }> };

const tourOptionUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  price: z.number().min(0).optional(),
  originalPrice: z.number().min(0).optional().nullable(),
  discountPct: z.number().int().min(0).max(100).optional().nullable(),
  isPopular: z.boolean().optional(),
  greetingLang: z.string().max(100).optional().nullable(),
  meetingPoint: z.string().max(500).optional().nullable(),
  cancellationHrs: z.number().int().min(0).optional().nullable(),
  reserveNowPay: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// PUT /api/admin/tours/[id]/options/[optionId]
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse("Option not found", 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const parsed = tourOptionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map(i => i.message).join(", ");
      return errorResponse(msg, 400);
    }

    const option = await prisma.tourOption.update({
      where: { id: optionId },
      data: parsed.data,
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "UPDATE_TOUR_OPTION",
      targetType: "TourOption",
      targetId: optionId,
      metadata: { tourId, ...parsed.data },
      ip: getClientIp(req),
    });

    return successResponse(option);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/admin/tours/[id]/options/[optionId]
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse("Option not found", 404);

    await prisma.tourOption.delete({ where: { id: optionId } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_TOUR_OPTION",
      targetType: "TourOption",
      targetId: optionId,
      metadata: { tourId, title: existing.title },
      ip: getClientIp(req),
    });

    return successResponse({ message: "Option deleted" });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
