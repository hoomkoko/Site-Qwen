export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  slugify,
  safeJsonParse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
} from '@/lib/api-utils';
import { buildLocationAuditSnapshot } from '@/features/admin/shared/lib/admin-audit-snapshots';
import { createLocationSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

// GET /api/locations — public list
export async function GET() {
  try {
    const locations = await prisma.tourLocation.findMany({
      include: { _count: { select: { tours: true } } },
      orderBy: { name: 'asc' },
    });
    return successResponse(locations);
  } catch (err: unknown) {
    log('error', 'LOCATIONS_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/locations — admin
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createLocationSchema, body);
    if (!validation.success) return validation.response;
    const { name, slug: bodySlug, image, country, latitude, longitude, timezone } = validation.data;

    const slug = bodySlug ? slugify(bodySlug) : slugify(name);

    const location = await prisma.tourLocation.create({
      data: {
        name,
        slug,
        image: image || null,
        country: country || null,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        timezone: timezone || null,
      },
    });

    revalidateTag('tour-facets', 'max');

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_LOCATION',
      targetType: 'TourLocation',
      targetId: location.id,
      metadata: {
        slug: location.slug,
        name: location.name,
        after: buildLocationAuditSnapshot(location),
      },
      ip: getClientIp(req),
    });

    return successResponse(location, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}
