import { fetchAdminGateway } from './admin-gateway';
import { getHomepageMerchandisingWorkspace } from './super-admin-merchandising-data';
import { listSuperAdminTours, type SuperAdminTourRecord } from './super-admin-data';

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  description?: string | null;
  _count?: {
    tours?: number;
  };
}

interface LocationRecord {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
  _count?: {
    tours?: number;
  };
}

interface DestinationRecord {
  id: string;
  name: string;
  image?: string | null;
  tourCount?: string | null;
  langKey?: string | null;
  orderIndex?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

interface DestinationsResponse {
  destinations: DestinationRecord[];
}

interface GalleryImageRecord {
  id: string;
  url: string;
  alt?: string | null;
  category?: string | null;
  author?: string | null;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
  uploadSource?: string | null;
  aspectRatio?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
  automation?: Record<string, unknown> | null;
  isDeleted: boolean;
  deletedAt?: string | null;
  usageCount?: number | null;
  usageReferences?: string[] | null;
  usageSurfaces?: string[] | null;
  createdAt: string;
  updatedAt: string;
}

interface GalleryResponse {
  images: GalleryImageRecord[];
}

interface AdminReviewsResponse {
  reviews: Array<{
    id: string;
    title?: string | null;
    content?: string | null;
    moderationState?: 'approved' | 'pending' | 'rejected' | 'hidden';
    overallRating?: number | null;
    verified?: boolean;
    photoCount?: number;
    sourceLabel?: string | null;
    createdAt: string;
    user?: { name?: string | null };
    tour?: { id?: string; title?: string | null };
  }>;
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

interface AdminRolesResponse {
  roles: Array<{
    role: string;
    label: string;
    description: string;
    capabilities: string[];
    memberCount: number;
    members: Array<{
      id: string;
      name?: string | null;
      email?: string | null;
      role: string;
      createdAt: string;
    }>;
  }>;
  totalStaff: number;
  adminAccessRoleCount: number;
  assignedRoleCount: number;
  recentAssignments: Array<{
    id: string;
    userEmail: string;
    metadata?: {
      before?: { role?: string };
      after?: { role?: string };
    } | null;
    createdAt: string;
  }>;
}

interface FeatureFlagStats {
  totalVisitors?: number;
  totalConversions?: number;
  conversionRate?: number;
  variants?: Array<{
    variant: string;
    visitors: number;
    conversions: number;
    conversionRate: number;
  }>;
}

interface AdminFeatureFlagRecord {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  variants: string[];
  allocation: Record<string, number>;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  updatedAt: string;
  stats?: FeatureFlagStats | null;
}

interface AdminFeatureFlagsResponse {
  flags: AdminFeatureFlagRecord[];
  counts: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
  };
}

interface AdminSettingsResponse {
  settings: Record<string, string>;
  descriptors: Record<
    string,
    {
      label: string;
      isPublic: boolean;
      source: 'database' | 'environment';
      masked?: boolean;
      envVar?: string | null;
      description: string;
      updatedAt?: string;
    }
  >;
  history: Array<{
    id: string;
    userEmail: string;
    metadata?: {
      keys?: string[];
      after?: Record<string, string>;
    } | null;
    createdAt: string;
  }>;
}

interface PricingRuleRecord {
  id: string;
  name: string;
  type: string;
  multiplier: number;
  priority: number;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  minDaysBefore?: number | null;
  maxDaysBefore?: number | null;
  minOccupancy?: number | null;
  minGroupSize?: number | null;
  maxGroupSize?: number | null;
  scope: 'global' | 'tour';
  updatedAt: string;
  tour?: {
    id: string;
    title: string;
    slug?: string | null;
    status?: string | null;
  } | null;
}

interface PricingRulesResponse {
  rules: PricingRuleRecord[];
  counts: {
    total: number;
    active: number;
    global: number;
    tourScoped: number;
    expiringSoon: number;
  };
}

interface TourAvailabilityRecord {
  date: string;
  totalSlots: number;
  bookedSlots: number;
  heldSlots: number;
  availableSlots: number;
  isBlocked: boolean;
  note?: string | null;
  status: 'available' | 'limited' | 'soldout' | 'blocked';
}

interface TourAvailabilityResponse {
  tourId: string;
  from: string;
  to: string;
  availability: TourAvailabilityRecord[];
}

function formatDateLabel(value?: string | null) {
  if (!value) {
    return 'Unknown';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDayLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(date);
}

function formatPercent(value?: number | null) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '0%';
  }

  return `${Math.round(value)}%`;
}

function toIsoDate(value: Date) {
  return value.toISOString().split('T')[0];
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : null;
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function getGalleryAutomation(image: GalleryImageRecord) {
  return asRecord(image.automation);
}

function getGalleryReview(image: GalleryImageRecord) {
  return asRecord(getGalleryAutomation(image)?.review);
}

function getGalleryWarnings(image: GalleryImageRecord) {
  const warnings = getGalleryAutomation(image)?.warnings;
  return Array.isArray(warnings)
    ? warnings.filter((value): value is string => typeof value === 'string')
    : [];
}

function getGalleryQualityScore(image: GalleryImageRecord) {
  return asNumber(getGalleryAutomation(image)?.qualityScore);
}

function getDuplicateConfidence(image: GalleryImageRecord) {
  return asString(getGalleryAutomation(image)?.duplicateConfidence);
}

function getDuplicateOfId(image: GalleryImageRecord) {
  return asString(getGalleryAutomation(image)?.duplicateOfId);
}

function getDuplicateCandidateIds(image: GalleryImageRecord) {
  const raw = getGalleryAutomation(image)?.duplicateCandidateIds;
  return Array.isArray(raw)
    ? raw.map((value) => asString(value)).filter((value): value is string => Boolean(value))
    : [];
}

function hasHeroAutomation(image: GalleryImageRecord) {
  const automation = getGalleryAutomation(image);
  if (typeof automation?.heroSuitable === 'boolean') {
    return automation.heroSuitable;
  }

  const width = image.width ?? 0;
  const height = image.height ?? 0;
  return width >= 1400 && height >= 800;
}

function hasVerticalAutomation(image: GalleryImageRecord) {
  const automation = getGalleryAutomation(image);
  if (typeof automation?.verticalSuitable === 'boolean') {
    return automation.verticalSuitable;
  }

  const width = image.width ?? 0;
  const height = image.height ?? 0;
  return width >= 800 && height >= 1400;
}

function hasDuplicateAutomation(image: GalleryImageRecord) {
  const automation = getGalleryAutomation(image);
  return Boolean(
    asString(automation?.duplicateOfId) ||
    asRecordArray(automation?.duplicateCandidateIds).length ||
    (Array.isArray(automation?.duplicateCandidateIds) &&
      automation?.duplicateCandidateIds.length > 0)
  );
}

function needsMediaReview(image: GalleryImageRecord) {
  const review = getGalleryReview(image);
  const warnings = getGalleryWarnings(image);
  const qualityScore = getGalleryQualityScore(image);

  return Boolean(
    !image.isDeleted &&
    (!asString(image.alt) ||
      !asString(review?.status) ||
      hasDuplicateAutomation(image) ||
      warnings.includes('quality-review') ||
      warnings.includes('resolution-low') ||
      warnings.includes('crop-risk-panorama') ||
      warnings.includes('crop-risk-extreme-vertical') ||
      (qualityScore !== null && qualityScore < 70))
  );
}

export async function getCategoryGovernanceData() {
  const [categories, tours] = await Promise.all([
    fetchAdminGateway<CategoryRecord[]>('/api/categories'),
    listSuperAdminTours(),
  ]);

  const uncategorizedTours = tours.filter((tour) => tour.category === 'Uncategorized');
  const emptyCategories = categories.filter((category) => (category._count?.tours ?? 0) === 0);
  const totalAssignments = categories.reduce(
    (sum, category) => sum + (category._count?.tours ?? 0),
    0
  );
  const categoriesWithUsage = categories.map((category) => ({
    ...category,
    usageReferences: tours
      .filter((tour) => tour.category.trim().toLowerCase() === category.name.trim().toLowerCase())
      .slice(0, 6)
      .map((tour) => tour.title),
  }));

  return {
    categories: categoriesWithUsage,
    summary: {
      total: categories.length,
      empty: emptyCategories.length,
      uncategorizedTours: uncategorizedTours.length,
      totalAssignments,
    },
  };
}

export async function getDestinationGovernanceData() {
  const [destinationResponse, homepageWorkspace] = await Promise.all([
    fetchAdminGateway<DestinationsResponse>('/api/destinations?page=1&limit=200'),
    getHomepageMerchandisingWorkspace(),
  ]);

  const destinations = destinationResponse.destinations;
  const orderedIds = new Set(homepageWorkspace.homepage.draftSnapshot?.destinationOrderIds ?? []);
  const visibleIds = new Set(homepageWorkspace.homepage.draftSnapshot?.visibleDestinationIds ?? []);
  const destinationsWithoutImage = destinations.filter(
    (destination) => !destination.image || destination.image.trim().length === 0
  ).length;
  const orderedList = homepageWorkspace.homepage.draftSnapshot?.destinationOrderIds ?? [];
  const enrichedDestinations = destinations.map((destination) => ({
    ...destination,
    slug:
      typeof destination.langKey === 'string' && destination.langKey.trim().length > 0
        ? destination.langKey.trim().toLowerCase()
        : destination.name.trim().toLowerCase().replace(/\s+/g, '-'),
    homepageVisible: visibleIds.has(destination.id),
    homepageOrder:
      orderedList.findIndex((entry) => entry === destination.id) >= 0
        ? orderedList.findIndex((entry) => entry === destination.id) + 1
        : null,
    usageReferences: [
      ...(visibleIds.has(destination.id) ? ['Homepage visible'] : []),
      ...(orderedIds.has(destination.id) ? ['Homepage ordered'] : []),
    ],
  }));

  return {
    destinations: enrichedDestinations,
    orderedIds,
    visibleIds,
    summary: {
      total: destinations.length,
      ordered: orderedIds.size,
      visible: visibleIds.size,
      missingImage: destinationsWithoutImage,
    },
  };
}

export async function getLocationGovernanceData() {
  const [locations, tours] = await Promise.all([
    fetchAdminGateway<LocationRecord[]>('/api/locations'),
    listSuperAdminTours(),
  ]);

  const withoutCoordinates = locations.filter(
    (location) =>
      typeof location.latitude !== 'number' ||
      typeof location.longitude !== 'number' ||
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude)
  ).length;
  const withoutTimezone = locations.filter(
    (location) => !location.timezone || location.timezone.trim().length === 0
  ).length;
  const unassignedTours = tours.filter((tour) => tour.city === 'Unassigned location').length;

  return {
    locations,
    summary: {
      total: locations.length,
      missingCoordinates: withoutCoordinates,
      missingTimezone: withoutTimezone,
      unassignedTours,
    },
  };
}

export async function getCatalogEditorReferenceData() {
  const [categories, locations] = await Promise.all([
    fetchAdminGateway<CategoryRecord[]>('/api/categories'),
    fetchAdminGateway<LocationRecord[]>('/api/locations'),
  ]);

  return {
    categories: categories
      .map((category) => ({
        id: category.id,
        name: category.name,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    locations: locations
      .map((location) => ({
        id: location.id,
        name: location.name,
        country: location.country ?? null,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

// Fix 2: accept page param so the UI can paginate beyond the 200-record window
export async function getMediaLibraryData(params?: { page?: number }) {
  const page = Math.max(1, params?.page ?? 1);
  const response = await fetchAdminGateway<GalleryResponse>(
    `/api/gallery?page=${page}&limit=200&includeDeleted=1&includeUsage=1`
  );

  const images = response.images.map((image) => {
    const review = getGalleryReview(image);
    const warnings = getGalleryWarnings(image);
    const qualityScore = getGalleryQualityScore(image);
    const heroReady = hasHeroAutomation(image);
    const verticalReady = hasVerticalAutomation(image);
    const duplicateWatch = hasDuplicateAutomation(image);
    const reviewStatus = asString(review?.status);
    const reviewNotes = asString(review?.notes);
    const reviewHeroApproved = asBoolean(review?.heroApproved) ?? false;
    const reviewVerticalApproved = asBoolean(review?.verticalApproved) ?? false;

    return {
      ...image,
      heroReady,
      verticalReady,
      duplicateWatch,
      duplicateConfidence: getDuplicateConfidence(image),
      duplicateOfId: getDuplicateOfId(image),
      duplicateCandidateIds: getDuplicateCandidateIds(image),
      automationWarnings: warnings,
      qualityScore,
      reviewStatus,
      reviewNotes,
      reviewHeroApproved,
      reviewVerticalApproved,
      needsReview: needsMediaReview(image),
      usageCount:
        typeof image.usageCount === 'number' && Number.isFinite(image.usageCount)
          ? image.usageCount
          : 0,
      usageReferences: Array.isArray(image.usageReferences)
        ? image.usageReferences.filter((entry): entry is string => typeof entry === 'string')
        : [],
      usageSurfaces: Array.isArray(image.usageSurfaces)
        ? image.usageSurfaces.filter((entry): entry is string => typeof entry === 'string')
        : [],
    };
  });
  const activeImages = images.filter((image) => !image.isDeleted);
  const deletedImages = images.filter((image) => image.isDeleted);
  const missingAlt = activeImages.filter(
    (image) => !image.alt || image.alt.trim().length === 0
  ).length;
  const heroReady = activeImages.filter((image) => image.heroReady).length;
  const verticalReady = activeImages.filter((image) => image.verticalReady).length;
  const duplicates = activeImages.filter((image) => image.duplicateWatch).length;
  const needsReviewCount = activeImages.filter((image) => image.needsReview).length;
  const qualityWatch = activeImages.filter(
    (image) =>
      image.automationWarnings.includes('quality-review') ||
      image.automationWarnings.includes('resolution-low')
  ).length;
  const inUse = activeImages.filter((image) => (image.usageCount ?? 0) > 0).length;
  const usageBySurface = new Map<string, number>();

  activeImages.forEach((image) => {
    const surfaces = image.usageSurfaces?.length ? image.usageSurfaces : [];
    surfaces.forEach((surface) => {
      usageBySurface.set(surface, (usageBySurface.get(surface) ?? 0) + 1);
    });
  });

  const categories = [...new Set(activeImages.map((image) => image.category).filter(Boolean))];

  return {
    images,
    categories,
    usageGraph: [...usageBySurface.entries()]
      .sort((left, right) => right[1] - left[1])
      .map(([surface, count]) => ({ surface, count })),
    // Fix 2: expose pagination metadata so the page can render prev/next controls
    pagination: {
      page,
      hasMore: response.images.length === 200,
    },
    summary: {
      total: images.length,
      active: activeImages.length,
      archived: deletedImages.length,
      missingAlt,
      heroReady,
      verticalReady,
      duplicates,
      needsReview: needsReviewCount,
      qualityWatch,
      inUse,
    },
  };
}

export async function getReviewsGovernanceData() {
  const response = await fetchAdminGateway<AdminReviewsResponse>(
    '/api/admin/reviews?page=1&limit=60'
  );

  return {
    reviews: response.reviews,
    counts: response.counts ?? {},
  };
}

export async function getCollectionsWorkspaceData() {
  const [homepageWorkspace, tours] = await Promise.all([
    getHomepageMerchandisingWorkspace(),
    listSuperAdminTours(),
  ]);

  const featuredTourIds = new Set(homepageWorkspace.homepage.draftSnapshot?.featuredTourIds ?? []);
  const featuredTours = tours.filter((tour) => featuredTourIds.has(tour.id));
  const highDemand = [...tours]
    .sort(
      (left, right) =>
        right.bookingsCount + right.wishlistCount - (left.bookingsCount + left.wishlistCount)
    )
    .slice(0, 5);
  const highQuality = tours
    .filter((tour) => tour.readinessScore >= 88)
    .sort((left, right) => right.readinessScore - left.readinessScore)
    .slice(0, 5);
  const watchlist = tours.filter((tour) => tour.lifecycle === 'qa-blocked').slice(0, 5);

  return {
    featuredTours,
    highDemand,
    highQuality,
    watchlist,
    featuredReviewCount: homepageWorkspace.homepage.draftSnapshot?.featuredReviewIds.length ?? 0,
  };
}

export async function getRolesGovernanceData() {
  const response = await fetchAdminGateway<AdminRolesResponse>('/api/admin/roles');

  return {
    roles: response.roles,
    totalStaff: response.totalStaff,
    adminAccessRoleCount: response.adminAccessRoleCount,
    assignedRoleCount: response.assignedRoleCount,
    recentAssignments: response.recentAssignments.map((item) => ({
      id: item.id,
      userEmail: item.userEmail,
      createdAtLabel: formatDateLabel(item.createdAt),
      roleChange: {
        before: item.metadata?.before?.role ?? 'Unknown',
        after: item.metadata?.after?.role ?? 'Unknown',
      },
    })),
  };
}

export async function getFeatureFlagGovernanceData() {
  const response = await fetchAdminGateway<AdminFeatureFlagsResponse>('/api/admin/feature-flags');

  return {
    flags: response.flags.map((flag) => ({
      ...flag,
      updatedAtLabel: formatDateLabel(flag.updatedAt),
      conversionRateLabel: formatPercent(flag.stats?.conversionRate),
    })),
    counts: response.counts,
  };
}

export async function getSettingsWorkspaceData() {
  const response = await fetchAdminGateway<AdminSettingsResponse>('/api/admin/settings');

  const rows = Object.entries(response.settings).map(([key, value]) => {
    const descriptor = response.descriptors[key];
    const isMasked = descriptor?.masked ?? false;

    return {
      key,
      label: descriptor?.label ?? key,
      description: descriptor?.description ?? 'Platform setting',
      source: descriptor?.source ?? 'database',
      envVar: descriptor?.envVar ?? null,
      isPublic: descriptor?.isPublic ?? false,
      value: isMasked && value.length > 4 ? `${value.slice(0, 2)}***${value.slice(-2)}` : value,
      updatedAt: descriptor?.updatedAt ? formatDateLabel(descriptor.updatedAt) : 'Unknown',
    };
  });

  const history = response.history.map((entry) => ({
    id: entry.id,
    actor: entry.userEmail,
    createdAtLabel: formatDateLabel(entry.createdAt),
    keySummary:
      entry.metadata?.keys && entry.metadata.keys.length
        ? entry.metadata.keys.join(', ')
        : 'Unknown keys',
  }));

  return {
    settings: rows.sort((left, right) => left.label.localeCompare(right.label)),
    history,
    summary: {
      total: rows.length,
      envBacked: rows.filter((row) => row.source === 'environment').length,
      public: rows.filter((row) => row.isPublic).length,
    },
  };
}

export async function getPricingRulesWorkspaceData(params?: {
  tourId?: string;
  query?: string;
  activeOnly?: boolean;
}) {
  const search = new URLSearchParams();
  search.set('page', '1');
  search.set('limit', '120');

  if (params?.tourId) search.set('tourId', params.tourId);
  if (params?.query) search.set('q', params.query);
  if (params?.activeOnly) search.set('active', '1');

  const response = await fetchAdminGateway<PricingRulesResponse>(
    `/api/admin/pricing-rules?${search.toString()}`
  );

  return {
    rules: response.rules.map((rule) => ({
      ...rule,
      updatedAtLabel: formatDateLabel(rule.updatedAt),
      multiplierLabel: `${rule.multiplier.toFixed(2)}x`,
    })),
    counts: response.counts,
  };
}

export async function getAvailabilityWorkspaceData(params?: { tourId?: string }) {
  const tours = await listSuperAdminTours();
  const selectedTour =
    tours.find((tour) => tour.id === params?.tourId) ??
    tours.sort((left, right) => right.bookingsCount - left.bookingsCount)[0] ??
    null;

  if (!selectedTour) {
    return null;
  }

  const from = new Date();
  const to = new Date(from);
  to.setDate(to.getDate() + 14);

  const response = await fetchAdminGateway<TourAvailabilityResponse>(
    `/api/tours/${selectedTour.id}/availability?from=${toIsoDate(from)}&to=${toIsoDate(to)}`
  );

  const statusCounts = response.availability.reduce(
    (accumulator, row) => {
      accumulator[row.status] += 1;
      return accumulator;
    },
    { available: 0, limited: 0, soldout: 0, blocked: 0 }
  );

  const upcoming = response.availability.slice(0, 14).map((row) => ({
    ...row,
    dayLabel: formatDayLabel(row.date),
    loadPct: row.totalSlots > 0 ? Math.round((row.bookedSlots / row.totalSlots) * 100) : 0,
  }));

  return {
    tours: tours.sort((left, right) => left.title.localeCompare(right.title)),
    selectedTour,
    window: {
      from: response.from,
      to: response.to,
    },
    statusCounts,
    rows: upcoming,
  };
}

export function summarizeTourSet(input: readonly SuperAdminTourRecord[]) {
  return {
    total: input.length,
    blocked: input.filter((tour) => tour.lifecycle === 'qa-blocked').length,
    scheduled: input.filter((tour) => tour.hasScheduledRelease).length,
    averageReadiness:
      input.length > 0
        ? Math.round(input.reduce((sum, tour) => sum + tour.readinessScore, 0) / input.length)
        : 0,
  };
}
