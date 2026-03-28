export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  errorResponse,
  successResponse,
  validateRequired,
  validateMaxLength,
  parsePagination,
  safeJsonParse,
  safeParseDate,
  isValidStatus,
  generateSlug,
  handlePrismaUniqueError,
} from "@/lib/api-utils";
import { log } from "@/lib/logger";

const TOUR_STATUSES = ["active", "inactive", "draft"];

const publicTourSelect = {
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
} as const;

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

    const where: Record<string, unknown> = { status: "active" };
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
        select: publicTourSelect,
      }),
      prisma.tour.count({ where }),
    ]);

    return successResponse({
      tours,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log("error", "TOURS_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/tours — admin only
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["title", "price"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const tooLong = validateMaxLength(body, { title: 300, description: 10000, subtitle: 500 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    if (body.status && !isValidStatus(body.status, TOUR_STATUSES)) {
      return errorResponse(`Invalid status. Allowed: ${TOUR_STATUSES.join(", ")}`, 400);
    }

    const slug = body.slug as string || generateSlug(body.title as string);

    const startDate = body.startDate ? safeParseDate(body.startDate) : null;
    const endDate = body.endDate ? safeParseDate(body.endDate) : null;
    if (body.startDate && !startDate) return errorResponse("Invalid startDate format", 400);
    if (body.endDate && !endDate) return errorResponse("Invalid endDate format", 400);

    const tour = await prisma.tour.create({
      data: {
        title: body.title as string,
        slug,
        status: (body.status as string) || 'active',
        subtitle: (body.subtitle as string) || null,
        videoUrl: (body.videoUrl as string) || null,
        verticalVideo: (body.verticalVideo as string) || null,
        description: (body.description as string) || null,
        price: parseFloat(body.price as string),
        durationText: (body.durationText as string) || null,
        durationHours: body.durationHours ? parseFloat(body.durationHours as string) : null,
        currency: (body.currency as string) || "TRY",
        capacity: body.capacity ? parseInt(body.capacity as string) : 20,
        mainImage: (body.mainImage as string) || null,
        sideImages: (body.sideImages as string[]) || [],
        images: (body.images as string[]) || [],
        gallery: (body.gallery as string[]) || [],
        badge: (body.badge as string) || null,
        highlights: (body.highlights as string[]) || [],
        itinerary: body.itinerary || Prisma.DbNull,
        includes: (body.includes as string[]) || [],
        excludes: (body.excludes as string[]) || [],
        pricingType: (body.pricingType as string) || "PER_PERSON",
        customTag: body.customTag !== undefined ? (body.customTag as string) : null,
        adultPrice: body.adultPrice ? parseFloat(body.adultPrice as string) : null,
        adultDiscount: body.adultDiscount ? parseFloat(body.adultDiscount as string) : null,
        childPrice: body.childPrice ? parseFloat(body.childPrice as string) : null,
        childDiscount: body.childDiscount ? parseFloat(body.childDiscount as string) : null,
        infantPrice: body.infantPrice ? parseFloat(body.infantPrice as string) : null,
        infantDiscount: body.infantDiscount ? parseFloat(body.infantDiscount as string) : null,
        basePriceDiscount: body.basePriceDiscount ? parseFloat(body.basePriceDiscount as string) : null,
        isGroupPackage: body.isGroupPackage === true,
        packageTourIds: Array.isArray(body.packageTourIds) ? body.packageTourIds : [],
        comboDiscount: body.comboDiscount ? parseFloat(body.comboDiscount as string) : null,
        otaPrice: body.otaPrice !== undefined && body.otaPrice !== null && body.otaPrice !== "" ? parseFloat(body.otaPrice as string) : null,
        importantInfo: Array.isArray(body.importantInfo) ? (body.importantInfo as string[]) : [],
        bookingQuestions: body.bookingQuestions || Prisma.DbNull,
        addons: body.addons || Prisma.DbNull,
        guideInfo: body.guideInfo || Prisma.DbNull,
        meetingInfo: body.meetingInfo || Prisma.DbNull,
        tourContent: body.tourContent || Prisma.DbNull,
        durationParams: body.durationParams || Prisma.DbNull,
        startDate,
        endDate,
        categoryId: (body.categoryId as string) || null,
        locationId: (body.locationId as string) || null,
      },
      include: { category: true, location: true },
    });

    return successResponse(tour, 201);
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
