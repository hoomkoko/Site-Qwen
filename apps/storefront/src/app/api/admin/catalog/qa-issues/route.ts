export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  serializeCatalogQaIssue,
  syncCatalogQaIssues,
  syncCatalogQaIssuesForTour,
} from '@/features/admin/catalog/lib/catalog-qa-issue-store';

function parseStatus(value: string | null) {
  return value === 'open' || value === 'acknowledged' || value === 'resolved' || value === 'ignored'
    ? value
    : null;
}

function parseSeverity(value: string | null) {
  return value === 'blocker' || value === 'warning' ? value : null;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

    const limit = Math.min(
      500,
      Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '200'))
    );
    const statusFilter = parseStatus(req.nextUrl.searchParams.get('status'));
    const severityFilter = parseSeverity(req.nextUrl.searchParams.get('severity'));
    const entityTypeFilter = req.nextUrl.searchParams.get('entityType');
    const entityIdFilter = req.nextUrl.searchParams.get('entityId')?.trim() || null;
    const includeChildren = req.nextUrl.searchParams.get('includeChildren') === '1';
    const syncRequested = req.nextUrl.searchParams.get('sync') !== '0';
    const where = {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(severityFilter ? { severity: severityFilter } : {}),
      ...(entityTypeFilter ? { entityType: entityTypeFilter } : {}),
      ...(entityIdFilter
        ? includeChildren
          ? {
              OR: [{ entityId: entityIdFilter }, { parentEntityId: entityIdFilter }],
            }
          : { entityId: entityIdFilter }
        : {}),
    };

    let syncSummary: { computed: number; syncedAt: string } | null = null;

    if (syncRequested) {
      syncSummary =
        entityIdFilter && includeChildren
          ? await syncCatalogQaIssuesForTour(entityIdFilter)
          : await syncCatalogQaIssues(150);
    }

    const issues = await prisma.catalogQaIssue.findMany({
      where,
      orderBy: [
        { status: 'asc' },
        { severity: 'asc' },
        { lastDetectedAt: 'desc' },
        { createdAt: 'desc' },
      ],
      take: limit,
    });

    const counts = await prisma.catalogQaIssue.groupBy({
      by: ['status', 'severity'],
      where,
      _count: { _all: true },
    });

    const countSummary = {
      total: 0,
      blockers: 0,
      warnings: 0,
      byStatus: {
        open: 0,
        acknowledged: 0,
        resolved: 0,
        ignored: 0,
      },
    };

    for (const row of counts) {
      const amount = row._count._all;
      countSummary.total += amount;
      if (row.severity === 'blocker') countSummary.blockers += amount;
      if (row.severity === 'warning') countSummary.warnings += amount;
      if (row.status === 'open') countSummary.byStatus.open += amount;
      if (row.status === 'acknowledged') countSummary.byStatus.acknowledged += amount;
      if (row.status === 'resolved') countSummary.byStatus.resolved += amount;
      if (row.status === 'ignored') countSummary.byStatus.ignored += amount;
    }

    return successResponse({
      issues: issues.map((issue) => serializeCatalogQaIssue(issue)),
      counts: countSummary,
      sync: syncSummary,
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
