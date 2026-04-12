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

const openCatalogQaStatuses = ['open', 'acknowledged'] as const;

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseDateValue(value: unknown) {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getMeetingPointsCount(meetingInfo: unknown) {
  return asRecordArray(asRecord(meetingInfo)?.meetingPoints).length;
}

function getTourSeoRecord(tourContent: unknown) {
  return asRecord(asRecord(tourContent)?.seo);
}

function getOptionScheduleRules(option: { scheduleRules?: unknown }) {
  return asRecord(option.scheduleRules);
}

function getOptionCapacityRules(option: { capacityRules?: unknown }) {
  return asRecord(option.capacityRules);
}

function getOptionPolicyOverrides(option: { policyOverrides?: unknown }) {
  return asRecord(option.policyOverrides);
}

function hasStructuredSchedule(option: {
  scheduleRules?: unknown;
  timeSlots?: string[];
  availabilityNote?: string | null;
}) {
  const scheduleRules = getOptionScheduleRules(option);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);

  return Boolean(
    recurrence ||
    operatingWindows.length ||
    blackoutDates.length ||
    (option.timeSlots?.length ?? 0) > 0 ||
    asString(option.availabilityNote)
  );
}

function hasMeetingCoverage(option: { meetingPoint?: string | null; meetingOverride?: unknown }) {
  const meetingOverride = asRecord(option.meetingOverride);
  return Boolean(asString(option.meetingPoint) || asString(meetingOverride?.address));
}

function pushFinding(target: CatalogQaFindingInput[], finding: CatalogQaFindingInput) {
  target.push(finding);
}

async function loadToursForQa(params: { limitTours?: number; tourId?: string; tx?: PrismaScope }) {
  const tx = params.tx ?? prisma;
  return tx.tour.findMany({
    where: params.tourId ? { id: params.tourId } : undefined,
    include: {
      tourOptions: {
        orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }],
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: params.tourId ? undefined : (params.limitTours ?? 150),
  });
}

function computeCatalogQaFindingsFromTours(tours: Awaited<ReturnType<typeof loadToursForQa>>) {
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

    if (getMeetingPointsCount(tour.meetingInfo) === 0) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'blocker',
        section: 'meeting',
        message: 'Meeting points are missing.',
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

    if (!tour.gallery?.length || tour.gallery.length < 3) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'warning',
        section: 'media',
        message: 'Gallery coverage is still thin for release review.',
        metadata: {
          galleryAssets: tour.gallery?.length ?? 0,
        },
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

    if (!tour.importantInfo?.length) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'warning',
        section: 'policies',
        message: 'Important information is still empty.',
      });
    }

    const seo = getTourSeoRecord(tour.tourContent);
    if (!asString(seo?.metaTitle) || !asString(seo?.metaDescription)) {
      pushFinding(findings, {
        entityType: 'Tour',
        entityId: tour.id,
        severity: 'warning',
        section: 'seo',
        message: 'SEO title or description is incomplete.',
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
      const scheduleRules = getOptionScheduleRules(option);
      const recurrence = asRecord(scheduleRules?.recurrence);
      const recurrenceStart = parseDateValue(recurrence?.startDate);
      const recurrenceEnd = parseDateValue(recurrence?.endDate);
      const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);
      const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);
      const capacityRules = getOptionCapacityRules(option);
      const slotOverrides = asRecordArray(capacityRules?.slotOverrides);
      const policyOverrides = getOptionPolicyOverrides(option);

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

      if (!option.summaryBullets.length) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'summary',
          message: 'Option summary bullets are still empty.',
        });
      }

      if (!hasStructuredSchedule(option)) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'blocker',
          section: 'schedule',
          message: 'Option needs schedule coverage before release.',
        });
      }

      if (recurrenceStart && recurrenceEnd && recurrenceEnd < recurrenceStart) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'blocker',
          section: 'schedule',
          message: 'Recurrence end date cannot be earlier than the start date.',
        });
      }

      for (const blackout of blackoutDates) {
        const blackoutStart = parseDateValue(blackout.startDate);
        const blackoutEnd = parseDateValue(blackout.endDate);

        if (blackoutStart && blackoutEnd && blackoutEnd < blackoutStart) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'schedule',
            message: 'A blackout window ends before it starts.',
          });
          break;
        }
      }

      for (const window of operatingWindows) {
        const startTime = asString(window.startTime);
        const endTime = asString(window.endTime);
        const daysOfWeek = asStringList(window.daysOfWeek);

        if ((startTime && !endTime) || (!startTime && endTime)) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'schedule',
            message: 'Operating windows need both a start and end time.',
          });
          break;
        }

        if ((startTime || endTime) && !daysOfWeek.length) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'warning',
            section: 'schedule',
            message: 'Operating windows should include at least one day of week.',
          });
          break;
        }
      }

      if (!capacityRules) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'capacity',
          message: 'Option is still relying on tour-level capacity defaults.',
        });
      } else {
        const mode = asString(capacityRules.mode) ?? 'inherits_tour';
        const minGuests = asNumber(capacityRules.minGuests);
        const maxGuests = asNumber(capacityRules.maxGuests);
        const perBookingMax = asNumber(capacityRules.perBookingMax);
        const sharedPoolKey = asString(capacityRules.sharedPoolKey);

        if (mode !== 'inherits_tour' && maxGuests === null && slotOverrides.length === 0) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'capacity',
            message: 'Structured capacity rules need max guests or slot overrides.',
          });
        }

        if (mode === 'shared_pool' && !sharedPoolKey) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'capacity',
            message: 'Shared-pool capacity requires a shared pool key.',
          });
        }

        if (minGuests !== null && maxGuests !== null && minGuests > maxGuests) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'capacity',
            message: 'Minimum guests cannot exceed maximum guests.',
          });
        }

        if (perBookingMax !== null && maxGuests !== null && perBookingMax > maxGuests) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'capacity',
            message: 'Per-booking maximum cannot exceed max guests.',
          });
        }

        if (
          slotOverrides.some((override) => {
            const capacity = asNumber(override.capacity);
            return capacity === null || capacity < 1;
          })
        ) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'capacity',
            message: 'Each capacity slot override needs a positive capacity.',
          });
        }
      }

      if (!policyOverrides && option.cancellationHrs === null) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'policies',
          message: 'Option has no explicit cancellation or policy override coverage.',
        });
      }

      if (policyOverrides) {
        const cancellationMode = asString(policyOverrides.cancellationMode);
        const freeCancelHours = asNumber(policyOverrides.freeCancelHours);
        const partialRefundHours = asNumber(policyOverrides.partialRefundHours);
        const partialRefundPct = asNumber(policyOverrides.partialRefundPct);
        const noRefundHours = asNumber(policyOverrides.noRefundHours);

        if (
          cancellationMode === 'custom' &&
          freeCancelHours === null &&
          option.cancellationHrs === null
        ) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'policies',
            message: 'Custom cancellation rules need a free-cancel cutoff.',
          });
        }

        if (
          freeCancelHours !== null &&
          partialRefundHours !== null &&
          freeCancelHours <= partialRefundHours
        ) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'policies',
            message: 'Free-cancel hours must be later than the partial-refund cutoff.',
          });
        }

        if (
          partialRefundHours !== null &&
          noRefundHours !== null &&
          partialRefundHours <= noRefundHours
        ) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'blocker',
            section: 'policies',
            message: 'Partial-refund cutoff must be later than the no-refund cutoff.',
          });
        }

        if (partialRefundHours !== null && partialRefundPct === null) {
          pushFinding(findings, {
            entityType: 'TourOption',
            entityId: option.id,
            parentEntityId: tour.id,
            severity: 'warning',
            section: 'policies',
            message: 'Partial-refund cutoff is missing a refund percentage.',
          });
        }
      }

      if (!hasMeetingCoverage(option)) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'meeting',
          message: 'Meeting summary is missing.',
        });
      }

      if (!option.languages.length) {
        pushFinding(findings, {
          entityType: 'TourOption',
          entityId: option.id,
          parentEntityId: tour.id,
          severity: 'warning',
          section: 'language',
          message: 'Option language coverage is missing.',
        });
      }
    }
  }

  return findings;
}

export async function computeCatalogQaFindings(limitTours = 150, tx: PrismaScope = prisma) {
  const tours = await loadToursForQa({ limitTours, tx });
  return computeCatalogQaFindingsFromTours(tours);
}

export async function computeCatalogQaFindingsForTour(tourId: string, tx: PrismaScope = prisma) {
  const tours = await loadToursForQa({ tourId, tx });
  return computeCatalogQaFindingsFromTours(tours);
}

async function syncCatalogQaIssuesFromFindings(
  findings: CatalogQaFindingInput[],
  scopeWhere: Prisma.CatalogQaIssueWhereInput,
  tx: PrismaScope = prisma
) {
  const now = new Date();
  const findingByKey = new Map(
    findings.map((finding) => [buildCatalogQaIssueKey(finding), finding])
  );
  const findingKeys = [...findingByKey.keys()];

  const existing = await tx.catalogQaIssue.findMany({
    where: {
      OR: [findingKeys.length ? { issueKey: { in: findingKeys } } : undefined, scopeWhere].filter(
        Boolean
      ) as Prisma.CatalogQaIssueWhereInput[],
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
        resolutionNote: 'Auto-resolved after QA recompute found no active blocker or warning.',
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

export async function syncCatalogQaIssues(limitTours = 150, tx: PrismaScope = prisma) {
  const findings = await computeCatalogQaFindings(limitTours, tx);
  return syncCatalogQaIssuesFromFindings(
    findings,
    {
      entityType: { in: ['Tour', 'TourOption'] },
      status: { in: [...openCatalogQaStatuses] },
    },
    tx
  );
}

export async function syncCatalogQaIssuesForTour(tourId: string, tx: PrismaScope = prisma) {
  const findings = await computeCatalogQaFindingsForTour(tourId, tx);
  return syncCatalogQaIssuesFromFindings(
    findings,
    {
      status: { in: [...openCatalogQaStatuses] },
      OR: [{ entityType: 'Tour', entityId: tourId }, { parentEntityId: tourId }],
    },
    tx
  );
}
