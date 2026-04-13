export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  logAudit,
  safeJsonParse,
  successResponse,
} from '@/lib/api-utils';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { prisma } from '@/lib/prisma';
import { serializeCatalogQaIssue } from '@/features/admin/catalog/lib/catalog-qa-issue-store';

type Params = { params: Promise<{ issueId: string }> };

function parseStatus(value: unknown) {
  return value === 'open' || value === 'acknowledged' || value === 'resolved' || value === 'ignored'
    ? value
    : null;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('tours:write');
    const { issueId } = await params;
    const body = await safeJsonParse(req);

    if (!body || typeof body !== 'object') {
      logAdminOperationFailure({
        operation: 'catalog.qa.update',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-json-body' },
      });
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const status = parseStatus(payload.status);
    if (!status) {
      logAdminOperationFailure({
        operation: 'catalog.qa.update',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-status' },
      });
      return errorResponse('A valid QA issue status is required.', 400);
    }

    const resolutionNote =
      typeof payload.resolutionNote === 'string' && payload.resolutionNote.trim().length > 0
        ? payload.resolutionNote.trim()
        : null;

    const existing = await prisma.catalogQaIssue.findUnique({
      where: { id: issueId },
    });
    if (!existing) {
      logAdminOperationFailure({
        operation: 'catalog.qa.update',
        durationMs: Date.now() - startedAt,
        statusCode: 404,
        userId: admin.id,
        details: { issueId, reason: 'issue-not-found' },
      });
      return errorResponse('QA issue not found.', 404);
    }

    const now = new Date();

    const updated = await prisma.catalogQaIssue.update({
      where: { id: issueId },
      data: {
        status,
        resolutionNote,
        resolvedAt: status === 'resolved' ? now : status === 'open' ? null : undefined,
        resolvedById: status === 'resolved' ? admin.id : status === 'open' ? null : undefined,
        resolvedByEmail:
          status === 'resolved' ? (admin.email ?? null) : status === 'open' ? null : undefined,
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_CATALOG_QA_ISSUE',
      targetType: 'CatalogQaIssue',
      targetId: issueId,
      metadata: {
        before: {
          status: existing.status,
          resolutionNote: existing.resolutionNote,
          resolvedAt: existing.resolvedAt,
        },
        after: {
          status: updated.status,
          resolutionNote: updated.resolutionNote,
          resolvedAt: updated.resolvedAt,
        },
      },
      ip: getClientIp(req),
    });

    logAdminOperationSuccess({
      operation: 'catalog.qa.update',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        issueId,
        previousStatus: existing.status,
        status: updated.status,
      },
    });

    return successResponse({
      issue: serializeCatalogQaIssue(updated),
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'catalog.qa.update',
        durationMs: Date.now() - startedAt,
        statusCode: error.status,
        details: { reason: error.message },
      });
      return errorResponse(error.message, error.status);
    }

    logAdminOperationFailure({
      operation: 'catalog.qa.update',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: error instanceof Error ? error.message : String(error) },
    });

    return errorResponse('Internal server error', 500);
  }
}
