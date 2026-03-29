export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, getCurrentUser, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination, safeJsonParse } from "@/lib/api-utils";
import { createReviewSchema, validateBody } from "@/lib/validations";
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
    if (!showAll) where.status = "approved";
    if (tourId) where.tourId = tourId;
    if (featured === "true") where.isFeatured = true;
    if (minRating) {
      const mr = parseInt(minRating);
      if (!isNaN(mr) && mr >= 1 && mr <= 5) where.overallRating = { gte: mr };
    }

    const cursor = req.nextUrl.searchParams.get("cursor");
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, image: true } },
          tour: { select: { id: true, title: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
        ...paginationArgs,
      }),
      prisma.review.count({ where }),
    ]);

    const hasMore = reviews.length === limit;
    const nextCursor = hasMore && reviews.length > 0 ? reviews[reviews.length - 1].id : null;

    return successResponse({
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), nextCursor, hasMore },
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

    const validation = validateBody(createReviewSchema, body);
    if (!validation.success) return validation.response;
    const { tourId, rating, comment, language } = validation.data;

    const tour = await prisma.tour.findUnique({ where: { id: tourId } });
    if (!tour) return errorResponse("Tour not found", 404);

    // Check unique constraint
    const existing = await prisma.review.findUnique({
      where: { tourId_userId: { tourId, userId: user.id } },
    });
    if (existing) return errorResponse("You have already reviewed this tour", 409);

    const review = await prisma.review.create({
      data: {
        tourId,
        userId: user.id,
        overallRating: rating,
        title: comment ? comment.substring(0, 50) : "Review",
        content: comment || "",
        language: language || null,
        status: "pending",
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
