export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { persistReviewPhotoFiles } from "@/lib/review-media";
import { log } from "@/lib/logger";
import { unlink } from "fs/promises";
import { join } from "path";

const MAX_PHOTOS = 5;

type Params = { params: Promise<{ id: string }> };

// GET /api/reviews/[id]/photos — public
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const review = await prisma.review.findUnique({
    where: { id },
    select: {
      id: true,
      photos: {
        orderBy: { uploadedAt: "asc" },
        select: { id: true, url: true, uploadedAt: true },
      },
    },
  });

  if (!review) return errorResponse("Review not found", 404);
  return successResponse({ reviewId: review.id, photos: review.photos });
}

// POST /api/reviews/[id]/photos — upload photos to a review
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id: reviewId } = await params;

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: { photos: { select: { id: true } } },
    });
    if (!review) return errorResponse("Review not found", 404);
    if (review.userId !== user.id) return errorResponse("Forbidden", 403);

    const existingCount = review.photos.length;
    if (existingCount >= MAX_PHOTOS) {
      return errorResponse(`Maximum ${MAX_PHOTOS} photos per review`, 400);
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    if (!files.length) return errorResponse("No files provided", 400);

    const remaining = MAX_PHOTOS - existingCount;
    const toUpload = files.slice(0, remaining);

    const urls = await persistReviewPhotoFiles(toUpload);

    const photos = await prisma.$transaction(
      urls.map((url) =>
        prisma.reviewPhoto.create({ data: { reviewId, url } })
      )
    );

    return successResponse({ photos }, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "REVIEW_PHOTO_UPLOAD_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/reviews/[id]/photos?photoId=xxx — remove a specific photo
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id: reviewId } = await params;
    const photoId = req.nextUrl.searchParams.get("photoId");
    if (!photoId) return errorResponse("photoId query param required", 400);

    const photo = await prisma.reviewPhoto.findFirst({
      where: { id: photoId, reviewId },
      include: { review: { select: { userId: true } } },
    });
    if (!photo) return errorResponse("Photo not found", 404);
    if (photo.review.userId !== user.id) return errorResponse("Forbidden", 403);

    // Delete from filesystem if it's a local upload
    if (photo.url.startsWith("/uploads/")) {
      try {
        await unlink(join(process.cwd(), "public", photo.url));
      } catch {
        // File may already be gone — not a fatal error
      }
    }

    await prisma.reviewPhoto.delete({ where: { id: photoId } });
    return successResponse({ deleted: true });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "REVIEW_PHOTO_DELETE_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

