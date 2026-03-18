import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  errorResponse,
  successResponse,
  validateRequired,
  slugify,
  parsePagination,
} from "@/lib/api-utils";

// GET /api/tours — public list with filters
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp);

    const category = sp.get("category");
    const location = sp.get("location");
    const search = sp.get("search");
    const minPrice = sp.get("minPrice");
    const maxPrice = sp.get("maxPrice");
    const sort = sp.get("sort"); // price_asc, price_desc, rating, newest

    const where: Record<string, unknown> = {};
    if (category) where.category = { slug: category };
    if (location) where.location = { slug: location };
    if (search) where.title = { contains: search, mode: "insensitive" };
    if (minPrice || maxPrice) {
      where.price = {
        ...(minPrice ? { gte: parseFloat(minPrice) } : {}),
        ...(maxPrice ? { lte: parseFloat(maxPrice) } : {}),
      };
    }

    let orderBy: Record<string, string> = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "rating") orderBy = { rating: "desc" };
    else if (sort === "newest") orderBy = { createdAt: "desc" };

    const [tours, total] = await Promise.all([
      prisma.tour.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: { category: true, location: true },
      }),
      prisma.tour.count({ where }),
    ]);

    return successResponse({
      tours,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch {
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/tours — admin only
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const missing = validateRequired(body, ["title", "price"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const slug =
      body.slug || slugify(body.title) + "-" + Date.now().toString(36);

    const tour = await prisma.tour.create({
      data: {
        title: body.title,
        slug,
        description: body.description || null,
        price: parseFloat(body.price),
        durationText: body.durationText || null,
        durationHours: body.durationHours ? parseFloat(body.durationHours) : null,
        currency: body.currency || "TRY",
        capacity: body.capacity ? parseInt(body.capacity) : 20,
        mainImage: body.mainImage || null,
        sideImages: body.sideImages || [],
        images: body.images || [],
        gallery: body.gallery || [],
        badge: body.badge || null,
        highlights: body.highlights || [],
        itinerary: body.itinerary || null,
        includes: body.includes || [],
        excludes: body.excludes || [],
        pricingType: body.pricingType || "PER_PERSON",
        adultPrice: body.adultPrice ? parseFloat(body.adultPrice) : null,
        adultDiscount: body.adultDiscount ? parseFloat(body.adultDiscount) : null,
        childPrice: body.childPrice ? parseFloat(body.childPrice) : null,
        childDiscount: body.childDiscount ? parseFloat(body.childDiscount) : null,
        infantPrice: body.infantPrice ? parseFloat(body.infantPrice) : null,
        infantDiscount: body.infantDiscount ? parseFloat(body.infantDiscount) : null,
        basePriceDiscount: body.basePriceDiscount ? parseFloat(body.basePriceDiscount) : null,
        guideInfo: body.guideInfo || null,
        meetingInfo: body.meetingInfo || null,
        durationParams: body.durationParams || null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        categoryId: body.categoryId || null,
        locationId: body.locationId || null,
      },
      include: { category: true, location: true },
    });

    return successResponse(tour, 201);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "status" in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
