export const catalogEntityKinds = ['tour', 'tour-option', 'media-asset', 'homepage-slot'] as const;

export type CatalogEntityKind = (typeof catalogEntityKinds)[number];

export const catalogLifecycleStates = [
  'draft',
  'in_review',
  'approved',
  'scheduled',
  'published',
  'archived',
  'qa_blocked',
] as const;

export type CatalogLifecycleState = (typeof catalogLifecycleStates)[number];

export const hiddenTourOptionStatuses = ['inactive', 'archived'] as const;

export type HiddenTourOptionStatus = (typeof hiddenTourOptionStatuses)[number];

export function normalizeTourOptionStatus(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim().toLowerCase()
    : 'active';
}

export function isHiddenTourOptionStatus(value: unknown) {
  const status = normalizeTourOptionStatus(value);
  return hiddenTourOptionStatuses.includes(status as HiddenTourOptionStatus);
}

export function isSellableTourOptionStatus(value: unknown) {
  return !isHiddenTourOptionStatus(value);
}

export function mapTourOptionStatusToLiveStatus(value: unknown): 'active' | 'inactive' {
  return isSellableTourOptionStatus(value) ? 'active' : 'inactive';
}

export const catalogSignalStates = ['ready', 'watch', 'blocked'] as const;

export type CatalogSignalState = (typeof catalogSignalStates)[number];

export interface CatalogReleaseDescriptor {
  entity: CatalogEntityKind;
  version: string;
  status: 'draft' | 'validated' | 'published';
}

export interface CatalogStatusFact {
  label: string;
  state: CatalogSignalState;
  detail?: string;
}

export interface CatalogSavedView {
  id: string;
  label: string;
  description: string;
}

export const defaultTourCatalogSavedViews: readonly CatalogSavedView[] = [
  {
    id: 'all',
    label: 'All tours',
    description: 'Complete inventory across every catalog state.',
  },
  {
    id: 'live',
    label: 'Live tours',
    description: 'Published tours currently visible on the storefront.',
  },
  {
    id: 'draft',
    label: 'Draft tours',
    description: 'Unpublished tours still in progress.',
  },
  {
    id: 'needs-attention',
    label: 'Needs attention',
    description: 'Tours with readiness gaps, media issues, or QA blocks.',
  },
  {
    id: 'media-issues',
    label: 'Media issues',
    description: 'Tours with missing hero, broken assets, or insufficient gallery.',
  },
  {
    id: 'strong-performers',
    label: 'Strong performers',
    description: 'Tours with solid booking activity and high readiness.',
  },
  {
    id: 'ready',
    label: 'Ready to release',
    description: 'High-readiness tours with clean publish posture.',
  },
  {
    id: 'missing-hero',
    label: 'Missing hero media',
    description: 'Tours that still lack a usable hero asset.',
  },
  {
    id: 'no-default-option',
    label: 'Missing default option',
    description: 'Tours whose sellable option architecture is incomplete.',
  },
  {
    id: 'unpublished',
    label: 'Unpublished changes',
    description: 'Catalog records that still need release attention.',
  },
] as const;

export const tourStudioStepDefinitions = [
  'Basics',
  'Taxonomy',
  'Media',
  'Summary & Badges',
  'Booking Basics',
  'Options',
  'Itinerary',
  'Meeting & Pickup',
  'Inclusions / Exclusions',
  'Important Info',
  'FAQs / Policies',
  'SEO / Metadata',
  'Channel Mapping',
  'Preview & QA',
  'Release',
] as const;

export const optionStudioStepDefinitions = [
  'Identity',
  'Sellable Summary',
  'Pricing',
  'Schedule & Availability',
  'Capacity Rules',
  'Languages & Guide Mode',
  'Meeting Override',
  'Add-ons & Questions',
  'Policies',
  'Preview & Release',
] as const;

export type TourStudioStepLabel = (typeof tourStudioStepDefinitions)[number];
export type OptionStudioStepLabel = (typeof optionStudioStepDefinitions)[number];

export interface ChannelMappingSnapshot {
  supplierCode?: string | null;
  gygId?: string | null;
  viatorId?: string | null;
  klookId?: string | null;
  notes?: string | null;
  syncEnabled?: boolean | null;
}

export interface ReleaseSnapshot {
  lifecycle: CatalogLifecycleState;
  owner?: string | null;
  note?: string | null;
  scheduledFor?: string | null;
  publishedAt?: string | null;
}

export interface CanonicalOptionContent {
  raw: Record<string, unknown> | null;
  identity: Record<string, unknown> | null;
  merchandising: Record<string, unknown> | null;
  pricing: Record<string, unknown> | null;
  operations: Record<string, unknown> | null;
  guestExperience: Record<string, unknown> | null;
  release: Record<string, unknown> | null;
  policyMeta: Record<string, unknown> | null;
}

export function asCatalogRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function mergeCatalogRecords(
  ...records: Array<Record<string, unknown> | null>
): Record<string, unknown> | null {
  const merged = Object.assign({}, ...records.filter(Boolean));
  return Object.keys(merged).length > 0 ? merged : null;
}

export function resolveCanonicalOptionContent(value: unknown): CanonicalOptionContent {
  const raw = asCatalogRecord(value);

  return {
    raw,
    identity: mergeCatalogRecords(asCatalogRecord(raw?.identity)),
    merchandising: mergeCatalogRecords(asCatalogRecord(raw?.merchandising)),
    pricing: mergeCatalogRecords(asCatalogRecord(raw?.pricing)),
    operations: mergeCatalogRecords(asCatalogRecord(raw?.operations)),
    guestExperience: mergeCatalogRecords(asCatalogRecord(raw?.guestExperience)),
    release: mergeCatalogRecords(asCatalogRecord(raw?.release)),
    policyMeta: mergeCatalogRecords(asCatalogRecord(raw?.policy)),
  };
}
