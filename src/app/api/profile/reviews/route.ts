export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

// GET /api/profile/reviews — get current user's own reviews
export async function GET() {
  try {
    const user = await requireAuth();

    const reviews = await prisma.review.findMany({
      where: { userId: user.id },
      include: {
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(reviews);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
