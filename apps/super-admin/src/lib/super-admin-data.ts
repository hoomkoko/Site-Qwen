import type { AdminGatewayTourRecord, AdminGatewayToursResponse } from '@sealand/admin-sdk';

import { fetchAdminGateway } from './admin-gateway';

export type TourLifecycleState = 'draft' | 'validated' | 'published' | 'qa-blocked';
export type ReadinessState = 'ready' | 'watch' | 'blocked';

export interface TourReadinessItem {
  label: string;
  state: ReadinessState;
}

export interface SuperAdminTourRecord {
  id: string;
  title: string;
  city: string;
  category: string;
  updatedLabel: string;
  optionsCount: number;
  lifecycle: TourLifecycleState;
  readinessScore: number;
  priceBand: string;
  statusLabel: string;
  bookingsCount: number;
  wishlistCount: number;
  nextAction: string;
  highlights: string[];
  readiness: TourReadinessItem[];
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
  surface: string;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPriceBand(record: AdminGatewayTourRecord) {
  const values = [record.price, record.adultPrice, record.childPrice]
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    .sort((left, right) => left - right);

  if (!values.length) {
    return 'Pricing needs review';
  }

  if (values[0] === values[values.length - 1]) {
    return formatCurrency(values[0]);
  }

  return `${formatCurrency(values[0])} to ${formatCurrency(values[values.length - 1])}`;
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

function deriveLifecycle(record: AdminGatewayTourRecord): TourLifecycleState {
  const status = record.status?.toLowerCase() ?? '';
  const completenessScore = record.completeness?.score ?? 0;
  const issues = new Set(record.completeness?.issues ?? []);

  if (issues.has('Meeting points configured') || issues.has('Pricing mode set')) {
    return 'qa-blocked';
  }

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
      state: issues.has('Pricing mode set') ? 'blocked' : 'ready',
    },
    {
      label: 'Media',
      state:
        issues.has('Main image set') || issues.has('Gallery has 5+ images') ? 'blocked' : 'ready',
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

function deriveNextAction(record: AdminGatewayTourRecord, lifecycle: TourLifecycleState) {
  const issues = record.completeness?.issues ?? [];

  if (lifecycle === 'qa-blocked') {
    const issueSummary = issues.slice(0, 2).join(' and ').toLowerCase();
    return `Resolve ${issueSummary || 'the blocking checks'} before release review.`;
  }

  if (lifecycle === 'draft') {
    return issues.length
      ? `Finish ${issues[0].toLowerCase()} to move this record into validation.`
      : 'Complete the missing content checks before validation.';
  }

  if (lifecycle === 'published') {
    return 'Monitor the live record and protect its storefront quality bar.';
  }

  return 'Review the validation package and prepare the publish decision.';
}

function mapGatewayTour(record: AdminGatewayTourRecord): SuperAdminTourRecord {
  const lifecycle = deriveLifecycle(record);

  return {
    id: record.id,
    title: record.title,
    city: record.location?.name ?? 'Unassigned location',
    category: record.category?.name ?? 'Uncategorized',
    updatedLabel: formatUpdatedLabel(record.updatedAt),
    optionsCount: record._count?.tourOptions ?? 0,
    lifecycle,
    readinessScore: record.completeness?.score ?? 0,
    priceBand: formatPriceBand(record),
    statusLabel: formatStatusLabel(record.status),
    bookingsCount: record._count?.bookings ?? 0,
    wishlistCount: record._count?.wishlist ?? 0,
    nextAction: deriveNextAction(record, lifecycle),
    highlights:
      record.highlights && record.highlights.length
        ? record.highlights.slice(0, 3)
        : ['Category assigned', 'Completeness tracked', 'Ready for structured review'],
    readiness: deriveReadiness(record),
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
    action: 'validated release package',
    target: 'Bosphorus Dawn Yacht',
    timestamp: '5 minutes ago',
    surface: 'Catalog',
  },
  {
    id: 'audit-2',
    actor: 'Mina Demir',
    action: 'blocked launch',
    target: 'Princes Islands Private RIB',
    timestamp: '19 minutes ago',
    surface: 'QA',
  },
  {
    id: 'audit-3',
    actor: 'SeaLand Control',
    action: 'published homepage placement',
    target: 'Sunset Skyline Helicopter',
    timestamp: '43 minutes ago',
    surface: 'Merchandising',
  },
  {
    id: 'audit-4',
    actor: 'Deniz Er',
    action: 'reordered gallery',
    target: 'Old City Photo Walk',
    timestamp: '2 hours ago',
    surface: 'Media',
  },
] as const;

export const catalogLanes = [
  {
    title: 'Tours',
    description: 'Architect the sellable experience, release state, and readiness rules.',
    href: '/catalog/tours',
  },
  {
    title: 'Options and Pricing',
    description: 'Keep option design first-class, margin-safe, and ready for publish workflows.',
    href: '/releases',
  },
  {
    title: 'Media and Merchandising',
    description:
      'Control visuals, ranking, and discovery placement without touching operations pages.',
    href: '/audit',
  },
] as const;
