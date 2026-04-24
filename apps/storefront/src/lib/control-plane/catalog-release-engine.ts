import { Prisma } from '@/generated/prisma';
import type { PrismaClient } from '@/generated/prisma';
import { hiddenTourOptionStatuses, mapTourOptionStatusToLiveStatus } from '@sealand/catalog-types';
import { prisma } from '@/lib/prisma';
import { sanitizeTourGalleryMediaSnapshot } from '@/lib/gallery-backed-assets';
import { mergeCanonicalOptionContent } from '@/lib/canonical-tour-option';

import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
  listLatestCatalogEntityVersionsByParent,
  normalizeCatalogSnapshot,
  type CatalogVersionStatus,
} from './catalog-version-store';
import {
  recordCatalogReleaseApproval,
  upsertCatalogReleaseBySourceVersion,
} from './catalog-release-store';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

type ReleaseActor = {
  id?: string | null;
  email?: string | null;
};

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : null;
}

function asDate(value: unknown) {
  if (typeof value === 'string' || value instanceof Date) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

function asStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => asString(item)).filter((item): item is string => Boolean(item));
}

function asJsonValue(value: unknown) {
  if (value === null || value === undefined) {
    return Prisma.DbNull;
  }

  return value as Prisma.InputJsonValue;
}

function buildTourCreateData(snapshot: Record<string, unknown>, tourId: string) {
  return {
    id: tourId,
    title: asString(snapshot.title) ?? 'Untitled tour',
    slug: asString(snapshot.slug),
    description: asString(snapshot.description),
    price: asNumber(snapshot.price) ?? 0,
    durationParams: asJsonValue(snapshot.durationParams),
    durationText: asString(snapshot.durationText),
    durationHours: asNumber(snapshot.durationHours),
    includes: asStringArray(snapshot.includes),
    excludes: asStringArray(snapshot.excludes),
    currency: asString(snapshot.currency) ?? 'TRY',
    capacity: Math.max(1, Math.round(asNumber(snapshot.capacity) ?? 20)),
    mainImage: asString(snapshot.mainImage),
    sideImages: asStringArray(snapshot.sideImages),
    images: asStringArray(snapshot.images),
    gallery: asStringArray(snapshot.gallery),
    badge: asString(snapshot.badge),
    highlights: asStringArray(snapshot.highlights),
    itinerary: asJsonValue(snapshot.itinerary),
    pricingType: asString(snapshot.pricingType) ?? 'PER_PERSON',
    customTag: asString(snapshot.customTag),
    isFeatured: asBoolean(snapshot.isFeatured) ?? false,
    basePriceDiscount: asNumber(snapshot.basePriceDiscount),
    adultPrice: asNumber(snapshot.adultPrice),
    adultDiscount: asNumber(snapshot.adultDiscount),
    childPrice: asNumber(snapshot.childPrice),
    childDiscount: asNumber(snapshot.childDiscount),
    infantPrice: asNumber(snapshot.infantPrice),
    infantDiscount: asNumber(snapshot.infantDiscount),
    isGroupPackage: asBoolean(snapshot.isGroupPackage) ?? false,
    packageTourIds: asStringArray(snapshot.packageTourIds),
    comboDiscount: asNumber(snapshot.comboDiscount),
    otaPrice: asNumber(snapshot.otaPrice),
    importantInfo: asStringArray(snapshot.importantInfo),
    bookingQuestions: asJsonValue(snapshot.bookingQuestions),
    addons: asJsonValue(snapshot.addons),
    guideInfo: asJsonValue(snapshot.guideInfo),
    meetingInfo: asJsonValue(snapshot.meetingInfo),
    tourContent: asJsonValue(snapshot.tourContent),
    startDate: asDate(snapshot.startDate),
    endDate: asDate(snapshot.endDate),
    status: 'active',
    subtitle: asString(snapshot.subtitle),
    videoUrl: asString(snapshot.videoUrl),
    verticalVideo: asString(snapshot.verticalVideo),
    categoryId: asString(snapshot.categoryId),
    locationId: asString(snapshot.locationId),
  } satisfies Prisma.TourUncheckedCreateInput;
}

function buildTourUpdateData(snapshot: Record<string, unknown>) {
  return {
    title: asString(snapshot.title) ?? 'Untitled tour',
    slug: asString(snapshot.slug),
    description: asString(snapshot.description),
    price: asNumber(snapshot.price) ?? 0,
    durationParams: asJsonValue(snapshot.durationParams),
    durationText: asString(snapshot.durationText),
    durationHours: asNumber(snapshot.durationHours),
    includes: asStringArray(snapshot.includes),
    excludes: asStringArray(snapshot.excludes),
    currency: asString(snapshot.currency) ?? 'TRY',
    capacity: Math.max(1, Math.round(asNumber(snapshot.capacity) ?? 20)),
    mainImage: asString(snapshot.mainImage),
    sideImages: asStringArray(snapshot.sideImages),
    images: asStringArray(snapshot.images),
    gallery: asStringArray(snapshot.gallery),
    badge: asString(snapshot.badge),
    highlights: asStringArray(snapshot.highlights),
    itinerary: asJsonValue(snapshot.itinerary),
    pricingType: asString(snapshot.pricingType) ?? 'PER_PERSON',
    customTag: asString(snapshot.customTag),
    isFeatured: asBoolean(snapshot.isFeatured) ?? false,
    basePriceDiscount: asNumber(snapshot.basePriceDiscount),
    adultPrice: asNumber(snapshot.adultPrice),
    adultDiscount: asNumber(snapshot.adultDiscount),
    childPrice: asNumber(snapshot.childPrice),
    childDiscount: asNumber(snapshot.childDiscount),
    infantPrice: asNumber(snapshot.infantPrice),
    infantDiscount: asNumber(snapshot.infantDiscount),
    isGroupPackage: asBoolean(snapshot.isGroupPackage) ?? false,
    packageTourIds: asStringArray(snapshot.packageTourIds),
    comboDiscount: asNumber(snapshot.comboDiscount),
    otaPrice: asNumber(snapshot.otaPrice),
    importantInfo: asStringArray(snapshot.importantInfo),
    bookingQuestions: asJsonValue(snapshot.bookingQuestions),
    addons: asJsonValue(snapshot.addons),
    guideInfo: asJsonValue(snapshot.guideInfo),
    meetingInfo: asJsonValue(snapshot.meetingInfo),
    tourContent: asJsonValue(snapshot.tourContent),
    startDate: asDate(snapshot.startDate),
    endDate: asDate(snapshot.endDate),
    status: 'active',
    subtitle: asString(snapshot.subtitle),
    videoUrl: asString(snapshot.videoUrl),
    verticalVideo: asString(snapshot.verticalVideo),
    categoryId: asString(snapshot.categoryId),
    locationId: asString(snapshot.locationId),
  } satisfies Prisma.TourUncheckedUpdateInput;
}

function buildOptionCreateData(
  snapshot: Record<string, unknown>,
  optionId: string,
  tourId: string
) {
  const optionContent = mergeCanonicalOptionContent(snapshot.optionContent, snapshot, snapshot);

  return {
    id: optionId,
    tourId,
    title: asString(snapshot.title) ?? 'Untitled option',
    description: asString(snapshot.description),
    price: asNumber(snapshot.price) ?? 0,
    childPrice: asNumber(snapshot.childPrice),
    originalPrice: asNumber(snapshot.originalPrice),
    discountPct:
      asNumber(snapshot.discountPct) === null
        ? null
        : Math.round(asNumber(snapshot.discountPct) ?? 0),
    pricingType: asString(snapshot.pricingType) ?? 'PER_PERSON',
    isPopular: asBoolean(snapshot.isPopular) ?? false,
    isDefault: asBoolean(snapshot.isDefault) ?? false,
    greetingLang: asString(snapshot.greetingLang),
    meetingPoint: asString(snapshot.meetingPoint),
    cancellationHrs:
      asNumber(snapshot.cancellationHrs) === null
        ? null
        : Math.round(asNumber(snapshot.cancellationHrs) ?? 0),
    reserveNowPay: asBoolean(snapshot.reserveNowPay) ?? true,
    sortOrder: Math.max(0, Math.round(asNumber(snapshot.sortOrder) ?? 0)),
    status: mapTourOptionStatusToLiveStatus(snapshot.status),
    languages: asStringArray(snapshot.languages),
    timeSlots: asStringArray(snapshot.timeSlots),
    summaryBullets: asStringArray(snapshot.summaryBullets),
    availabilityNote: asString(snapshot.availabilityNote),
    meetingOverride: asJsonValue(snapshot.meetingOverride),
    pricingTiers: asJsonValue(snapshot.pricingTiers),
    scheduleRules: asJsonValue(snapshot.scheduleRules),
    capacityRules: asJsonValue(snapshot.capacityRules),
    policyOverrides: asJsonValue(snapshot.policyOverrides),
    optionContent: asJsonValue(optionContent),
  } satisfies Prisma.TourOptionUncheckedCreateInput;
}

function buildOptionUpdateData(snapshot: Record<string, unknown>) {
  const optionContent = mergeCanonicalOptionContent(snapshot.optionContent, snapshot, snapshot);

  return {
    title: asString(snapshot.title) ?? 'Untitled option',
    description: asString(snapshot.description),
    price: asNumber(snapshot.price) ?? 0,
    childPrice: asNumber(snapshot.childPrice),
    originalPrice: asNumber(snapshot.originalPrice),
    discountPct:
      asNumber(snapshot.discountPct) === null
        ? null
        : Math.round(asNumber(snapshot.discountPct) ?? 0),
    pricingType: asString(snapshot.pricingType) ?? 'PER_PERSON',
    isPopular: asBoolean(snapshot.isPopular) ?? false,
    isDefault: asBoolean(snapshot.isDefault) ?? false,
    greetingLang: asString(snapshot.greetingLang),
    meetingPoint: asString(snapshot.meetingPoint),
    cancellationHrs:
      asNumber(snapshot.cancellationHrs) === null
        ? null
        : Math.round(asNumber(snapshot.cancellationHrs) ?? 0),
    reserveNowPay: asBoolean(snapshot.reserveNowPay) ?? true,
    sortOrder: Math.max(0, Math.round(asNumber(snapshot.sortOrder) ?? 0)),
    status: mapTourOptionStatusToLiveStatus(snapshot.status),
    languages: asStringArray(snapshot.languages),
    timeSlots: asStringArray(snapshot.timeSlots),
    summaryBullets: asStringArray(snapshot.summaryBullets),
    availabilityNote: asString(snapshot.availabilityNote),
    meetingOverride: asJsonValue(snapshot.meetingOverride),
    pricingTiers: asJsonValue(snapshot.pricingTiers),
    scheduleRules: asJsonValue(snapshot.scheduleRules),
    capacityRules: asJsonValue(snapshot.capacityRules),
    policyOverrides: asJsonValue(snapshot.policyOverrides),
    optionContent: asJsonValue(optionContent),
  } satisfies Prisma.TourOptionUncheckedUpdateInput;
}

async function syncTourPricingFromOptions(tx: PrismaScope, tourId: string) {
  const options = await tx.tourOption.findMany({
    where: { tourId, status: { notIn: [...hiddenTourOptionStatuses] } },
    orderBy: [{ isDefault: 'desc' }, { isPopular: 'desc' }, { sortOrder: 'asc' }],
  });

  const pricedOptions = options
    .filter((option) => option.price > 0)
    .sort((left, right) => left.price - right.price);
  const sourceOption =
    pricedOptions[0] ?? options.find((option) => option.isDefault) ?? options[0] ?? null;

  if (!sourceOption) {
    return;
  }

  await tx.tour.update({
    where: { id: tourId },
    data: {
      price: sourceOption.price,
      adultPrice: sourceOption.price,
      childPrice: sourceOption.childPrice,
      pricingType: sourceOption.pricingType,
      adultDiscount: sourceOption.discountPct,
      childDiscount: sourceOption.discountPct,
      basePriceDiscount: sourceOption.discountPct,
      isGroupPackage: sourceOption.pricingType === 'PER_GROUP',
    },
  });
}

async function normalizeDefaultOption(tx: PrismaScope, tourId: string) {
  const activeOptions = await tx.tourOption.findMany({
    where: { tourId, status: { notIn: [...hiddenTourOptionStatuses] } },
    orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
  });

  if (!activeOptions.length) {
    return;
  }

  const primaryDefault = activeOptions[0];
  const hasSingleDefault = activeOptions.filter((option) => option.isDefault).length === 1;
  if (hasSingleDefault && primaryDefault.isDefault) {
    return;
  }

  await tx.tourOption.updateMany({
    where: { tourId, status: { notIn: [...hiddenTourOptionStatuses] } },
    data: { isDefault: false },
  });

  await tx.tourOption.update({
    where: { id: primaryDefault.id },
    data: { isDefault: true },
  });
}

export async function upsertLiveTourOptionFromSnapshot(params: {
  tx: PrismaScope;
  tourId: string;
  optionId: string;
  snapshot: Record<string, unknown>;
}) {
  const snapshot = normalizeCatalogSnapshot({
    ...params.snapshot,
    id: params.optionId,
    tourId: params.tourId,
  });

  const option = await params.tx.tourOption.upsert({
    where: { id: params.optionId },
    update: buildOptionUpdateData(snapshot),
    create: buildOptionCreateData(snapshot, params.optionId, params.tourId),
  });

  await normalizeDefaultOption(params.tx, params.tourId);
  await syncTourPricingFromOptions(params.tx, params.tourId);

  return option;
}

export async function archiveLiveTourOption(params: {
  tx: PrismaScope;
  tourId: string;
  optionId: string;
}) {
  await params.tx.tourOption.updateMany({
    where: { id: params.optionId, tourId: params.tourId },
    data: { status: 'inactive', isDefault: false },
  });

  await normalizeDefaultOption(params.tx, params.tourId);
  await syncTourPricingFromOptions(params.tx, params.tourId);
}

export async function applyTourPublishFromSnapshot(params: {
  tx: PrismaScope;
  tourId: string;
  sourceSnapshot?: Record<string, unknown> | null;
  sourceVersionId?: string | null;
  changeNote?: string | null;
  actor?: ReleaseActor;
  publishedAt?: Date;
}) {
  const publishedAt = params.publishedAt ?? new Date();
  const liveBefore = await params.tx.tour.findUnique({ where: { id: params.tourId } });

  const latestDraftVersion = params.sourceSnapshot
    ? null
    : await getLatestCatalogEntityVersion({
        tx: params.tx,
        entityType: 'Tour',
        entityId: params.tourId,
        statuses: catalogDraftWorkspaceStatuses,
      });

  const rawDraftSnapshot = params.sourceSnapshot
    ? normalizeCatalogSnapshot(params.sourceSnapshot)
    : (latestDraftVersion?.snapshot ?? (liveBefore ? normalizeCatalogSnapshot(liveBefore) : null));

  if (!rawDraftSnapshot) {
    throw new Error('No draft snapshot is available for this tour.');
  }

  const draftSnapshot = await sanitizeTourGalleryMediaSnapshot(params.tx, rawDraftSnapshot);

  const liveTour = await params.tx.tour.upsert({
    where: { id: params.tourId },
    update: buildTourUpdateData(draftSnapshot),
    create: buildTourCreateData(draftSnapshot, params.tourId),
  });

  const liveOptionsBefore = await params.tx.tourOption.findMany({
    where: { tourId: params.tourId },
  });
  const liveOptionMap = new Map(liveOptionsBefore.map((option) => [option.id, option]));

  const optionVersions = await listLatestCatalogEntityVersionsByParent({
    tx: params.tx,
    entityType: 'TourOption',
    parentEntityType: 'Tour',
    parentEntityId: params.tourId,
    statuses: [
      ...catalogDraftWorkspaceStatuses,
      'archived',
      'rollback',
    ] as readonly CatalogVersionStatus[],
  });

  const appliedOptionIds: string[] = [];

  for (const version of optionVersions) {
    const snapshot = normalizeCatalogSnapshot(version.snapshot);
    const optionId = asString(snapshot.id) ?? version.entityId;

    if (!optionId) {
      continue;
    }

    if (version.status === 'archived') {
      if (liveOptionMap.has(optionId)) {
        await params.tx.tourOption.update({
          where: { id: optionId },
          data: { status: 'inactive', isDefault: false },
        });
      }

      continue;
    }

    const option = await params.tx.tourOption.upsert({
      where: { id: optionId },
      update: buildOptionUpdateData(snapshot),
      create: buildOptionCreateData(snapshot, optionId, params.tourId),
    });

    appliedOptionIds.push(option.id);

    await createCatalogEntityVersion({
      tx: params.tx,
      entityType: 'TourOption',
      entityId: option.id,
      parentEntityType: 'Tour',
      parentEntityId: params.tourId,
      snapshot: option,
      before: liveOptionMap.get(option.id),
      status: 'published',
      changeNote: params.changeNote ?? null,
      createdById: params.actor?.id ?? null,
      createdByEmail: params.actor?.email ?? null,
      publishedAt,
      rolledBackFromVersion: params.sourceVersionId ?? null,
    });
  }

  await normalizeDefaultOption(params.tx, params.tourId);
  await syncTourPricingFromOptions(params.tx, params.tourId);

  const syncedLiveTour = await params.tx.tour.findUnique({ where: { id: params.tourId } });

  const tourVersion = await createCatalogEntityVersion({
    tx: params.tx,
    entityType: 'Tour',
    entityId: params.tourId,
    snapshot: syncedLiveTour ?? liveTour,
    before: liveBefore,
    status: 'published',
    changeNote: params.changeNote ?? null,
    createdById: params.actor?.id ?? null,
    createdByEmail: params.actor?.email ?? null,
    publishedAt,
    rolledBackFromVersion: params.sourceVersionId ?? null,
  });

  return {
    tour: syncedLiveTour ?? liveTour,
    tourVersion,
    appliedOptionIds,
  };
}

export async function applyCatalogVersionToDraft(params: {
  tx: PrismaScope;
  versionId: string;
  changeNote?: string | null;
  actor?: ReleaseActor;
}) {
  const version = await params.tx.catalogEntityVersion.findUnique({
    where: { id: params.versionId },
  });

  if (!version) {
    return null;
  }

  if (version.entityType !== 'Tour' && version.entityType !== 'TourOption') {
    throw new Error(`Version entity type ${version.entityType} is not supported for apply.`);
  }

  const liveBefore =
    version.entityType === 'Tour'
      ? await params.tx.tour.findUnique({ where: { id: version.entityId } })
      : await params.tx.tourOption.findUnique({ where: { id: version.entityId } });

  const latestDraft = await getLatestCatalogEntityVersion({
    tx: params.tx,
    entityType: version.entityType,
    entityId: version.entityId,
    statuses: catalogDraftWorkspaceStatuses,
  });

  const draftVersion = await createCatalogEntityVersion({
    tx: params.tx,
    entityType: version.entityType,
    entityId: version.entityId,
    parentEntityType: version.parentEntityType as 'Tour' | null,
    parentEntityId: version.parentEntityId,
    snapshot: normalizeCatalogSnapshot(version.snapshot),
    before: latestDraft?.snapshot ?? liveBefore,
    status: 'draft',
    changeNote:
      params.changeNote ??
      `Applied ${version.entityType} v${version.versionNumber} as the active draft baseline.`,
    createdById: params.actor?.id ?? null,
    createdByEmail: params.actor?.email ?? null,
    rolledBackFromVersion: version.id,
  });

  return {
    sourceVersion: version,
    appliedDraftVersion: draftVersion,
  };
}

export async function executeScheduledCatalogReleases(params?: {
  limit?: number;
  actor?: ReleaseActor;
}) {
  const now = new Date();
  const limit = Math.max(1, Math.min(params?.limit ?? 25, 100));
  let scanned = 0;

  const scheduledReleases = await prisma.catalogRelease.findMany({
    where: {
      entityType: 'Tour',
      status: 'scheduled',
      scheduledFor: { lte: now },
    },
    orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
    take: limit,
    include: {
      sourceVersion: true,
    },
  });
  scanned += scheduledReleases.length;

  let published = 0;
  let failed = 0;
  const results: Array<{
    releaseId: string | null;
    versionId: string | null;
    tourId: string;
    status: 'published' | 'failed';
    error?: string;
  }> = [];

  for (const release of scheduledReleases) {
    try {
      await prisma.$transaction(async (tx) => {
        const sourceVersion =
          release.sourceVersion ??
          (await tx.catalogEntityVersion.findFirst({
            where: {
              entityType: 'Tour',
              entityId: release.entityId,
              status: { in: ['scheduled', ...catalogDraftWorkspaceStatuses] },
            },
            orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
          }));

        await applyTourPublishFromSnapshot({
          tx,
          tourId: release.entityId,
          sourceSnapshot: sourceVersion
            ? normalizeCatalogSnapshot(sourceVersion.snapshot)
            : undefined,
          sourceVersionId: sourceVersion?.id ?? null,
          changeNote:
            release.changeNote ?? sourceVersion?.changeNote ?? 'Scheduled release executed.',
          actor: params?.actor,
          publishedAt: now,
        });

        if (sourceVersion?.status === 'scheduled') {
          await tx.catalogEntityVersion.update({
            where: { id: sourceVersion.id },
            data: { status: 'published', publishedAt: now },
          });
        }

        await tx.catalogRelease.update({
          where: { id: release.id },
          data: {
            status: 'published',
            publishedAt: now,
            publishedById: params?.actor?.id ?? null,
            publishedByEmail: params?.actor?.email ?? null,
            lastError: null,
          },
        });

        await recordCatalogReleaseApproval({
          tx,
          releaseId: release.id,
          decision: 'published',
          note: release.changeNote ?? 'Scheduled release executed automatically.',
          actor: params?.actor,
          metadata: {
            executor: 'scheduled',
            sourceVersionId: sourceVersion?.id ?? null,
          },
        });
      });

      published++;
      results.push({
        releaseId: release.id,
        versionId: release.sourceVersionId ?? null,
        tourId: release.entityId,
        status: 'published',
      });
    } catch (error) {
      await prisma.$transaction(async (tx) => {
        await tx.catalogRelease.update({
          where: { id: release.id },
          data: {
            status: 'failed',
            lastError: error instanceof Error ? error.message : String(error),
          },
        });

        await recordCatalogReleaseApproval({
          tx,
          releaseId: release.id,
          decision: 'failed',
          note: error instanceof Error ? error.message : String(error),
          actor: params?.actor,
          metadata: { executor: 'scheduled' },
        });
      });

      failed++;
      results.push({
        releaseId: release.id,
        versionId: release.sourceVersionId ?? null,
        tourId: release.entityId,
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const remainingSlots = Math.max(0, limit - scheduledReleases.length);
  if (remainingSlots > 0) {
    const linkedVersionIds = scheduledReleases
      .map((release) => release.sourceVersionId)
      .filter((id): id is string => Boolean(id));
    const orphanScheduledVersions = await prisma.catalogEntityVersion.findMany({
      where: {
        entityType: 'Tour',
        status: 'scheduled',
        scheduledFor: { lte: now },
        ...(linkedVersionIds.length ? { id: { notIn: linkedVersionIds } } : {}),
      },
      orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
      take: remainingSlots,
    });
    scanned += orphanScheduledVersions.length;

    for (const version of orphanScheduledVersions) {
      try {
        await prisma.$transaction(async (tx) => {
          await applyTourPublishFromSnapshot({
            tx,
            tourId: version.entityId,
            sourceSnapshot: normalizeCatalogSnapshot(version.snapshot),
            sourceVersionId: version.id,
            changeNote: version.changeNote ?? 'Scheduled release executed.',
            actor: params?.actor,
            publishedAt: now,
          });

          await tx.catalogEntityVersion.update({
            where: { id: version.id },
            data: { status: 'published', publishedAt: now },
          });

          const release = await upsertCatalogReleaseBySourceVersion({
            tx,
            entityType: 'Tour',
            entityId: version.entityId,
            sourceVersionId: version.id,
            status: 'published',
            changeNote: version.changeNote ?? 'Scheduled release executed.',
            actor: params?.actor,
            publishedAt: now,
            metadata: { executor: 'scheduled-fallback' },
          });

          await recordCatalogReleaseApproval({
            tx,
            releaseId: release.id,
            decision: 'published',
            note: version.changeNote ?? 'Scheduled release executed (fallback path).',
            actor: params?.actor,
            metadata: { executor: 'scheduled-fallback' },
          });
        });

        published++;
        results.push({
          releaseId: null,
          versionId: version.id,
          tourId: version.entityId,
          status: 'published',
        });
      } catch (error) {
        failed++;
        results.push({
          releaseId: null,
          versionId: version.id,
          tourId: version.entityId,
          status: 'failed',
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  return {
    scanned,
    published,
    failed,
    results,
    executedAt: now.toISOString(),
  };
}
