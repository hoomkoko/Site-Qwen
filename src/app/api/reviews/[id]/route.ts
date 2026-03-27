export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, validateMaxLength, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

// GET /api/reviews/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, image: true } },
        tour: { select: { id: true, title: true, slug: true } },
      },
    });
    if (!review) return errorResponse("Review not found", 404);
    return successResponse(review);
  } catch (err: unknown) {
    log("error", "REVIEW_DETAIL_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/reviews/[id] — admin: approve/feature/reply; owner: edit comment
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const tooLong = validateMaxLength(body, { comment: 5000, adminReply: 5000 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return errorResponse("Review not found", 404);

    const isAdmin = user.role === "ADMIN";
    const isOwner = review.userId === user.id;
    if (!isAdmin && !isOwner) return errorResponse("Access denied", 403);

    const data: Record<string, unknown> = {};

    if (isAdmin) {
      if (body.isApproved !== undefined) data.isApproved = Boolean(body.isApproved);
      if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
      if (body.adminReply !== undefined) {
        data.adminReply = body.adminReply;
        data.adminReplyDate = new Date();
        data.adminName = user.name || "Admin";
      }
    }

    if (isOwner) {
      if (body.rating !== undefined) {
        const rating = parseInt(body.rating as string);
        if (isNaN(rating) || rating < 1 || rating > 5) {
          return errorResponse("Rating must be between 1 and 5", 400);
        }
        data.rating = rating;
      }
      if (body.comment !== undefined) data.comment = body.comment;
    }

    const updated = await prisma.review.update({
      where: { id },
      data,
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    });

    // Recalculate tour rating
    const agg = await prisma.review.aggregate({
      where: { tourId: review.tourId, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.tour.update({
      where: { id: review.tourId },
      data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/reviews/[id] — admin or owner
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return errorResponse("Review not found", 404);
    if (review.userId !== user.id && user.role !== "ADMIN") {
      return errorResponse("Access denied", 403);
    }

    await prisma.review.delete({ where: { id } });

    await logAudit({
      userId: user.id,
      userEmail: user.email ?? "",
      action: "DELETE_REVIEW",
      targetType: "Review",
      targetId: id,
      metadata: { tourId: review.tourId, rating: review.rating },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: user.id, ip: getClientIp(req), details: { action: "DELETE_REVIEW", targetId: id } });

    // Recalculate tour rating
    const agg = await prisma.review.aggregate({
      where: { tourId: review.tourId, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.tour.update({
      where: { id: review.tourId },
      data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count },
    });

    return successResponse({ message: "Review deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
