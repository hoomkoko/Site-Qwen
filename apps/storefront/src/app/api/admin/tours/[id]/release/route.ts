export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { revalidateTourPublicSurfaces } from '@/lib/catalog-cache';
import {
  logAdminOperationFailure,
  logAdminOperationSuccess,
} from '@/lib/admin-operation-telemetry';
import { applyTourPublishFromSnapshot } from '@/features/admin/catalog/lib/catalog-release-engine';
import {
  serializeCatalogQaIssue,
  syncCatalogQaIssuesForTour,
} from '@/features/admin/catalog/lib/catalog-qa-issue-store';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';
import {
  createCatalogRelease,
  recordCatalogReleaseApproval,
  updateCatalogReleaseStatus,
  upsertCatalogReleaseBySourceVersion,
} from '@/features/admin/catalog/lib/catalog-release-store';

type Params = { params: Promise<{ id: string }> };

type ReleaseAction = 'submit' | 'approve' | 'schedule' | 'publish';

const actionStatusMap: Record<
  ReleaseAction,
  {
    versionStatus: 'in_review' | 'approved' | 'scheduled' | 'published';
    releaseDecision: 'submitted' | 'approved' | 'scheduled' | 'published';
    auditAction: string;
    message: string;
  }
> = {
  submit: {
    versionStatus: 'in_review',
    releaseDecision: 'submitted',
    auditAction: 'SUBMIT_TOUR_RELEASE',
    message: 'Tour submitted for release review.',
  },
  approve: {
    versionStatus: 'approved',
    releaseDecision: 'approved',
    auditAction: 'APPROVE_TOUR_RELEASE',
    message: 'Tour approved for release.',
  },
  schedule: {
    versionStatus: 'scheduled',
    releaseDecision: 'scheduled',
    auditAction: 'SCHEDULE_TOUR_RELEASE',
    message: 'Tour release scheduled.',
  },
  publish: {
    versionStatus: 'published',
    releaseDecision: 'published',
    auditAction: 'PUBLISH_TOUR_RELEASE',
    message: 'Tour published to the live catalog.',
  },
};

function parseReleaseAction(value: unknown): ReleaseAction | null {
  return value === 'submit' || value === 'approve' || value === 'schedule' || value === 'publish'
    ? value
    : null;
}

export async function POST(req: NextRequest, { params }: Params) {
  const startedAt = Date.now();
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id } = await params;
    const body = (await req.json()) as {
      action?: unknown;
      changeNote?: unknown;
      scheduledFor?: unknown;
    };

    const action = parseReleaseAction(body.action);
    if (!action) {
      logAdminOperationFailure({
        operation: 'tour.release.action',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { reason: 'invalid-action' },
      });
      return errorResponse('A valid release action is required.', 400);
    }

    const changeNote =
      typeof body.changeNote === 'string' && body.changeNote.trim().length > 0
        ? body.changeNote.trim()
        : null;
    const scheduledFor =
      typeof body.scheduledFor === 'string' && body.scheduledFor.trim().length > 0
        ? new Date(body.scheduledFor)
        : null;

    if (action === 'schedule' && (!scheduledFor || Number.isNaN(scheduledFor.getTime()))) {
      logAdminOperationFailure({
        operation: 'tour.release.action',
        durationMs: Date.now() - startedAt,
        statusCode: 400,
        userId: admin.id,
        details: { action, reason: 'invalid-scheduled-date' },
      });
      return errorResponse('A valid schedule date is required.', 400);
    }

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) {
      logAdminOperationFailure({
        operation: 'tour.release.action',
        durationMs: Date.now() - startedAt,
        statusCode: 404,
        userId: admin.id,
        details: { action, tourId: id, reason: 'tour-not-found' },
      });
      return errorResponse('Tour not found', 404);
    }

    const qaSync = await syncCatalogQaIssuesForTour(id);
    const activeQaIssues = await prisma.catalogQaIssue.findMany({
      where: {
        status: { in: ['open', 'acknowledged'] },
        OR: [{ entityType: 'Tour', entityId: id }, { parentEntityId: id }],
      },
      orderBy: [{ severity: 'asc' }, { lastDetectedAt: 'desc' }, { createdAt: 'desc' }],
    });
    const blockerIssues = activeQaIssues.filter((issue) => issue.severity === 'blocker');
    const warningIssues = activeQaIssues.filter((issue) => issue.severity === 'warning');
    const qaSummary = {
      syncedAt: qaSync.syncedAt,
      counts: {
        total: activeQaIssues.length,
        blockers: blockerIssues.length,
        warnings: warningIssues.length,
      },
      issues: activeQaIssues.map((issue) => serializeCatalogQaIssue(issue)),
    };

    if (action !== 'submit' && blockerIssues.length) {
      await logAudit({
        userId: admin.id,
        userEmail: admin.email ?? '',
        action: 'BLOCK_TOUR_RELEASE_QA_GATE',
        targetType: 'Tour',
        targetId: id,
        metadata: {
          attemptedAction: action,
          blockerCount: blockerIssues.length,
          blockers: blockerIssues.map((issue) => ({
            issueId: issue.id,
            section: issue.section,
            message: issue.message,
          })),
        },
        ip: getClientIp(req),
      });

      logAdminOperationFailure({
        operation: 'tour.release.action',
        durationMs: Date.now() - startedAt,
        statusCode: 409,
        userId: admin.id,
        details: {
          action,
          tourId: id,
          reason: 'qa-blocked',
          blockerCount: blockerIssues.length,
        },
      });

      return NextResponse.json(
        {
          error: `Release blocked by ${blockerIssues.length} open catalog QA issue${blockerIssues.length === 1 ? '' : 's'}.`,
          qa: qaSummary,
        },
        { status: 409 }
      );
    }

    const latestDraftVersion = await getLatestCatalogEntityVersion({
      entityType: 'Tour',
      entityId: id,
      statuses: catalogDraftWorkspaceStatuses,
    });

    const releaseSnapshot = latestDraftVersion?.snapshot ?? existing;

    const result = await prisma.$transaction(async (tx) => {
      if (action === 'publish') {
        const published = await applyTourPublishFromSnapshot({
          tx,
          tourId: id,
          sourceSnapshot: releaseSnapshot,
          changeNote,
          actor: { id: admin.id, email: admin.email },
        });

        const existingRelease = await tx.catalogRelease.findFirst({
          where: {
            entityType: 'Tour',
            entityId: id,
            status: { in: ['in_review', 'approved', 'scheduled'] },
          },
          orderBy: { updatedAt: 'desc' },
        });

        const release = existingRelease
          ? await updateCatalogReleaseStatus({
              tx,
              releaseId: existingRelease.id,
              status: 'published',
              changeNote,
              actor: { id: admin.id, email: admin.email },
              publishedAt: new Date(),
              metadata: {
                sourceVersionId: existingRelease.sourceVersionId,
                publishedVersionId: published.tourVersion.id,
              },
            })
          : await createCatalogRelease({
              tx,
              entityType: 'Tour',
              entityId: id,
              sourceVersionId: published.tourVersion.id,
              status: 'published',
              changeNote,
              actor: { id: admin.id, email: admin.email },
              metadata: { publishedVersionId: published.tourVersion.id },
            });

        await recordCatalogReleaseApproval({
          tx,
          releaseId: release.id,
          decision: actionStatusMap[action].releaseDecision,
          note: changeNote ?? actionStatusMap[action].message,
          actor: { id: admin.id, email: admin.email },
          metadata: {
            action,
            scheduledFor: null,
            publishedVersionId: published.tourVersion.id,
          },
        });

        return {
          tour: published.tour,
          version: published.tourVersion,
          release,
          executedRelease: true,
        };
      }

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'Tour',
        entityId: id,
        snapshot: releaseSnapshot,
        before: latestDraftVersion?.snapshot ?? existing,
        status: actionStatusMap[action].versionStatus,
        changeNote,
        createdById: admin.id,
        createdByEmail: admin.email,
        publishedAt: null,
        scheduledFor: action === 'schedule' ? scheduledFor : null,
      });

      const release = await upsertCatalogReleaseBySourceVersion({
        tx,
        entityType: 'Tour',
        entityId: id,
        sourceVersionId: version.id,
        status: actionStatusMap[action].versionStatus,
        changeNote,
        scheduledFor: action === 'schedule' ? scheduledFor : null,
        actor: { id: admin.id, email: admin.email },
        metadata: {
          action,
          scheduledFor: action === 'schedule' ? (scheduledFor?.toISOString() ?? null) : null,
          versionId: version.id,
        },
      });

      await recordCatalogReleaseApproval({
        tx,
        releaseId: release.id,
        decision: actionStatusMap[action].releaseDecision,
        note: changeNote ?? actionStatusMap[action].message,
        actor: { id: admin.id, email: admin.email },
        metadata: {
          action,
          versionId: version.id,
          scheduledFor: action === 'schedule' ? (scheduledFor?.toISOString() ?? null) : null,
        },
      });

      return { tour: releaseSnapshot, version, release, executedRelease: false };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: actionStatusMap[action].auditAction,
      targetType: 'Tour',
      targetId: id,
      metadata: {
        before: existing,
        after: result.tour,
        version: result.version,
        release: result.release,
        action,
        changeNote,
        scheduledFor: result.version.scheduledFor,
        executedRelease: result.executedRelease,
      },
      ip: getClientIp(req),
    });

    await revalidateTourPublicSurfaces(id);
    revalidatePath('/admin');

    logAdminOperationSuccess({
      operation: 'tour.release.action',
      durationMs: Date.now() - startedAt,
      statusCode: 200,
      userId: admin.id,
      details: {
        action,
        tourId: id,
        executedRelease: result.executedRelease,
        qaBlockers: blockerIssues.length,
        qaWarnings: warningIssues.length,
      },
    });

    return successResponse({
      message: actionStatusMap[action].message,
      action,
      tour: result.tour,
      version: result.version,
      release: result.release,
      qa: qaSummary,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      logAdminOperationFailure({
        operation: 'tour.release.action',
        durationMs: Date.now() - startedAt,
        statusCode: err.status,
        details: { reason: err.message },
      });
      return errorResponse(err.message, err.status);
    }

    logAdminOperationFailure({
      operation: 'tour.release.action',
      durationMs: Date.now() - startedAt,
      statusCode: 500,
      details: { reason: err instanceof Error ? err.message : String(err) },
    });

    return errorResponse('Internal server error', 500);
  }
}
