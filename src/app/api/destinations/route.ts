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
import { buildDestinationAuditSnapshot } from '@/features/admin/shared/lib/admin-audit-snapshots';
import { createDestinationSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

// GET /api/destinations — public
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

    const [destinations, total] = await Promise.all([
      prisma.destination.findMany({ orderBy: { orderIndex: 'asc' }, skip, take: limit }),
      prisma.destination.count(),
    ]);

    return successResponse({
      destinations,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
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
    const { name, image, tourCount, langKey, orderIndex } = validation.data;

    const destination = await prisma.destination.create({
      data: {
        name,
        image: image || null,
        tourCount: tourCount || null,
        langKey: langKey || null,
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
