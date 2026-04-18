export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, getCurrentUser, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  parsePagination,
  safeJsonParse,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { createReviewSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { averageCategoryRatings, serializeReview } from '@/lib/reviews';
import { hasAdminAccess } from '@/features/admin/shared/utils/permissions';

// GET /api/reviews — public, filterable by tourId
export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/reviews');
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const tourId = req.nextUrl.searchParams.get('tourId');
    const featured = req.nextUrl.searchParams.get('featured');
    const minRating = req.nextUrl.searchParams.get('minRating');

    // Check if admin is requesting all (including unapproved)
    let showAll = false;
    try {
      const user = await getCurrentUser();
      if (hasAdminAccess(user?.role)) showAll = true;
    } catch {
      /* not logged in, fine */
    }

    const where: Record<string, unknown> = {};
    if (!showAll) where.status = 'approved';
    if (tourId) where.tourId = tourId;
    if (featured === 'true') where.isFeatured = true;
    if (minRating) {
      const mr = parseInt(minRating);
      if (!isNaN(mr) && mr >= 1 && mr <= 5) where.overallRating = { gte: mr };
    }

    const cursor = req.nextUrl.searchParams.get('cursor');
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
          ratings: true,
          photos: { orderBy: { uploadedAt: 'asc' } },
        },
        orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
        ...paginationArgs,
      }),
      prisma.review.count({ where }),
    ]);

    const hasMore = reviews.length === limit;
    const nextCursor = hasMore && reviews.length > 0 ? reviews[reviews.length - 1].id : null;

    const response = successResponse({
      reviews: await Promise.all(reviews.map((review) => serializeReview(review))),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), nextCursor, hasMore },
    });
    logApiTrace(trace, {
      event: 'API_REVIEWS_LIST',
      statusCode: 200,
      details: { tourId, featured, minRating, total, returned: reviews.length },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    log('error', 'REVIEWS_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, {
      event: 'API_REVIEWS_LIST',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/reviews — authenticated user creates review
export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/reviews');
  try {
    const user = await requireAuth();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createReviewSchema, body);
    if (!validation.success) return validation.response;
    const { tourId, bookingId, title, content, ratings, language } = validation.data;

    const tour = await prisma.tour.findUnique({ where: { id: tourId } });
    if (!tour) {
      logApiTrace(trace, {
        event: 'API_REVIEW_CREATE',
        statusCode: 404,
        level: 'warn',
        details: { tourId },
      });
      return errorResponse('Tour not found', 404);
    }

    // Check if user already has a review for this tour
    const existing = await prisma.review.findUnique({
      where: { tourId_userId: { tourId, userId: user.id } },
    });

    // Verify the booking if provided (verified purchase badge)
    let verified = false;
    if (bookingId) {
      const paidBooking = await prisma.booking.findFirst({
        where: {
          id: bookingId,
          userId: user.id,
          tourId,
        },
      });
      if (!paidBooking) {
        logApiTrace(trace, {
          event: 'API_REVIEW_CREATE',
          statusCode: 403,
          level: 'warn',
          userId: user.id,
          details: { tourId, bookingId },
        });
        return errorResponse('Bu tur için geçerli bir rezervasyonunuz bulunamadı', 403);
      }
      if (paidBooking.status === 'CANCELLED') {
        return errorResponse('İptal edilen rezervasyonlar için yorum yapılamaz', 403);
      }
      verified = paidBooking.status === 'PAID';
    }

    const normalizedRatings = Object.entries(ratings).map(([category, score]) => ({
      category,
      score: score as number,
    }));

    let review;
    if (existing) {
      // Update the existing review and auto-approve
      await prisma.reviewRating.deleteMany({ where: { reviewId: existing.id } });
      review = await prisma.review.update({
        where: { id: existing.id },
        data: {
          overallRating: averageCategoryRatings(normalizedRatings),
          title: title.trim(),
          content: content.trim(),
          language: language || null,
          verified,
          status: 'approved',
          ratings: {
            create: normalizedRatings,
          },
        },
        include: {
          user: { select: { id: true, name: true, image: true } },
          tour: { select: { id: true, title: true, slug: true } },
          ratings: true,
          photos: { orderBy: { uploadedAt: 'asc' } },
        },
      });
    } else {
      review = await prisma.review.create({
        data: {
          tourId,
          userId: user.id,
          overallRating: averageCategoryRatings(normalizedRatings),
          title: title.trim(),
          content: content.trim(),
          language: language || null,
          verified,
          status: 'approved',
          ratings: {
            create: normalizedRatings,
          },
        },
        include: {
          user: { select: { id: true, name: true, image: true } },
          tour: { select: { id: true, title: true, slug: true } },
          ratings: true,
          photos: { orderBy: { uploadedAt: 'asc' } },
        },
      });
    }

    // Recalculate tour rating and review count
    const agg = await prisma.review.aggregate({
      where: { tourId, status: 'approved' },
      _avg: { overallRating: true },
      _count: { _all: true },
    });
    await prisma.tour.update({
      where: { id: tourId },
      data: { rating: agg._avg.overallRating ?? 0, reviewCount: agg._count._all },
    });

    const response = successResponse(await serializeReview(review), existing ? 200 : 201);
    logApiTrace(trace, {
      event: 'API_REVIEW_CREATE',
      statusCode: existing ? 200 : 201,
      userId: user.id,
      details: { tourId, verified: review.verified, updated: !!existing },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    logApiTrace(trace, {
      event: 'API_REVIEW_CREATE',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}
