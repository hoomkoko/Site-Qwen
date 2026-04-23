import type {
  AdminGatewayAuditLogRecord,
  AdminGatewayAuditLogsResponse,
  AdminGatewayCatalogVersionRecord,
  AdminGatewayCatalogVersionsResponse,
  AdminGatewayTourRecord,
  AdminGatewayToursResponse,
} from '@sealand/admin-sdk';

import { fetchAdminGateway } from './admin-gateway';

export type TourLifecycleState = 'draft' | 'validated' | 'published';
export type ReadinessState = 'ready' | 'watch' | 'blocked';
export type TourVisibility = 'visible' | 'hidden' | 'limited';
export type MediaHealthState = 'healthy' | 'warning' | 'issue';

export interface TourReadinessItem {
  label: string;
  state: ReadinessState;
}

export interface SuperAdminTourRecord {
  id: string;
  title: string;
  catalogStatus: string;
  isTrashed: boolean;
  city: string;
  category: string;
  updatedAt: string | null;
  updatedLabel: string;
  optionsCount: number;
  lifecycle: TourLifecycleState;
  readinessScore: number;
  priceBand: string;
  priceBandMode: 'single' | 'range' | 'incomplete';
  priceBandStale: boolean;
  statusLabel: string;
  publishStatus: string;
  channelMappingStatus: string;
  ownerLabel: string;
  bookingsCount: number;
  wishlistCount: number;
  nextAction: string;
  highlights: string[];
  readiness: TourReadinessItem[];
  missingIndicators: string[];
  hasScheduledRelease: boolean;
  hasUnpublishedChanges: boolean;
  visibility: TourVisibility;
  mediaHealth: MediaHealthState;
  mediaHealthHint: string;
  badges: string[];
  netRevenue: string;
  lastPublishedDate: string | null;
  lastPublishedLabel: string | null;
}

export interface ReleaseQueueItem {
  id: string;
  title: string;
  entity: string;
  owner: string;
  window: string;
  state: 'ready' | 'review' | 'scheduled';
  note: string;
}

export interface AuditFeedItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  createdAt: string;
  surface: string;
  targetType?: string;
  targetId?: string;
  before?: unknown;
  after?: unknown;
  changedFields?: string[];
  summary?: Record<string, unknown> | null;
}

function formatCurrency(amount: number, currency = 'TRY') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPriceBand(record: AdminGatewayTourRecord) {
  const options = record.tourOptions ?? [];
  const activeOptions = options.filter((option) => {
    const status = (option.status ?? 'active').toLowerCase();
    return status === 'active' || status === 'published';
  });

  if (!activeOptions.length) {
    return { label: 'Unavailable / incomplete', mode: 'incomplete' as const };
  }

  const currency = (record.currency ?? '').trim().toUpperCase();
  const optionCurrencies = new Set(
    activeOptions
      .map((option) => (option.currency ?? record.currency ?? '').trim().toUpperCase())
      .filter((value) => value.length > 0)
  );

  if (
    !currency ||
    (optionCurrencies.size > 0 && (optionCurrencies.size !== 1 || !optionCurrencies.has(currency)))
  ) {
    return { label: 'Unavailable / incomplete', mode: 'incomplete' as const };
  }

  const values = activeOptions
    .flatMap((option) => [option.price, option.childPrice])
    .filter(
      (value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0
    )
    .sort((left, right) => left - right);

  if (!values.length) {
    return { label: 'Unavailable / incomplete', mode: 'incomplete' as const };
  }

  if (values[0] === values[values.length - 1]) {
    return { label: formatCurrency(values[0], currency), mode: 'single' as const };
  }

  return {
    label: `${formatCurrency(values[0], currency)} to ${formatCurrency(values[values.length - 1], currency)}`,
    mode: 'range' as const,
  };
}

function formatUpdatedLabel(updatedAt?: string) {
  if (!updatedAt) {
    return 'Update time unavailable';
  }

  const date = new Date(updatedAt);

  if (Number.isNaN(date.getTime())) {
    return 'Update time unavailable';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatStatusLabel(status?: string | null) {
  if (!status) {
    return 'Status unavailable';
  }

  return status.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function readCatalogAdminOverrides(record: AdminGatewayTourRecord) {
  const tourContent =
    record.tourContent &&
    typeof record.tourContent === 'object' &&
    !Array.isArray(record.tourContent)
      ? (record.tourContent as Record<string, unknown>)
      : null;
  const admin =
    tourContent?.admin && typeof tourContent.admin === 'object' && !Array.isArray(tourContent.admin)
      ? (tourContent.admin as Record<string, unknown>)
      : null;
  const lifecycleOverride =
    typeof admin?.lifecycleOverride === 'string' ? admin.lifecycleOverride : '';
  const visibilityOverride =
    typeof admin?.visibilityOverride === 'string' ? admin.visibilityOverride : '';
  const trashedAt = typeof admin?.trashedAt === 'string' ? admin.trashedAt : '';

  return {
    lifecycleOverride:
      lifecycleOverride === 'draft' ||
      lifecycleOverride === 'validated' ||
      lifecycleOverride === 'published'
        ? (lifecycleOverride as TourLifecycleState)
        : null,
    visibilityOverride:
      visibilityOverride === 'visible' ||
      visibilityOverride === 'hidden' ||
      visibilityOverride === 'limited'
        ? (visibilityOverride as TourVisibility)
        : null,
    trashedAt: trashedAt.trim().length > 0 ? trashedAt : null,
  };
}

function deriveLifecycle(record: AdminGatewayTourRecord): TourLifecycleState {
  const { lifecycleOverride } = readCatalogAdminOverrides(record);
  if (lifecycleOverride) {
    return lifecycleOverride;
  }

  const status = record.status?.toLowerCase() ?? '';
  const completenessScore = record.completeness?.score ?? 0;

  if (status === 'active') {
    return completenessScore >= 90 ? 'published' : 'validated';
  }

  if (status === 'draft') {
    return 'draft';
  }

  return completenessScore >= 75 ? 'validated' : 'draft';
}

function deriveReadiness(record: AdminGatewayTourRecord): TourReadinessItem[] {
  const issues = new Set(record.completeness?.issues ?? []);

  return [
    {
      label: 'Copy',
      state: issues.has('Slug ready') || issues.has('Highlights filled') ? 'watch' : 'ready',
    },
    {
      label: 'Pricing',
      state: issues.has('Pricing mode set') ? 'watch' : 'ready',
    },
    {
      label: 'Media',
      state:
        issues.has('Main image set') || issues.has('Gallery has 5+ images') ? 'watch' : 'ready',
    },
    {
      label: 'QA',
      state:
        issues.has('Meeting points configured') || issues.has('Itinerary exists')
          ? 'watch'
          : 'ready',
    },
  ];
}

function deriveMissingIndicators(record: AdminGatewayTourRecord) {
  const issues = new Set(record.completeness?.issues ?? []);
  const indicators: string[] = [];

  if (issues.has('Main image set')) indicators.push('Missing hero media');
  if (issues.has('Itinerary exists')) indicators.push('Missing itinerary');
  if (issues.has('Highlights filled')) indicators.push('Missing highlights');
  if (issues.has('Meeting points configured')) indicators.push('Missing meeting info');
  if ((record._count?.tourOptions ?? 0) === 0) indicators.push('No default option');
  if ((record.completeness?.score ?? 0) < 75) indicators.push('Low completeness');

  return indicators;
}

function derivePublishStatus(lifecycle: TourLifecycleState) {
  switch (lifecycle) {
    case 'published':
      return 'Published';
    case 'validated':
      return 'Ready to publish';
    default:
      return 'Draft';
  }
}

function deriveChannelMappingStatus(record: AdminGatewayTourRecord) {
  if ((record.completeness?.score ?? 0) >= 90) {
    return 'Ready for mapping';
  }

  if ((record._count?.tourOptions ?? 0) > 0) {
    return 'Needs channel setup';
  }

  return 'Not mapped';
}

function deriveVisibility(lifecycle: TourLifecycleState): TourVisibility {
  if (lifecycle === 'published') return 'visible';
  if (lifecycle === 'draft') return 'hidden';
  return 'limited';
}

function derivePriceBandStale(record: AdminGatewayTourRecord) {
  const options = record.tourOptions ?? [];
  if (!options.length) return false;
  return options.some((option) => (option.status ?? '').toLowerCase() === 'draft');
}

function deriveMediaHealth(record: AdminGatewayTourRecord): {
  health: MediaHealthState;
  hint: string;
} {
  const issues = new Set(record.completeness?.issues ?? []);
  const hasMissingHero = issues.has('Main image set');
  const hasGalleryIssue = issues.has('Gallery has 5+ images');
  const altTextMissing = false; // not tracked in current completeness model

  if (hasMissingHero) {
    return { health: 'issue', hint: 'Missing hero image' };
  }

  if (hasGalleryIssue || altTextMissing) {
    return {
      health: 'warning',
      hint: hasGalleryIssue ? 'Gallery needs more images' : 'Missing alt text',
    };
  }

  if (!record.mainImage) {
    return { health: 'issue', hint: 'No hero image set' };
  }

  return { health: 'healthy', hint: 'Media looks good' };
}

function deriveBadges(record: AdminGatewayTourRecord): string[] {
  const badges: string[] = [];

  if (record.completeness && record.completeness.score >= 95 && record.status === 'active') {
    badges.push('Best seller');
  }

  if (
    record.pricingType === 'per_person' &&
    record._count?.bookings &&
    record._count.bookings > 20
  ) {
    badges.push('Top rated');
  }

  return badges;
}

function deriveNetRevenue(record: AdminGatewayTourRecord): string {
  const raw = (record as unknown as { netRevenue?: unknown }).netRevenue;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(raw);
  }

  return 'Unavailable';
}

function deriveLastPublishedLabel(
  lifecycle: TourLifecycleState,
  updatedAt?: string
): string | null {
  if (lifecycle !== 'published') return null;
  if (!updatedAt) return 'Published';

  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return 'Published';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function deriveNextAction(record: AdminGatewayTourRecord, lifecycle: TourLifecycleState) {
  const issues = record.completeness?.issues ?? [];

  if (lifecycle === 'draft') {
    return issues.length
      ? `Finish ${issues[0].toLowerCase()} to move this record into validation.`
      : 'Complete the missing content checks before validation.';
  }

  if (lifecycle === 'published') {
    return 'Monitor the live record and protect its storefront quality bar.';
  }

  return 'Review the latest option package and publish when ready.';
}

function mapGatewayTour(record: AdminGatewayTourRecord): SuperAdminTourRecord {
  const lifecycle = deriveLifecycle(record);
  const { visibilityOverride, trashedAt } = readCatalogAdminOverrides(record);
  const hasScheduledRelease = releaseQueue.some((item) => item.title === record.title);
  const { health: mediaHealth, hint: mediaHealthHint } = deriveMediaHealth(record);
  const priceBand = formatPriceBand(record);
  const catalogStatus = record.status ?? 'unknown';
  const isLegacyArchived =
    catalogStatus.toLowerCase() === 'inactive' && visibilityOverride !== 'hidden';

  return {
    id: record.id,
    title: record.title,
    catalogStatus,
    isTrashed: Boolean(trashedAt) || isLegacyArchived,
    city: record.location?.name ?? 'Unassigned location',
    category: record.category?.name ?? 'Uncategorized',
    updatedAt: record.updatedAt ?? null,
    updatedLabel: formatUpdatedLabel(record.updatedAt),
    optionsCount: record._count?.tourOptions ?? 0,
    lifecycle,
    readinessScore: record.completeness?.score ?? 0,
    priceBand: priceBand.label,
    priceBandMode: priceBand.mode,
    priceBandStale: derivePriceBandStale(record),
    statusLabel: formatStatusLabel(record.status),
    publishStatus: derivePublishStatus(lifecycle),
    channelMappingStatus: deriveChannelMappingStatus(record),
    ownerLabel: 'Unassigned',
    bookingsCount: record._count?.bookings ?? 0,
    wishlistCount: record._count?.wishlist ?? 0,
    nextAction: deriveNextAction(record, lifecycle),
    highlights:
      record.highlights && record.highlights.length
        ? record.highlights.slice(0, 3)
        : ['Category assigned', 'Completeness tracked', 'Ready for structured review'],
    readiness: deriveReadiness(record),
    missingIndicators: deriveMissingIndicators(record),
    hasScheduledRelease,
    hasUnpublishedChanges: lifecycle !== 'published',
    visibility: visibilityOverride ?? deriveVisibility(lifecycle),
    mediaHealth,
    mediaHealthHint,
    badges: deriveBadges(record),
    netRevenue: deriveNetRevenue(record),
    lastPublishedDate: lifecycle === 'published' ? (record.updatedAt ?? null) : null,
    lastPublishedLabel: deriveLastPublishedLabel(lifecycle, record.updatedAt),
  };
}

function formatRelativeTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unknown time';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60000));

  if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays} days ago`;
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item) => item.length > 0)
    : [];
}

function mapAuditSurface(log: AdminGatewayAuditLogRecord) {
  const source = log.sourceTag?.toLowerCase();
  if (source === 'catalog') return 'Catalog';
  if (source === 'media') return 'Media';
  if (source === 'operations') return 'Operations';
  if (source === 'system') return 'System';
  if (source === 'reputation') return 'Reviews';
  if (source === 'editorial') return 'Editorial';
  return 'Governance';
}

function formatAuditAction(action: string) {
  return action
    .toLowerCase()
    .split('_')
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}

function mapAuditEvent(log: AdminGatewayAuditLogRecord): AuditFeedItem {
  const metadata = asRecord(log.metadata);
  const summary = asRecord(metadata?.summary);

  return {
    id: log.id,
    actor: log.userEmail || 'SeaLand staff',
    action: formatAuditAction(log.action),
    target: `${log.targetType} ${log.targetId}`,
    timestamp: formatRelativeTimestamp(log.createdAt),
    createdAt: log.createdAt,
    surface: mapAuditSurface(log),
    targetType: log.targetType,
    targetId: log.targetId,
    before: metadata?.before,
    after: metadata?.after,
    changedFields: asStringList(summary?.changedFields),
    summary,
  };
}

function mapVersionQueueItem(version: AdminGatewayCatalogVersionRecord): ReleaseQueueItem {
  const snapshot = version.snapshot ?? {};
  const changedFields = Array.isArray(version.diffSummary?.changedFields)
    ? version.diffSummary.changedFields
    : [];
  const title =
    typeof snapshot.title === 'string' && snapshot.title.trim().length > 0
      ? snapshot.title
      : `${version.entityType} ${version.entityId}`;

  const scheduledAt =
    version.scheduledFor && !Number.isNaN(new Date(version.scheduledFor).getTime())
      ? new Intl.DateTimeFormat('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(version.scheduledFor))
      : formatRelativeTimestamp(version.createdAt);

  return {
    id: version.id,
    title,
    entity:
      version.parentEntityType && version.parentEntityId
        ? `${version.entityType} in ${version.parentEntityType}`
        : version.entityType,
    owner: version.createdByEmail || 'SeaLand staff',
    window: version.status === 'scheduled' ? scheduledAt : `Recorded ${scheduledAt}`,
    state:
      version.status === 'scheduled'
        ? 'scheduled'
        : version.status === 'published'
          ? 'ready'
          : 'review',
    note: version.changeNote || changedFields.slice(0, 3).join(', ') || 'Catalog version recorded.',
  };
}

function mapReleaseQueueItem(release: {
  id: string;
  entityType: string;
  entityId: string;
  sourceVersionId?: string | null;
  status: string;
  changeNote?: string | null;
  scheduledFor?: string | null;
  createdAt: string;
  requestedByEmail?: string | null;
}): ReleaseQueueItem {
  const scheduledAt =
    release.scheduledFor && !Number.isNaN(new Date(release.scheduledFor).getTime())
      ? new Intl.DateTimeFormat('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(release.scheduledFor))
      : formatRelativeTimestamp(release.createdAt);

  return {
    id: release.sourceVersionId || release.id,
    title: `${release.entityType} ${release.entityId}`,
    entity: release.entityType,
    owner: release.requestedByEmail || 'SeaLand staff',
    window: release.status === 'scheduled' ? scheduledAt : `Recorded ${scheduledAt}`,
    state:
      release.status === 'scheduled'
        ? 'scheduled'
        : release.status === 'published'
          ? 'ready'
          : 'review',
    note: release.changeNote || `Release status is ${release.status}.`,
  };
}

export async function listSuperAdminTours() {
  const firstPage = await fetchAdminGateway<AdminGatewayToursResponse>(
    '/api/admin/tours?limit=100&page=1'
  );
  const firstBatch = firstPage.tours.map(mapGatewayTour);
  const totalPages = firstPage.pagination?.totalPages ?? 1;

  if (totalPages <= 1) {
    return firstBatch;
  }

  const remainingPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      fetchAdminGateway<AdminGatewayToursResponse>(`/api/admin/tours?limit=100&page=${index + 2}`)
    )
  );

  return [...firstBatch, ...remainingPages.flatMap((page) => page.tours.map(mapGatewayTour))];
}

export async function listSuperAdminAuditFeed(limit = 12) {
  const response = await fetchAdminGateway<AdminGatewayAuditLogsResponse>(
    `/api/admin/audit-logs?limit=${limit}&page=1`
  );

  return response.data.map(mapAuditEvent);
}

export async function listSuperAdminReleaseQueue(limit = 12) {
  const releaseResponse = await fetchAdminGateway<{
    releases: Array<{
      id: string;
      entityType: string;
      entityId: string;
      sourceVersionId?: string | null;
      status: string;
      changeNote?: string | null;
      scheduledFor?: string | null;
      createdAt: string;
      requestedByEmail?: string | null;
    }>;
  }>(`/api/admin/catalog/releases?entityType=Tour&limit=${limit}`);

  const releases = releaseResponse.releases.filter((release) =>
    ['in_review', 'approved', 'scheduled', 'published'].includes(release.status)
  );

  if (releases.length) {
    return releases.map(mapReleaseQueueItem);
  }

  const versionResponse = await fetchAdminGateway<AdminGatewayCatalogVersionsResponse>(
    `/api/admin/catalog/versions?entityType=Tour&limit=${limit}`
  );

  return versionResponse.versions
    .filter((version) =>
      ['in_review', 'approved', 'scheduled', 'published'].includes(version.status)
    )
    .map(mapVersionQueueItem);
}

export const releaseQueue: readonly ReleaseQueueItem[] = [
  {
    id: 'release-1',
    title: 'Bosphorus Dawn Yacht',
    entity: 'Tour + options',
    owner: 'Aylin Kaya',
    window: 'Today, 16:00',
    state: 'ready',
    note: 'Waiting for final super-admin approval.',
  },
  {
    id: 'release-2',
    title: 'Sunset Skyline Helicopter',
    entity: 'Pricing + media update',
    owner: 'Ece Yildiz',
    window: 'Tomorrow, 11:30',
    state: 'scheduled',
    note: 'Homepage merchandising slot already reserved.',
  },
  {
    id: 'release-3',
    title: 'Ottoman Terrace Dinner',
    entity: 'Tour draft',
    owner: 'Selim Aras',
    window: 'Needs copy review',
    state: 'review',
    note: 'Policy section still incomplete for publish-safe launch.',
  },
] as const;

export const auditFeed: readonly AuditFeedItem[] = [
  {
    id: 'audit-1',
    actor: 'Aylin Kaya',
    action: 'Validated Release Package',
    target: 'Bosphorus Dawn Yacht',
    timestamp: '5 minutes ago',
    createdAt: '2026-04-13T10:05:00.000Z',
    surface: 'Catalog',
  },
  {
    id: 'audit-2',
    actor: 'Mina Demir',
    action: 'Blocked Launch',
    target: 'Princes Islands Private RIB',
    timestamp: '19 minutes ago',
    createdAt: '2026-04-13T09:51:00.000Z',
    surface: 'QA',
  },
  {
    id: 'audit-3',
    actor: 'SeaLand Control',
    action: 'Published Homepage Placement',
    target: 'Sunset Skyline Helicopter',
    timestamp: '43 minutes ago',
    createdAt: '2026-04-13T09:27:00.000Z',
    surface: 'Merchandising',
  },
  {
    id: 'audit-4',
    actor: 'Deniz Er',
    action: 'Reordered Gallery',
    target: 'Old City Photo Walk',
    timestamp: '2 hours ago',
    createdAt: '2026-04-13T08:10:00.000Z',
    surface: 'Media',
  },
] as const;

export const catalogLanes = [
  {
    title: 'Tours',
    description: 'Architect the sellable experience, publish state, and readiness rules.',
    href: '/tours',
  },
  {
    title: 'Options and Pricing',
    description: 'Keep option design first-class, margin-safe, and ready for publish workflows.',
    href: '/catalog/options',
  },
  {
    title: 'Media and Homepage',
    description:
      'Control visuals, ranking, and discovery placement without touching operations pages.',
    href: '/homepage',
  },
] as const;
