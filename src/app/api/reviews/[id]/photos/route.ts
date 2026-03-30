import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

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
