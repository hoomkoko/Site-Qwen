export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, logAudit, getClientIp } from "@/lib/api-utils";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const tourOptionSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  price: z.number().min(0, "Price must be >= 0"),
  originalPrice: z.number().min(0).optional().nullable(),
  discountPct: z.number().int().min(0).max(100).optional().nullable(),
  isPopular: z.boolean().optional(),
  greetingLang: z.string().max(100).optional().nullable(),
  meetingPoint: z.string().max(500).optional().nullable(),
  cancellationHrs: z.number().int().min(0).optional().nullable(),
  reserveNowPay: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// GET /api/admin/tours/[id]/options
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse("Tour not found", 404);

    const options = await prisma.tourOption.findMany({
      where: { tourId },
      orderBy: { sortOrder: "asc" },
    });

    return successResponse(options);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/admin/tours/[id]/options
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse("Tour not found", 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const parsed = tourOptionSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map(i => i.message).join(", ");
      return errorResponse(msg, 400);
    }

    const option = await prisma.tourOption.create({
      data: { tourId, ...parsed.data },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "CREATE_TOUR_OPTION",
      targetType: "TourOption",
      targetId: option.id,
      metadata: { tourId, title: parsed.data.title },
      ip: getClientIp(req),
    });

    return successResponse(option, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
