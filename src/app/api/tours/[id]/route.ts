export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  safeParseDate,
  isValidStatus,
  validateMaxLength,
  handlePrismaUniqueError,
  logAudit,
  getClientIp,
} from "@/lib/api-utils";
import { log } from "@/lib/logger";

const TOUR_STATUSES = ["active", "inactive", "draft"];

const publicTourDetailSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  price: true,
  durationParams: true,
  durationText: true,
  durationHours: true,
  includes: true,
  excludes: true,
  currency: true,
  capacity: true,
  mainImage: true,
  sideImages: true,
  images: true,
  gallery: true,
  badge: true,
  highlights: true,
  itinerary: true,
  rating: true,
  reviewCount: true,
  pricingType: true,
  customTag: true,
  basePriceDiscount: true,
  adultPrice: true,
  adultDiscount: true,
  childPrice: true,
  childDiscount: true,
  infantPrice: true,
  infantDiscount: true,
  isGroupPackage: true,
  packageTourIds: true,
  comboDiscount: true,
  otaPrice: true,
  importantInfo: true,
  bookingQuestions: true,
  addons: true,
  guideInfo: true,
  meetingInfo: true,
  startDate: true,
  endDate: true,
  status: true,
  subtitle: true,
  videoUrl: true,
  verticalVideo: true,
  createdAt: true,
  updatedAt: true,
  category: true,
  location: true,
  reviews: {
    where: { isApproved: true },
    include: { user: { select: { id: true, name: true, image: true } } },
    orderBy: { createdAt: "desc" as const },
  },
} as const;

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id] — public single tour
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    // Support lookup by slug or id
    const tour = await prisma.tour.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: publicTourDetailSelect,
    });

    if (!tour) return errorResponse("Tour not found", 404);
    return successResponse(tour);
  } catch (err: unknown) {
    log("error", "TOUR_DETAIL_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/tours/[id] — admin only
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tour not found", 404);

    const tooLong = validateMaxLength(body, { title: 300, description: 10000, subtitle: 500 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    if (body.status !== undefined && !isValidStatus(body.status, TOUR_STATUSES)) {
      return errorResponse(`Invalid status. Allowed: ${TOUR_STATUSES.join(", ")}`, 400);
    }

    const startDate = body.startDate ? safeParseDate(body.startDate) : undefined;
    const endDate = body.endDate ? safeParseDate(body.endDate) : undefined;
    if (body.startDate && !startDate) return errorResponse("Invalid startDate format", 400);
    if (body.endDate && !endDate) return errorResponse("Invalid endDate format", 400);

    const tour = await prisma.tour.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        slug: body.slug ?? existing.slug,
        status: body.status ?? existing.status,
        subtitle: body.subtitle !== undefined ? body.subtitle : existing.subtitle,
        videoUrl: body.videoUrl !== undefined ? body.videoUrl : existing.videoUrl,
        verticalVideo: body.verticalVideo !== undefined ? body.verticalVideo : existing.verticalVideo,
        description: body.description ?? existing.description,
        price: body.price !== undefined ? parseFloat(body.price as string) : existing.price,
        durationText: body.durationText ?? existing.durationText,
        durationHours: body.durationHours !== undefined ? parseFloat(body.durationHours as string) : existing.durationHours,
        currency: body.currency ?? existing.currency,
        capacity: body.capacity !== undefined ? parseInt(body.capacity as string) : existing.capacity,
        mainImage: body.mainImage ?? existing.mainImage,
        sideImages: body.sideImages ?? existing.sideImages,
        images: body.images ?? existing.images,
        gallery: body.gallery ?? existing.gallery,
        badge: body.badge ?? existing.badge,
        highlights: body.highlights ?? existing.highlights,
        itinerary: (body.itinerary ?? existing.itinerary ?? Prisma.DbNull) as Prisma.InputJsonValue,
        includes: body.includes ?? existing.includes,
        excludes: body.excludes ?? existing.excludes,
        pricingType: body.pricingType ?? existing.pricingType,
        customTag: body.customTag !== undefined ? body.customTag : existing.customTag,
        adultPrice: body.adultPrice !== undefined ? parseFloat(body.adultPrice as string) : existing.adultPrice,
        adultDiscount: body.adultDiscount !== undefined ? parseFloat(body.adultDiscount as string) : existing.adultDiscount,
        childPrice: body.childPrice !== undefined ? parseFloat(body.childPrice as string) : existing.childPrice,
        childDiscount: body.childDiscount !== undefined ? parseFloat(body.childDiscount as string) : existing.childDiscount,
        infantPrice: body.infantPrice !== undefined ? parseFloat(body.infantPrice as string) : existing.infantPrice,
        infantDiscount: body.infantDiscount !== undefined ? parseFloat(body.infantDiscount as string) : existing.infantDiscount,
        basePriceDiscount: body.basePriceDiscount !== undefined ? parseFloat(body.basePriceDiscount as string) : existing.basePriceDiscount,
        isGroupPackage: body.isGroupPackage !== undefined ? body.isGroupPackage === true : existing.isGroupPackage,
        packageTourIds: body.packageTourIds !== undefined ? (Array.isArray(body.packageTourIds) ? body.packageTourIds : []) : existing.packageTourIds,
        comboDiscount: body.comboDiscount !== undefined ? (body.comboDiscount ? parseFloat(body.comboDiscount as string) : null) : existing.comboDiscount,
        otaPrice: body.otaPrice !== undefined
          ? (body.otaPrice !== null && body.otaPrice !== "" ? parseFloat(body.otaPrice as string) : null)
          : existing.otaPrice,
        importantInfo: body.importantInfo !== undefined ? (Array.isArray(body.importantInfo) ? body.importantInfo : []) : existing.importantInfo,
        bookingQuestions: (body.bookingQuestions ?? existing.bookingQuestions ?? Prisma.DbNull) as Prisma.InputJsonValue,
        addons: (body.addons ?? existing.addons ?? Prisma.DbNull) as Prisma.InputJsonValue,
        guideInfo: (body.guideInfo ?? existing.guideInfo ?? Prisma.DbNull) as Prisma.InputJsonValue,
        meetingInfo: (body.meetingInfo ?? existing.meetingInfo ?? Prisma.DbNull) as Prisma.InputJsonValue,
        tourContent: (body.tourContent ?? existing.tourContent ?? Prisma.DbNull) as Prisma.InputJsonValue,
        durationParams: (body.durationParams ?? existing.durationParams ?? Prisma.DbNull) as Prisma.InputJsonValue,
        startDate: startDate !== undefined ? startDate : existing.startDate,
        endDate: endDate !== undefined ? endDate : existing.endDate,
        categoryId: body.categoryId ?? existing.categoryId,
        locationId: body.locationId ?? existing.locationId,
      },
      include: { category: true, location: true },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "UPDATE_TOUR",
      targetType: "Tour",
      targetId: id,
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "UPDATE_TOUR", targetId: id } });

    return successResponse(tour);
  } catch (err: unknown) {
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    if (err && typeof err === "object" && "status" in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/tours/[id] — admin only
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tour not found", 404);

    await prisma.tour.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_TOUR",
      targetType: "Tour",
      targetId: id,
      metadata: { title: existing.title },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "DELETE_TOUR", targetId: id, title: existing.title } });

    return successResponse({ message: "Tour deleted" });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "status" in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
