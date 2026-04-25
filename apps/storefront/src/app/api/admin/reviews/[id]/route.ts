export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import type { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { log } from '@/lib/logger';

const VALID_STATUSES = ['pending', 'approved', 'rejected', 'hidden'] as const;
type ReviewStatus = (typeof VALID_STATUSES)[number];

async function recalculateTourReviewAggregate(tourId: string) {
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
      await recalculateTourReviewAggregate(review.tourId);
    }

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_REVIEW',
      targetType: 'Review',
      targetId: id,
      metadata: {
        before: { status: review.status, isFeatured: review.isFeatured },
        after: updates,
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'UPDATE_REVIEW', targetId: id, updates },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'ADMIN_REVIEW_UPDATE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
