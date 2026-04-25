export interface AdminModuleDescriptor {
  id: string;
  label: string;
  description: string;
  href?: string;
}

export const superAdminModules: readonly AdminModuleDescriptor[] = [
  {
    id: 'catalog',
    label: 'Catalog Design',
    description: 'Define tours, options, content structure, and readiness rules.',
    href: '/catalog',
  },
  {
    id: 'pricing',
    label: 'Pricing Control',
    description: 'Manage pricing logic, margin policy, and release-safe overrides.',
    href: '/pricing-inventory/pricing-rules',
  },
  {
    id: 'merchandising',
    label: 'Homepage',
    description: 'Control homepage blocks, discovery placement, publishing, and preview strategy.',
    href: '/homepage',
  },
  {
    id: 'release',
    label: 'Release Management',
    description: 'Coordinate validation, preview, publish, rollback, and audit history.',
    href: '/governance/releases',
  },
  {
    id: 'governance',
    label: 'Governance',
    description: 'Own permissions, approvals, environment controls, and QA accountability.',
    href: '/governance/audit',
  },
] as const;

export interface SuperAdminRouteDescriptor {
  href: string;
  label: string;
  description: string;
  group:
    | 'workspace'
    | 'catalog'
    | 'content'
    | 'merchandising'
    | 'pricing'
    | 'governance'
    | 'settings';
  match: 'exact' | 'prefix';
  status: 'ready' | 'scaffold';
  allowedRoles?: readonly string[];
}

export const superAdminRouteInventory: readonly SuperAdminRouteDescriptor[] = [
  {
    href: '/overview',
    label: 'Overview',
    description: 'Control posture and release focus',
    group: 'workspace',
    match: 'exact',
    status: 'ready',
  },
  {
    href: '/catalog/tours',
    label: 'Tours',
    description: 'Operate the tour catalog workspace',
    group: 'catalog',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/catalog/options',
    label: 'Options',
    description: 'Treat sellable variants as first-class products',
    group: 'catalog',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/catalog/categories',
    label: 'Categories',
    description: 'Taxonomy governance and category structure',
    group: 'catalog',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/catalog/destinations',
    label: 'Destinations',
    description: 'Discovery destination ordering and metadata',
    group: 'catalog',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/catalog/locations',
    label: 'Locations',
    description: 'Meeting, pickup, and map master data',
    group: 'catalog',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/content-media/library',
    label: 'Media Library',
    description: 'Shared upload, asset, and usage control',
    group: 'content',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/content-media/reviews',
    label: 'Reviews',
    description: 'Curate visible review and proof inventory',
    group: 'content',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/homepage',
    label: 'Homepage',
    description: 'Operate homepage draft, publish, and rollback',
    group: 'merchandising',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/merchandising/collections',
    label: 'Collections',
    description: 'Curated collections and badge orchestration',
    group: 'merchandising',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/pricing-inventory/pricing-rules',
    label: 'Pricing Rules',
    description: 'Price policy and margin-safe overrides',
    group: 'pricing',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/pricing-inventory/availability',
    label: 'Availability',
    description: 'Slot and inventory control surfaces',
    group: 'pricing',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/governance/releases',
    label: 'Releases',
    description: 'Draft, validate, publish, rollback',
    group: 'governance',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/governance/audit',
    label: 'Audit',
    description: 'Review system activity and approvals',
    group: 'governance',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/governance/roles',
    label: 'Roles',
    description: 'Permissions and role governance',
    group: 'governance',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/governance/feature-flags',
    label: 'Feature Flags',
    description: 'Strategic feature rollout controls',
    group: 'governance',
    match: 'prefix',
    status: 'ready',
  },
  {
    href: '/settings',
    label: 'Settings',
    description: 'Platform configuration and environment guardrails',
    group: 'settings',
    match: 'prefix',
    status: 'ready',
  },
] as const;

export interface SuperAdminNavItem {
  href: string;
  label: string;
  description: string;
  match: 'exact' | 'prefix';
  status: 'ready' | 'scaffold';
}

export interface SuperAdminNavGroup {
  title: string;
  items: readonly SuperAdminNavItem[];
}

export const superAdminNavigation: readonly SuperAdminNavGroup[] = [
  {
    title: 'Workspace',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'workspace')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Catalog',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'catalog')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Content & Media',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'content')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Merchandising',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'merchandising')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Pricing & Inventory',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'pricing')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Governance',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'governance')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
  {
    title: 'Platform',
    items: superAdminRouteInventory
      .filter((route) => route.group === 'settings')
      .map((route) => ({
        href: route.href,
        label: route.label,
        description: route.description,
        match: route.match,
        status: route.status,
      })),
  },
] as const;

export interface SuperAdminQuickCreateItem {
  href: string;
  label: string;
  description: string;
}

export const superAdminQuickCreateItems: readonly SuperAdminQuickCreateItem[] = [
  {
    href: '/catalog/tours/new',
    label: 'New tour',
    description: 'Create a new draft tour in the control plane.',
  },
  {
    href: '/catalog/tours',
    label: 'Review tours',
    description: 'Open the tour catalog with strategic filters.',
  },
  {
    href: '/catalog/options',
    label: 'Manage options',
    description: 'Audit and edit sellable options by tour.',
  },
  {
    href: '/homepage',
    label: 'Homepage draft',
    description: 'Open homepage controls and publish posture.',
  },
] as const;

export interface AdminGatewayPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface StaffAuthUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: string;
  referralCode?: string | null;
  emailVerified?: string | null;
  isGuest?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffAuthResponse {
  user: StaffAuthUser;
  token?: string;
}

export interface AdminGatewayCategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface AdminGatewayLocationRef {
  id: string;
  name: string;
  slug: string;
  country: string | null;
}

export interface AdminGatewayTourCounts {
  bookings?: number;
  reviews?: number;
  wishlist?: number;
  tourOptions?: number;
}

export interface AdminGatewayTourOptionRecord {
  id: string;
  title?: string | null;
  status?: string | null;
  price?: number | null;
  childPrice?: number | null;
  currency?: string | null;
  originalPrice?: number | null;
  pricingType?: string | null;
  updatedAt?: string;
}

export interface AdminGatewayTourCompleteness {
  score: number;
  issues: string[];
}

export interface AdminGatewayTourRecord {
  id: string;
  title: string;
  slug?: string | null;
  status?: string | null;
  tourContent?: unknown;
  currency?: string | null;
  price?: number | null;
  adultPrice?: number | null;
  childPrice?: number | null;
  pricingType?: string | null;
  mainImage?: string | null;
  gallery?: string[] | null;
  highlights?: string[] | null;
  includes?: string[] | null;
  meetingInfo?: unknown;
  itinerary?: unknown;
  updatedAt?: string;
  createdAt?: string;
  category?: AdminGatewayCategoryRef | null;
  location?: AdminGatewayLocationRef | null;
  _count?: AdminGatewayTourCounts;
  completeness?: AdminGatewayTourCompleteness;
  tourOptions?: AdminGatewayTourOptionRecord[] | null;
}

export interface AdminGatewayToursResponse {
  tours: AdminGatewayTourRecord[];
  pagination?: AdminGatewayPagination;
}

export interface AdminGatewayCatalogVersionRecord {
  id: string;
  entityType: string;
  entityId: string;
  parentEntityType?: string | null;
  parentEntityId?: string | null;
  versionNumber: number;
  status: string;
  snapshot: Record<string, unknown>;
  diffSummary?: Record<string, unknown> | null;
  changeNote?: string | null;
  createdById?: string | null;
  createdByEmail?: string | null;
  publishedAt?: string | null;
  scheduledFor?: string | null;
  rolledBackFromVersion?: string | null;
  createdAt: string;
}

export interface AdminGatewayCatalogVersionsResponse {
  versions: AdminGatewayCatalogVersionRecord[];
  latestVersion?: AdminGatewayCatalogVersionRecord | null;
}

export interface AdminGatewayAuditLogRecord {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: unknown;
  ip?: string | null;
  sourceTag?: string;
  requestId?: string;
  createdAt: string;
}

export interface AdminGatewayAuditLogsResponse {
  data: AdminGatewayAuditLogRecord[];
  pagination?: AdminGatewayPagination;
}

export interface AdminGatewayErrorResponse {
  error: string;
}

export interface AdminHomepageHeroConfig {
  title: string;
  subtitle: string;
  imageMode: 'category' | 'custom' | 'video';
  galleryCategory: string;
  imageUrls: string[];
  videoUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  previewState?: 'draft' | 'live';
}

export interface AdminHomepageSimilarExperienceOverride {
  tourId: string;
  includeTourIds: string[];
  excludeTourIds: string[];
}

export interface AdminHomepageSimilarExperienceRules {
  strategy: 'balanced' | 'similarity-first' | 'cross-sell';
  fallbackMode: 'top-rated' | 'most-booked' | 'manual';
  maxItems: number;
  minimumRating: number;
  priceTolerancePct: number;
  requireSameCity: boolean;
  requireSharedCategory: boolean;
  manualTourIds: string[];
  overrides: AdminHomepageSimilarExperienceOverride[];
}

export interface AdminHomepageSnapshot {
  hero: AdminHomepageHeroConfig;
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
  similarExperienceRules?: AdminHomepageSimilarExperienceRules | null;
  blocks?: Array<{
    id: string;
    type: string;
    label: string;
    isVisible: boolean;
    orderIndex: number;
    content?: Record<string, unknown> | null;
    layout?: Record<string, unknown> | null;
    state?: 'draft' | 'published';
    updatedAt?: string | null;
    updatedBy?: string | null;
  }>;
}

export interface AdminHomepageFeaturedTourRecord {
  id: string;
  title: string;
  slug?: string | null;
  mainImage?: string | null;
  price?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
  status?: string | null;
  category?: AdminGatewayCategoryRef | null;
  location?: AdminGatewayLocationRef | null;
}

export interface AdminHomepageFeaturedReviewRecord {
  id: string;
  content?: string | null;
  overallRating?: number | null;
  verified?: boolean;
  createdAt: string;
  user?: { id?: string; name?: string | null };
  tour?: { id?: string; title?: string; slug?: string | null };
  sourceLabel?: string | null;
  moderationState?: 'approved' | 'pending' | 'rejected' | 'hidden';
  photoCount?: number;
}

export interface AdminHomepageDestinationRecord {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  orderIndex?: number | null;
  isActive?: boolean;
  isTop?: boolean;
  isVisible?: boolean;
  metadata?: Record<string, unknown> | null;
}

export interface AdminHomepageDocument {
  hero: AdminHomepageHeroConfig;
  featuredTours: AdminHomepageFeaturedTourRecord[];
  featuredReviews: AdminHomepageFeaturedReviewRecord[];
  destinations: AdminHomepageDestinationRecord[];
  insights?: {
    featuredTourCount?: number;
    featuredReviewCount?: number;
    destinationCount?: number;
    visibleDestinationCount?: number;
  };
}

export interface AdminHomepageVersionRecord {
  id: string;
  versionNumber: number;
  status: string;
  publishedAt: string;
  createdAt: string;
  createdById?: string | null;
  createdByEmail?: string | null;
  rolledBackFromVersion?: string | null;
  changeSummary?: Record<string, unknown> | null;
}

export interface AdminHomepageResponse extends AdminHomepageDocument {
  live?: AdminHomepageDocument;
  draft?: AdminHomepageDocument;
  liveSnapshot?: AdminHomepageSnapshot;
  draftSnapshot?: AdminHomepageSnapshot;
  versions?: AdminHomepageVersionRecord[];
  previewUrls?: {
    live: string;
    draft: string;
  };
}

export interface AdminReviewRecord extends AdminHomepageFeaturedReviewRecord {}

export interface AdminReviewsResponse {
  reviews: AdminReviewRecord[];
  pagination?: AdminGatewayPagination;
  counts?: {
    total?: number;
    pending?: number;
    approved?: number;
    rejected?: number;
    hidden?: number;
    verified?: number;
    lowScore?: number;
  };
}
