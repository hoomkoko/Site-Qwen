export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { listCatalogReleases } from '@/features/admin/catalog/lib/catalog-release-store';

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

    const entityType = req.nextUrl.searchParams.get('entityType') ?? undefined;
    const entityId = req.nextUrl.searchParams.get('entityId') ?? undefined;
    const status = req.nextUrl.searchParams.get('status') ?? undefined;
    const limit = Math.min(200, Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '50')));

    const releases = await listCatalogReleases({
      entityType,
      entityId,
      status,
      limit,
    });

    return successResponse({
      releases,
      latestRelease: releases[0] ?? null,
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
