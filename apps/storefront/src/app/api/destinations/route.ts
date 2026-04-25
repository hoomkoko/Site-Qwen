export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  parsePagination,
  safeJsonParse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
} from '@/lib/api-utils';
import { buildDestinationAuditSnapshot } from '@/lib/control-plane/audit-snapshots';
import { getDestinationSlugSource, normalizeDestinationSlug } from '@/lib/destinations';
import { createDestinationSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { Prisma } from '@/generated/prisma';

function parseBooleanParam(value: string | null) {
  if (value === null) return undefined;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return undefined;
}

async function resolveUniqueDestinationSlug(slugSource: string) {
  const baseSlug = normalizeDestinationSlug(slugSource) ?? 'destination';
  let candidate = baseSlug;
  let suffix = 2;

  while (
    await prisma.destination.findFirst({
      where: { slug: candidate },
      select: { id: true },
    })
  ) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

// GET /api/destinations — public
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const scope = req.nextUrl.searchParams.get('scope');
    const active = parseBooleanParam(req.nextUrl.searchParams.get('active'));
    const top = parseBooleanParam(req.nextUrl.searchParams.get('top'));

    if (scope === 'admin') {
      await requireAdminCapability('taxonomy:manage');
    }

    const where: Prisma.DestinationWhereInput =
      scope === 'admin'
        ? {
            ...(active !== undefined ? { isActive: active } : {}),
            ...(top !== undefined ? { isTop: top } : {}),
          }
        : {
            isActive: active ?? true,
            ...(top !== undefined ? { isTop: top } : {}),
          };

    const [destinations, total] = await Promise.all([
      prisma.destination.findMany({
        where,
        orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
      }),
      prisma.destination.count({ where }),
    ]);

    return successResponse({
      destinations,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'DESTINATIONS_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/destinations — admin
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('taxonomy:manage');
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createDestinationSchema, body);
    if (!validation.success) return validation.response;
    const {
      name,
      slug,
      description,
      image,
      tourCount,
      langKey,
      isActive,
      isTop,
      metadata,
      orderIndex,
    } = validation.data;
    const resolvedSlug = await resolveUniqueDestinationSlug(
      getDestinationSlugSource({ slug, langKey, name })
    );

    const destination = await prisma.destination.create({
      data: {
        name,
        slug: resolvedSlug,
        description: description || null,
        image: image || null,
        tourCount: tourCount || null,
        langKey: langKey || null,
        isActive,
        isTop: isActive ? isTop : false,
        ...(metadata !== undefined
          ? { metadata: metadata === null ? Prisma.JsonNull : (metadata as Prisma.InputJsonValue) }
          : {}),
        orderIndex,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_DESTINATION',
      targetType: 'Destination',
      targetId: destination.id,
      metadata: {
        name: destination.name,
        after: buildDestinationAuditSnapshot(destination),
      },
      ip: getClientIp(req),
    });

    return successResponse(destination, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}
