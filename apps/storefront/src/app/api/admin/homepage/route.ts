export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import {
  getHomepageAdminState,
  normalizeHomepageSnapshot,
  saveHomepageDraft,
  summarizeHomepageChange,
} from '@/features/admin/homepage/lib/homepage-admin-store';

function extractSnapshotPatch(body: unknown) {
  const source = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};

  return {
    hero: source.hero,
    featuredTourIds: source.featuredTourIds,
    featuredReviewIds: source.featuredReviewIds,
    destinationOrderIds: source.destinationOrderIds,
    visibleDestinationIds: source.visibleDestinationIds,
  };
}

export async function GET() {
  try {
    await requireAdminCapability('homepage:manage');
    return successResponse(await getHomepageAdminState());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('homepage:manage');
    const currentState = await getHomepageAdminState();
    const patch = extractSnapshotPatch(await req.json());

    const nextDraft = normalizeHomepageSnapshot(
      {
        ...currentState.draftSnapshot,
        ...patch,
        hero: {
          ...currentState.draftSnapshot.hero,
          ...(patch.hero && typeof patch.hero === 'object' ? patch.hero : {}),
        },
      },
      currentState.draftSnapshot
    );

    await prisma.$transaction(async (tx) => {
      await saveHomepageDraft(tx, nextDraft);
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'SAVE_HOMEPAGE_DRAFT',
      targetType: 'Homepage',
      targetId: 'draft',
      metadata: {
        before: currentState.draftSnapshot,
        after: nextDraft,
        summary: summarizeHomepageChange(currentState.draftSnapshot, nextDraft),
      },
      ip: getClientIp(req),
    });

    return successResponse(await getHomepageAdminState());
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
