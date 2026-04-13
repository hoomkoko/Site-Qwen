export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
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
import {
  recordCatalogReleaseApproval,
  updateCatalogReleaseStatus,
} from '@/features/admin/catalog/lib/catalog-release-store';

type Params = { params: Promise<{ releaseId: string }> };

function parseDecision(value: unknown) {
  if (
    value === 'submitted' ||
    value === 'approved' ||
    value === 'scheduled' ||
    value === 'published' ||
    value === 'rejected' ||
    value === 'cancelled' ||
    value === 'failed'
  ) {
    return value;
  }

  return null;
}

function decisionToReleaseStatus(decision: ReturnType<typeof parseDecision>) {
  switch (decision) {
    case 'submitted':
      return 'in_review';
    case 'approved':
      return 'approved';
    case 'scheduled':
      return 'scheduled';
    case 'published':
      return 'published';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return 'cancelled';
    case 'rejected':
      return 'cancelled';
    default:
      return null;
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('tours:write');
    const { releaseId } = await params;

    const body = await safeJsonParse(req);
    if (!body || typeof body !== 'object') {
      logAdminOperationFailure({
        operation: 'catalog.release.approval',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-json-body' },
      });
      return errorResponse('Invalid JSON body', 400);
    }

    const payload = body as Record<string, unknown>;
    const decision = parseDecision(payload.decision);
    if (!decision) {
      logAdminOperationFailure({
        operation: 'catalog.release.approval',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-decision' },
      });
      return errorResponse('A valid release decision is required.', 400);
    }

    const note =
      typeof payload.note === 'string' && payload.note.trim().length > 0
        ? payload.note.trim()
        : null;
    const scheduledFor =
      typeof payload.scheduledFor === 'string' && payload.scheduledFor.trim().length > 0
        ? new Date(payload.scheduledFor)
        : null;

    if (decision === 'scheduled' && (!scheduledFor || Number.isNaN(scheduledFor.getTime()))) {
      logAdminOperationFailure({
        operation: 'catalog.release.approval',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { decision, reason: 'invalid-scheduled-date' },
      });
      return errorResponse('A valid schedule date is required for scheduled decisions.', 400);
    }

    const release = await prisma.catalogRelease.findUnique({ where: { id: releaseId } });
    if (!release) {
      logAdminOperationFailure({
        operation: 'catalog.release.approval',
        durationMs: Date.now() - startedAt,
        statusCode: 404,
        userId: admin.id,
        details: { releaseId, reason: 'release-not-found' },
      });
      return errorResponse('Catalog release not found.', 404);
    }

    const nextStatus = decisionToReleaseStatus(decision);

    const result = await prisma.$transaction(async (tx) => {
      const approval = await recordCatalogReleaseApproval({
        tx,
        releaseId,
        decision,
        note,
        actor: { id: admin.id, email: admin.email },
        metadata: {
          scheduledFor: scheduledFor?.toISOString() ?? null,
          source: 'release-approval-api',
        },
      });

      const updatedRelease = nextStatus
        ? await updateCatalogReleaseStatus({
            tx,
            releaseId,
            status: nextStatus,
            changeNote: note ?? undefined,
            scheduledFor: decision === 'scheduled' ? scheduledFor : undefined,
            actor: { id: admin.id, email: admin.email },
          })
        : release;

      return { approval, release: updatedRelease };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_CATALOG_RELEASE_APPROVAL',
      targetType: 'CatalogRelease',
      targetId: releaseId,
      metadata: {
        decision,
        note,
        scheduledFor: scheduledFor?.toISOString() ?? null,
      },
      ip: getClientIp(req),
    });

    logAdminOperationSuccess({
      operation: 'catalog.release.approval',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        releaseId,
        decision,
        nextStatus,
      },
    });

    return successResponse(result);
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'catalog.release.approval',
        durationMs: Date.now() - startedAt,
        statusCode: error.status,
        details: { reason: error.message },
      });
      return errorResponse(error.message, error.status);
    }

    logAdminOperationFailure({
      operation: 'catalog.release.approval',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: error instanceof Error ? error.message : String(error) },
    });

    return errorResponse('Internal server error', 500);
  }
}
