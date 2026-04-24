export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import type { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, parsePagination, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { serializeReview } from '@/lib/reviews';

type ReviewModerationRow = Prisma.ReviewGetPayload<{
  include: {
    user: { select: { id: true; name: true; image: true } };
    tour: { select: { id: true; title: true; slug: true; mainImage: true } };
    ratings: true;
    photos: true;
  };
}>;

async function findReviewModerationRows(input: {
  where: Record<string, unknown>;
  skip: number;
  take: number;
}) {
  try {
    return await prisma.review.findMany({
      where: input.where,
      include: {
        user: { select: { id: true, name: true, image: true } },
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
        ratings: true,
        photos: { orderBy: { uploadedAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      skip: input.skip,
      take: input.take,
    });
  } catch (error) {
    log('error', 'ADMIN_REVIEWS_RELATION_QUERY_FAILED', {
      details: { error: String(error) },
    });

    const fallbackRows = await prisma.review.findMany({
      where: input.where,
      include: {
        user: { select: { id: true, name: true, image: true } },
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: input.skip,
      take: input.take,
    });

    return fallbackRows.map((review) => ({
      ...review,
      ratings: [],
      photos: [],
    })) as ReviewModerationRow[];
  }
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('reviews:moderate');

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const status = req.nextUrl.searchParams.get('status');
    const tourId = req.nextUrl.searchParams.get('tourId');
    const onlyVerified = req.nextUrl.searchParams.get('verified') === 'true';
    const onlyLowScore = req.nextUrl.searchParams.get('lowScore') === 'true';
    const query = req.nextUrl.searchParams.get('q')?.trim();

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (tourId && tourId !== 'all') {
      where.tourId = tourId;
    }

    if (onlyVerified) {
      where.verified = true;
    }

    if (onlyLowScore) {
      where.overallRating = { lt: 4 };
    }

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { content: { contains: query, mode: 'insensitive' } },
        { user: { name: { contains: query, mode: 'insensitive' } } },
        { tour: { title: { contains: query, mode: 'insensitive' } } },
      ];
    }

    const [reviews, total, counts] = await Promise.all([
      findReviewModerationRows({ where, skip, take: limit }),
      prisma.review.count({ where }),
      prisma.$transaction([
        prisma.review.count(),
        prisma.review.count({ where: { status: 'pending' } }),
        prisma.review.count({ where: { status: 'approved' } }),
        prisma.review.count({ where: { status: 'rejected' } }),
        prisma.review.count({ where: { status: 'hidden' } }),
        prisma.review.count({ where: { verified: true } }),
        prisma.review.count({ where: { overallRating: { lt: 4 } } }),
      ]),
    ]);

    return successResponse({
      reviews: await Promise.all(
        reviews.map(async (review) => {
          const serialized = await serializeReview(review);
          return {
            ...serialized,
            moderationState: review.status,
            photoCount: review.photos.length,
            sourceLabel: review.verified ? 'Verified booking' : 'Internal review',
          };
        })
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        total: counts[0],
        pending: counts[1],
        approved: counts[2],
        rejected: counts[3],
        hidden: counts[4],
        verified: counts[5],
        lowScore: counts[6],
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    log('error', 'ADMIN_REVIEWS_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
