import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id] — public single tour
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    // Support lookup by slug or id
    const tour = await prisma.tour.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: true,
        location: true,
        reviews: {
          where: { isApproved: true },
          include: { user: { select: { id: true, name: true, image: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!tour) return errorResponse("Tour not found", 404);
    return successResponse(tour);
  } catch {
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/tours/[id] — admin only
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tour not found", 404);

    const tour = await prisma.tour.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        slug: body.slug ?? existing.slug,
        description: body.description ?? existing.description,
        price: body.price !== undefined ? parseFloat(body.price) : existing.price,
        durationText: body.durationText ?? existing.durationText,
        durationHours: body.durationHours !== undefined ? parseFloat(body.durationHours) : existing.durationHours,
        currency: body.currency ?? existing.currency,
        capacity: body.capacity !== undefined ? parseInt(body.capacity) : existing.capacity,
        mainImage: body.mainImage ?? existing.mainImage,
        sideImages: body.sideImages ?? existing.sideImages,
        images: body.images ?? existing.images,
        gallery: body.gallery ?? existing.gallery,
        badge: body.badge ?? existing.badge,
        highlights: body.highlights ?? existing.highlights,
        itinerary: body.itinerary ?? existing.itinerary,
        includes: body.includes ?? existing.includes,
        excludes: body.excludes ?? existing.excludes,
        pricingType: body.pricingType ?? existing.pricingType,
        adultPrice: body.adultPrice !== undefined ? parseFloat(body.adultPrice) : existing.adultPrice,
        adultDiscount: body.adultDiscount !== undefined ? parseFloat(body.adultDiscount) : existing.adultDiscount,
        childPrice: body.childPrice !== undefined ? parseFloat(body.childPrice) : existing.childPrice,
        childDiscount: body.childDiscount !== undefined ? parseFloat(body.childDiscount) : existing.childDiscount,
        infantPrice: body.infantPrice !== undefined ? parseFloat(body.infantPrice) : existing.infantPrice,
        infantDiscount: body.infantDiscount !== undefined ? parseFloat(body.infantDiscount) : existing.infantDiscount,
        basePriceDiscount: body.basePriceDiscount !== undefined ? parseFloat(body.basePriceDiscount) : existing.basePriceDiscount,
        guideInfo: body.guideInfo ?? existing.guideInfo,
        meetingInfo: body.meetingInfo ?? existing.meetingInfo,
        durationParams: body.durationParams ?? existing.durationParams,
        startDate: body.startDate ? new Date(body.startDate) : existing.startDate,
        endDate: body.endDate ? new Date(body.endDate) : existing.endDate,
        categoryId: body.categoryId ?? existing.categoryId,
        locationId: body.locationId ?? existing.locationId,
      },
      include: { category: true, location: true },
    });

    return successResponse(tour);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "status" in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/tours/[id] — admin only
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tour not found", 404);

    await prisma.tour.delete({ where: { id } });
    return successResponse({ message: "Tour deleted" });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "status" in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
