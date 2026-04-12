export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { serializeCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

    const entityType = req.nextUrl.searchParams.get('entityType');
    const entityId = req.nextUrl.searchParams.get('entityId');
    const status = req.nextUrl.searchParams.get('status');
    const parentEntityType = req.nextUrl.searchParams.get('parentEntityType');
    const parentEntityId = req.nextUrl.searchParams.get('parentEntityId');
    const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '20')));

    const versions = await prisma.catalogEntityVersion.findMany({
      where: {
        ...(entityType ? { entityType } : {}),
        ...(entityId ? { entityId } : {}),
        ...(status ? { status } : {}),
        ...(parentEntityType ? { parentEntityType } : {}),
        ...(parentEntityId ? { parentEntityId } : {}),
      },
      orderBy:
        status === 'scheduled'
          ? [{ scheduledFor: 'asc' }, { createdAt: 'desc' }]
          : [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
      take: limit,
    });

    return successResponse({
      versions: versions.map((version) => serializeCatalogEntityVersion(version)),
      latestVersion: versions[0] ? serializeCatalogEntityVersion(versions[0]) : null,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
