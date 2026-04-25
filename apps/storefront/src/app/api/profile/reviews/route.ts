export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { serializeReview } from '@/lib/reviews';

// GET /api/profile/reviews — get current user's own reviews
export async function GET() {
  try {
    const user = await requireAuth();

    const reviews = await prisma.review.findMany({
      where: { userId: user.id },
      include: {
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
        ratings: true,
        photos: { orderBy: { uploadedAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(await Promise.all(reviews.map((review) => serializeReview(review))));
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
