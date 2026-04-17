export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { log } from '@/lib/logger';

const VALID_STATUSES = ['pending', 'approved', 'rejected', 'hidden'] as const;
type ReviewStatus = (typeof VALID_STATUSES)[number];

export async function PATCH(req: NextRequest, context: { params: Promise<unknown> }) {
  try {
    const admin = await requireAdminCapability('reviews:moderate');
    const { id } = (await context.params) as { id: string };
    const body = await req.json();

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return errorResponse('Review not found', 404);

    const updates: Record<string, unknown> = {};

    if (typeof body.status === 'string') {
      if (!(VALID_STATUSES as readonly string[]).includes(body.status)) {
        return errorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`, 400);
      }
      updates.status = body.status as ReviewStatus;
    }

    if (typeof body.isFeatured === 'boolean') {
      updates.isFeatured = body.isFeatured;
    }

    if (typeof body.adminReply === 'string') {
      updates.adminReply = body.adminReply.trim() || null;
      updates.adminReplyDate = body.adminReply.trim() ? new Date() : null;
      updates.adminName = admin.name ?? admin.email ?? 'Admin';
    }

    if (Object.keys(updates).length === 0) {
      return errorResponse('No valid fields provided.', 400);
    }

    const updated = await prisma.review.update({
      where: { id },
      data: updates,
      select: { id: true, status: true, isFeatured: true, adminReply: true, adminReplyDate: true },
    });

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
    return errorResponse('Internal server error', 500);
  }
}
