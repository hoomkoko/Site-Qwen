export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { listCatalogEntityVersions } from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id } = await params;
    const limit = Math.min(25, Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '12')));

    const versions = await listCatalogEntityVersions({
      entityType: 'Tour',
      entityId: id,
      includeChildren: req.nextUrl.searchParams.get('includeChildren') !== 'false',
      limit,
    });

    return successResponse({
      versions,
      latestVersion: versions[0] ?? null,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
