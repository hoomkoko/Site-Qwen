export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  applyHomepageSnapshot,
  createHomepageVersion,
  getHomepageAdminState,
} from '@/features/admin/homepage/lib/homepage-admin-store';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const currentState = await getHomepageAdminState();

    const version = await prisma.$transaction(async (tx) => {
      await applyHomepageSnapshot(tx, currentState.draftSnapshot);

      return createHomepageVersion({
        tx,
        snapshot: currentState.draftSnapshot,
        status: 'published',
        before: currentState.liveSnapshot,
        createdById: admin.id,
        createdByEmail: admin.email,
      });
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'PUBLISH_HOMEPAGE',
      targetType: 'Homepage',
      targetId: version.id,
      metadata: {
        version,
      },
      ip: getClientIp(req),
    });

    return successResponse({
      message: 'Homepage changes published.',
      version,
      homepage: await getHomepageAdminState(),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
