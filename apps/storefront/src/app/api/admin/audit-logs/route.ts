export const dynamic = 'force-dynamic';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  errorResponse,
  successResponse,
  parsePagination,
  startRequestTrace,
  logApiTrace,
} from '@/lib/api-utils';
import { NextRequest } from 'next/server';

function resolveSourceTag(log: { action: string; targetType: string | null }) {
  if (log.targetType === 'Booking' || log.action.includes('BOOKING')) return 'operations';
  if (log.targetType === 'Review' || log.action.includes('REVIEW')) return 'reputation';
  if (log.targetType === 'Post' || log.action.includes('POST')) return 'editorial';
  if (
    log.targetType === 'Tour' ||
    log.targetType === 'TourCategory' ||
    log.targetType === 'TourLocation'
  ) {
    return 'catalog';
  }
  if (log.targetType === 'ContactMessage' || log.action.includes('CONTACT')) return 'crm';
  if (log.targetType === 'SiteSetting' || log.action.includes('SETTINGS')) return 'system';
  if (log.targetType === 'GalleryImage') return 'media';
  return 'admin';
}

export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/admin/audit-logs');
  const requestId = trace.requestId;

  try {
    const user = await requireAdminCapability('audit:read');

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const action = searchParams.get('action');
    const targetType = searchParams.get('targetType');
    const targetId = searchParams.get('targetId');
    const userId = searchParams.get('userId');
    const actor = searchParams.get('actor');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const sourceTag = searchParams.get('sourceTag');

    const where: Record<string, unknown> = {};
    if (action) where.action = action;
    if (targetType) where.targetType = targetType;
    if (targetId) where.targetId = targetId;
    if (userId) where.userId = userId;
    if (actor) where.userEmail = { contains: actor, mode: 'insensitive' };
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const shouldFilterInMemory = Boolean(sourceTag);

    if (shouldFilterInMemory) {
      const logs = await prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });

      const filteredLogs = logs
        .map((log) => ({
          ...log,
          sourceTag: resolveSourceTag(log),
          requestId,
        }))
        .filter((log) => !sourceTag || log.sourceTag === sourceTag);

      const pageData = filteredLogs.slice(skip, skip + limit);

      const response = successResponse({
        data: pageData,
        pagination: {
          page,
          limit,
          total: filteredLogs.length,
          totalPages: Math.ceil(filteredLogs.length / limit),
          nextCursor: null,
          hasMore: skip + limit < filteredLogs.length,
        },
      });

      logApiTrace(trace, { event: 'AUDIT_LOGS_FETCH', statusCode: 200, userId: user.id });
      return response;
    }

    const cursor = searchParams.get('cursor');
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...paginationArgs,
      }),
      prisma.auditLog.count({ where }),
    ]);

    const hasMore = logs.length === limit;
    const nextCursor = hasMore && logs.length > 0 ? logs[logs.length - 1].id : null;

    const response = successResponse({
      data: logs.map((log) => ({
        ...log,
        sourceTag: resolveSourceTag(log),
        requestId,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        nextCursor,
        hasMore,
      },
    });

    logApiTrace(trace, { event: 'AUDIT_LOGS_FETCH', statusCode: 200, userId: user.id });
    return response;
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    logApiTrace(trace, {
      event: 'AUDIT_LOGS_ERROR',
      statusCode: 500,
      level: 'error',
      details: String(err),
    });
    return errorResponse('Internal server error', 500);
  }
}
