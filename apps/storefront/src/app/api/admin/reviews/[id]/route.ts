export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import type { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { log } from '@/lib/logger';

const VALID_STATUSES = ['pending', 'approved', 'rejected', 'hidden'] as const;
type ReviewStatus = (typeof VALID_STATUSES)[number];

function safeReviewLog(
  level: 'info' | 'warn' | 'error',
  event: string,
  extra?: Parameters<typeof log>[2]
) {
  try {
    log(level, event, extra);
  } catch {
    // Logging must not be able to turn a completed review mutation into a 500.
  }
}

async function recalculateTourReviewAggregate(tourId: string, reviewId: string) {
  try {
    const aggregate = await prisma.review.aggregate({
      where: { tourId, status: 'approved' },
      _avg: { overallRating: true },
      _count: { _all: true },
    });

    await prisma.tour.update({
      where: { id: tourId },
      data: {
        rating: aggregate._avg.overallRating ?? 0,
        reviewCount: aggregate._count._all,
      },
    });
  } catch (error) {
    safeReviewLog('error', 'ADMIN_REVIEW_AGGREGATE_SYNC_FAILED', {
      details: { reviewId, tourId, error: String(error) },
    });
  }
}

async function recordReviewMutationAudit(params: {
  req: NextRequest;
  admin: Awaited<ReturnType<typeof requireAdminCapability>>;
  reviewId: string;
  before: { status: string; isFeatured: boolean };
  updates: Prisma.ReviewUpdateInput;
}) {
  const ip = getClientIp(params.req);

  try {
    await logAudit({
      userId: params.admin.id,
      userEmail: params.admin.email ?? '',
      action: 'UPDATE_REVIEW',
      targetType: 'Review',
      targetId: params.reviewId,
      metadata: {
        before: params.before,
        after: params.updates,
      },
      ip,
    });
  } catch (error) {
    safeReviewLog('error', 'ADMIN_REVIEW_AUDIT_LOG_FAILED', {
      userId: params.admin.id,
      ip,
      details: { reviewId: params.reviewId, error: String(error) },
    });
  }

  safeReviewLog('info', 'ADMIN_ACTION', {
    userId: params.admin.id,
    ip,
    details: { action: 'UPDATE_REVIEW', targetId: params.reviewId, updates: params.updates },
  });
}

export async function PATCH(req: NextRequest, context: { params: Promise<unknown> }) {
  try {
    const admin = await requireAdminCapability('reviews:moderate');
    const { id } = (await context.params) as { id: string };
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid JSON body.', 400);
    }

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return errorResponse('Review not found', 404);

    const updates: Prisma.ReviewUpdateInput = {};
    let nextStatus: ReviewStatus | null = null;

    if (typeof body.status === 'string') {
      if (!(VALID_STATUSES as readonly string[]).includes(body.status)) {
        return errorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`, 400);
      }
      nextStatus = body.status as ReviewStatus;
      updates.status = nextStatus;
    }

    if (typeof body.isFeatured === 'boolean') {
      updates.isFeatured = body.isFeatured;
    }

    if (typeof body.adminReply === 'string') {
      const adminReply = body.adminReply.trim();
      updates.adminReply = adminReply || null;
      updates.adminReplyDate = adminReply ? new Date() : null;
      updates.adminName = adminReply ? (admin.name ?? admin.email ?? 'Admin') : null;
    }

    if (Object.keys(updates).length === 0) {
      return errorResponse('No valid fields provided.', 400);
    }

    const updated = await prisma.review.update({
      where: { id },
      data: updates,
      select: { id: true, status: true, isFeatured: true, adminReply: true, adminReplyDate: true },
    });

    if (nextStatus && nextStatus !== review.status) {
      await recalculateTourReviewAggregate(review.tourId, id);
    }

    await recordReviewMutationAudit({
      req,
      admin,
      reviewId: id,
      before: { status: review.status, isFeatured: review.isFeatured },
      updates,
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'ADMIN_REVIEW_UPDATE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
