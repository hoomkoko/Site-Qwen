import { prisma } from '@/lib/prisma';
import type { PrismaClient } from '@/generated/prisma';
import { Prisma } from '@/generated/prisma';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

export type CatalogQaSeverity = 'blocker' | 'warning';
export type CatalogQaStatus = 'open' | 'acknowledged' | 'resolved' | 'ignored';

export interface CatalogQaFindingInput {
  entityType: 'Tour' | 'TourOption';
  entityId: string;
  parentEntityId?: string;
  severity: CatalogQaSeverity;
  section: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export function buildCatalogQaIssueKey(input: CatalogQaFindingInput) {
  return [
    input.entityType,
    input.entityId,
    input.parentEntityId ?? 'root',
    input.section,
    input.severity,
    input.message,
  ].join('::');
}

export function serializeCatalogQaIssue(issue: {
  id: string;
  issueKey: string;
  entityType: string;
  entityId: string;
  parentEntityId: string | null;
  severity: string;
  section: string;
  message: string;
  status: string;
  firstDetectedAt: Date;
  lastDetectedAt: Date;
  resolvedAt: Date | null;
  resolutionNote: string | null;
  resolvedById: string | null;
  resolvedByEmail: string | null;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: issue.id,
    issueKey: issue.issueKey,
    entityType: issue.entityType,
    entityId: issue.entityId,
    parentEntityId: issue.parentEntityId,
    severity: issue.severity,
    section: issue.section,
    message: issue.message,
    blocking: issue.severity === 'blocker',
    status: issue.status,
    firstDetectedAt: issue.firstDetectedAt.toISOString(),
    lastDetectedAt: issue.lastDetectedAt.toISOString(),
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
    resolutionNote: issue.resolutionNote,
    resolvedById: issue.resolvedById,
    resolvedByEmail: issue.resolvedByEmail,
    metadata: issue.metadata && typeof issue.metadata === 'object' ? issue.metadata : null,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
  };
}

function asJsonValue(value: unknown) {
  if (value === null || value === undefined) {
    return Prisma.DbNull;
  }

  return value as Prisma.InputJsonValue;
}

function pushFinding(target: CatalogQaFindingInput[], finding: CatalogQaFindingInput) {
  target.push(finding);
}

export async function computeCatalogQaFindings(limitTours = 150, tx: PrismaScope = prisma) {
  const tours = await tx.tour.findMany({
    include: {
      tourOptions: {
        orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }],
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: limitTours,
  });

  const findings: CatalogQaFindingInput[] = [];

  for (const tour of tours) {
    if (!tour.slug || tour.slug.trim().length === 0) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'blocker',
        section: 'basics',
        message: 'Tour slug is missing.',
      });
    }

    if (!tour.mainImage || tour.mainImage.trim().length === 0) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'blocker',
        section: 'media',
        message: 'Hero media is missing.',
      });
    }

    if (!tour.highlights?.length) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'warning',
        section: 'summary',
        message: 'Highlights are empty.',
      });
    }

    if (!Array.isArray(tour.itinerary) || tour.itinerary.length === 0) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'warning',
        section: 'itinerary',
        message: 'Itinerary is not configured.',
      });
    }

    const activeOptions = tour.tourOptions.filter((option) => option.status !== 'inactive');

    if (!activeOptions.length) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'blocker',
        section: 'options',
        message: 'At least one active option is required.',
      });
    } else {
      const defaultCount = activeOptions.filter((option) => option.isDefault).length;
      if (defaultCount !== 1) {
        pushFinding(findings, {
          entityType: 'Tour',
          entityId: tour.id,
          severity: 'blocker',
          section: 'options',
          message: `Exactly one default option is required (found ${defaultCount}).`,
          metadata: { defaultCount },
        });
      }
    }

    for (const option of activeOptions) {
      if (!option.title || option.title.trim().length === 0) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'blocker',
          section: 'identity',
          message: 'Option title is missing.',
        });
      }

      if (!(typeof option.price === 'number' && option.price > 0)) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'blocker',
          section: 'pricing',
          message: 'Option price is missing or invalid.',
        });
      }

      if (!option.timeSlots.length && !option.availabilityNote) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'schedule',
          message: 'No time slots or availability note configured.',
        });
      }

      if (!option.meetingPoint || option.meetingPoint.trim().length === 0) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'meeting',
          message: 'Meeting summary is missing.',
        });
      }
    }
  }

  return findings;
}

export async function syncCatalogQaIssues(limitTours = 150, tx: PrismaScope = prisma) {
  const now = new Date();
  const findings = await computeCatalogQaFindings(limitTours, tx);
  const findingByKey = new Map(
    findings.map((finding) => [buildCatalogQaIssueKey(finding), finding])
  );
  const findingKeys = [...findingByKey.keys()];

  const existing = await tx.catalogQaIssue.findMany({
    where: {
      OR: [
        findingKeys.length ? { issueKey: { in: findingKeys } } : undefined,
        {
          entityType: { in: ['Tour', 'TourOption'] },
          status: { in: ['open', 'acknowledged'] },
        },
      ].filter(Boolean) as Array<Record<string, unknown>>,
    },
  });

  const existingByKey = new Map(existing.map((issue) => [issue.issueKey, issue]));

  for (const issue of existing) {
    if (issue.status !== 'open' && issue.status !== 'acknowledged') {
      continue;
    }

    if (findingByKey.has(issue.issueKey)) {
      continue;
    }

    await tx.catalogQaIssue.update({
      where: { id: issue.id },
      data: {
        status: 'resolved',
        resolvedAt: now,
        resolutionNote: 'Auto-resolved after QA recompute found no active blocker/warning.',
      },
    });
  }

  for (const [issueKey, finding] of findingByKey) {
    const existingIssue = existingByKey.get(issueKey);

    if (!existingIssue) {
      await tx.catalogQaIssue.create({
        data: {
          issueKey,
          entityType: finding.entityType,
          entityId: finding.entityId,
          parentEntityId: finding.parentEntityId ?? null,
          severity: finding.severity,
          section: finding.section,
          message: finding.message,
          status: 'open',
          firstDetectedAt: now,
          lastDetectedAt: now,
          metadata: asJsonValue(finding.metadata),
        },
      });
      continue;
    }

    const shouldReopen = existingIssue.status === 'resolved';

    await tx.catalogQaIssue.update({
      where: { id: existingIssue.id },
      data: {
        entityType: finding.entityType,
        entityId: finding.entityId,
        parentEntityId: finding.parentEntityId ?? null,
        severity: finding.severity,
        section: finding.section,
        message: finding.message,
        lastDetectedAt: now,
        metadata: asJsonValue(finding.metadata),
        ...(shouldReopen
          ? {
              status: 'open',
              resolvedAt: null,
              resolutionNote: null,
              resolvedById: null,
              resolvedByEmail: null,
            }
          : {}),
      },
    });
  }

  return {
    computed: findings.length,
    syncedAt: now.toISOString(),
  };
}
