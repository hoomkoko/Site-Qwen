export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, getCurrentUser, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, parsePagination, safeJsonParse, validateMaxLength } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/reviews — public, filterable by tourId
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const tourId = req.nextUrl.searchParams.get("tourId");
    const featured = req.nextUrl.searchParams.get("featured");
    const minRating = req.nextUrl.searchParams.get("minRating");

    // Check if admin is requesting all (including unapproved)
    let showAll = false;
    try {
      const user = await getCurrentUser();
      if (user?.role === "ADMIN") showAll = true;
    } catch { /* not logged in, fine */ }

    const where: Record<string, unknown> = {};
    if (!showAll) where.isApproved = true;
    if (tourId) where.tourId = tourId;
    if (featured === "true") where.isFeatured = true;
    if (minRating) {
      const mr = parseInt(minRating);
      if (!isNaN(mr) && mr >= 1 && mr <= 5) where.rating = { gte: mr };
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, image: true } },
          tour: { select: { id: true, title: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    return successResponse({
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log("error", "REVIEWS_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/reviews — authenticated user creates review
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["tourId", "rating"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const tooLong = validateMaxLength(body, { comment: 5000 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    const rating = parseInt(body.rating as string);
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return errorResponse("Rating must be between 1 and 5", 400);
    }

    const tour = await prisma.tour.findUnique({ where: { id: body.tourId as string } });
    if (!tour) return errorResponse("Tour not found", 404);

    // Check unique constraint
    const existing = await prisma.review.findUnique({
      where: { tourId_userId: { tourId: body.tourId as string, userId: user.id } },
    });
    if (existing) return errorResponse("You have already reviewed this tour", 409);

    const review = await prisma.review.create({
      data: {
        tourId: body.tourId as string,
        userId: user.id,
        rating,
        comment: (body.comment as string) || null,
        language: (body.language as string) || null,
        isApproved: false,
      },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    });

    return successResponse(review, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
