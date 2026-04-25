import { fetchAdminGateway, resolveStorefrontAssetUrl } from './admin-gateway';
import {
  AGE_RANGES_SETTING_KEY,
  PICKUP_ZONES_SETTING_KEY,
  REUSABLE_DATE_PLANS_SETTING_KEY,
  SEASON_PRESETS_SETTING_KEY,
  parseAgeRangesSetting,
  parsePickupZonesSetting,
  parseReusableDatePlansSetting,
  parseSeasonPresetsSetting,
} from './operational-master-data';
import { getHomepageMerchandisingWorkspace } from './super-admin-merchandising-data';
import { listSuperAdminTours, type SuperAdminTourRecord } from './super-admin-data';
import {
  normalizeUsersAccessAuditEntries,
  normalizeUsersAccessGatewayUsers,
  normalizeUsersAccessRoleMembers,
  type NormalizedUsersAccessAuditEntry,
} from './super-admin-users-access-utils';
import {
  FIXED_ROLES,
  getFixedRoleLabel,
  normalizeRole,
} from '@/components/shell/super-admin-route-inventory';

import type {
  SuperAdminAgeRange,
  SuperAdminPickupZone,
  SuperAdminReusableDatePlan,
  SuperAdminSeasonPreset,
} from '@sealand/validation';

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  image?: string | null;
  description?: string | null;
  isVisible?: boolean;
  orderIndex?: number | null;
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
  slug?: string | null;
  description?: string | null;
  image?: string | null;
  tourCount?: string | null;
  langKey?: string | null;
  isActive?: boolean;
  isTop?: boolean;
  metadata?: Record<string, unknown> | null;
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
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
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

interface AdminUsersResponse {
  users?: Array<{
    id: string;
    name?: string | null;
    email?: string | null;
    role: string;
    createdAt: string;
  }>;
}

function normalizeGalleryResponse(
  response: GalleryResponse | GalleryImageRecord[] | Record<string, unknown> | null | undefined
) {
  if (Array.isArray(response)) {
    return response;
  }

  if (
    response &&
    typeof response === 'object' &&
    Array.isArray((response as { images?: unknown }).images)
  ) {
    return (response as { images: GalleryImageRecord[] }).images;
  }

  return [];
}

function asTrimmedString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeRoleGroups(
  response: AdminRolesResponse | Record<string, unknown> | null | undefined
) {
  if (!response || typeof response !== 'object') {
    return [] as NonNullable<AdminRolesResponse['roles']>;
  }

  const roles = (response as { roles?: unknown }).roles;
  return Array.isArray(roles)
    ? roles.filter((item): item is NonNullable<AdminRolesResponse['roles']>[number] =>
        Boolean(item && typeof item === 'object')
      )
    : [];
}

interface AdminReviewRecord {
  id: string;
  content?: string | null;
  status?: string | null;
  moderationState?: string | null;
  overallRating?: number | null;
  verified?: boolean;
  photoCount?: number;
  sourceLabel?: string | null;
  isFeatured?: boolean;
  adminReply?: string | null;
  adminReplyDate?: string | null;
  adminName?: string | null;
  images?: string[];
  categoryRatings?: Record<string, number>;
  createdAt: string;
  updatedAt?: string;
  user?: { id?: string; name?: string | null; image?: string | null };
  tour?: { id?: string; title?: string | null; slug?: string | null };
}

interface AdminReviewsResponse {
  reviews: AdminReviewRecord[];
  counts?: {
    total?: number;
    pending?: number;
    approved?: number;
    rejected?: number;
    hidden?: number;
    verified?: number;
    lowScore?: number;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Reviews workspace types ──────────────────────────────────────────────────

export interface ReviewRecord {
  id: string;
  content: string;
  status: string;
  overallRating: number;
  verified: boolean;
  photoCount: number;
  isFeatured: boolean;
  adminReply: string | null;
  adminName: string | null;
  images: string[];
  categoryRatings: Record<string, number>;
  sourceLabel: string;
  ageLabel: string;
  createdAt: string;
  user: { id: string; name: string; image: string | null };
  tour: { id: string; title: string; slug: string };
}

export interface ReviewsWorkspace {
  reviews: ReviewRecord[];
  counts: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    hidden: number;
    verified: number;
    lowScore: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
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

export interface SuperAdminMigrationFlags {
  tourStudioPhase3Nav: boolean;
  taxonomySplitPane: boolean;
  homepagePreviewConsole: boolean;
  homepageSchedulerConsole: boolean;
  reportingOperatingReview: boolean;
}

function readBooleanFlag(value: string | undefined, fallback: boolean) {
  if (value == null) return fallback;
  const normalized = value.trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

export function resolveSuperAdminMigrationFlags(
  env: Record<string, string | undefined> = process.env
): SuperAdminMigrationFlags {
  return {
    tourStudioPhase3Nav: readBooleanFlag(env.SUPER_ADMIN_PHASE3_TOUR_STUDIO_NAV, true),
    taxonomySplitPane: readBooleanFlag(env.SUPER_ADMIN_PHASE3_TAXONOMY_SPLIT_PANE, true),
    homepagePreviewConsole: readBooleanFlag(env.SUPER_ADMIN_PHASE3_HOMEPAGE_PREVIEW, true),
    homepageSchedulerConsole: readBooleanFlag(env.SUPER_ADMIN_PHASE3_HOMEPAGE_SCHEDULER, true),
    reportingOperatingReview: readBooleanFlag(
      env.SUPER_ADMIN_PHASE3_REPORTING_OPERATING_REVIEW,
      true
    ),
  };
}

export function getSuperAdminMigrationFlags() {
  return resolveSuperAdminMigrationFlags();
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

export interface OperationalMasterData {
  pickupZones: SuperAdminPickupZone[];
  datePlans: SuperAdminReusableDatePlan[];
  ageRanges: SuperAdminAgeRange[];
  seasonPresets: SuperAdminSeasonPreset[];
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

// ─── Users & Access workspace types ──────────────────────────────────────────

export interface StaffUserRecord {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  roleLabel: string;
  status: 'active' | 'suspended';
  joinedLabel: string;
  previousRole: string | null;
}

export interface UsersAccessWorkspace {
  users: StaffUserRecord[];
  totalActive: number;
  totalSuspended: number;
  adminCount: number;
  rolesBreakdown: { role: string; label: string; count: number }[];
  recentAudit: {
    id: string;
    actorEmail: string;
    action: string;
    targetEmail: string;
    detail: string;
    when: string;
  }[];
}

interface AuditLogsResponse {
  data: Array<Record<string, unknown>>;
  pagination: {
    total: number;
    totalPages: number;
  };
}

function getRoleLabel(role: unknown): string {
  const value = asTrimmedString(role);
  if (!value) {
    return 'Unassigned';
  }

  const upper = value.toUpperCase();
  const lower = value.toLowerCase();

  if (upper === 'CUSTOMER') {
    return 'Suspended';
  }

  if (
    [
      'SUPER_ADMIN',
      'ADMIN',
      'EDITOR',
      'OPERATIONS_MANAGER',
      'SUPPORT_AGENT',
      'FINANCE_VIEWER',
      'CONTENT_MANAGER',
      'MEDIA_MANAGER',
    ].includes(upper) ||
    (FIXED_ROLES as readonly string[]).includes(lower)
  ) {
    return getFixedRoleLabel(value);
  }

  return value;
}

export async function getUsersAccessWorkspace(): Promise<UsersAccessWorkspace> {
  const [rolesResult, auditResult, usersFallbackResult] = await Promise.allSettled([
    fetchAdminGateway<AdminRolesResponse>('/api/admin/roles'),
    fetchAdminGateway<AuditLogsResponse>('/api/admin/audit-logs?targetType=User&limit=50&page=1'),
    fetchAdminGateway<AdminUsersResponse>('/api/admin/users?limit=200&page=1'),
  ]);
  const roleGroups =
    rolesResult.status === 'fulfilled' ? normalizeRoleGroups(rolesResult.value) : [];
  const auditEntries =
    auditResult.status === 'fulfilled' ? normalizeUsersAccessAuditEntries(auditResult.value) : [];
  const fallbackUsers =
    usersFallbackResult.status === 'fulfilled'
      ? normalizeUsersAccessGatewayUsers(usersFallbackResult.value)
      : [];

  // Build active staff list from roles response
  const activeStaffFromRoles: StaffUserRecord[] = roleGroups.flatMap((roleGroup) =>
    normalizeUsersAccessRoleMembers(roleGroup.members).map((member) => ({
      id: member.id,
      name: member.name ?? null,
      email: member.email ?? null,
      role: member.role,
      roleLabel: getRoleLabel(member.role),
      status: 'active' as const,
      joinedLabel: formatDateLabel(member.createdAt),
      previousRole: null,
    }))
  );
  const activeStaff: StaffUserRecord[] =
    activeStaffFromRoles.length > 0
      ? activeStaffFromRoles
      : fallbackUsers
          .filter((user) => user.role !== 'CUSTOMER')
          .map((user) => ({
            id: user.id,
            name: user.name ?? null,
            email: user.email ?? null,
            role: user.role,
            roleLabel: getRoleLabel(user.role),
            status: 'active' as const,
            joinedLabel: formatDateLabel(user.createdAt),
            previousRole: null,
          }));

  // Derive suspended users from audit log:
  // A user is suspended if the most recent UPDATE_USER_ROLE entry for them has newRole=CUSTOMER
  const roleChangeEntries = auditEntries.filter(
    (entry) => entry.action === 'UPDATE_USER_ROLE' && entry.targetId
  );

  // Map targetId → latest audit entry
  const latestByTarget = new Map<string, NormalizedUsersAccessAuditEntry>();
  for (const entry of roleChangeEntries) {
    if (!entry.targetId) continue;
    const existing = latestByTarget.get(entry.targetId);
    if (!existing || new Date(entry.createdAt) > new Date(existing.createdAt)) {
      latestByTarget.set(entry.targetId, entry);
    }
  }

  // Suspended = latest action set role to CUSTOMER, and not in active staff list
  const activeIds = new Set(activeStaff.map((u) => u.id));
  const suspendedEntries = [...latestByTarget.values()].filter(
    (entry) =>
      entry.metadata?.newRole === 'CUSTOMER' && entry.targetId && !activeIds.has(entry.targetId)
  );

  // Fetch suspended user details in parallel (capped at 10)
  const suspendedUsers: StaffUserRecord[] = [];
  if (suspendedEntries.length > 0) {
    const fetches = suspendedEntries.slice(0, 10).map(async (entry) => {
      try {
        const res = await fetchAdminGateway<{
          users: Array<{
            id: string;
            name?: string | null;
            email?: string | null;
            role: string;
            createdAt: string;
          }>;
        }>(`/api/admin/users?id=${entry.targetId}`);
        const user = normalizeUsersAccessGatewayUsers(res)[0];
        if (!user) return null;
        const previousRole =
          typeof entry.metadata?.oldRole === 'string' ? entry.metadata.oldRole : null;
        return {
          id: user.id,
          name: user.name ?? null,
          email: user.email ?? null,
          role: user.role,
          roleLabel: getRoleLabel(user.role),
          status: 'suspended' as const,
          joinedLabel: formatDateLabel(user.createdAt),
          previousRole,
        } satisfies StaffUserRecord;
      } catch {
        return null;
      }
    });
    const results = await Promise.all(fetches);
    for (const result of results) {
      if (result) suspendedUsers.push(result);
    }
  }

  const allUsers = [...activeStaff, ...suspendedUsers];
  const totalActive = activeStaff.length;
  const totalSuspended = suspendedUsers.length;
  const adminCount = activeStaff.filter(
    (user) => normalizeRole(user.role) === 'super_admin'
  ).length;

  // Roles breakdown from active staff
  const roleCountMap = new Map<string, number>();
  for (const user of activeStaff) {
    const normalizedRole = normalizeRole(user.role);
    roleCountMap.set(normalizedRole, (roleCountMap.get(normalizedRole) ?? 0) + 1);
  }
  const rolesBreakdown = [...roleCountMap.entries()].map(([role, count]) => ({
    role,
    label: getRoleLabel(role),
    count,
  }));

  // Recent audit entries for display (user-related)
  const recentAudit = auditEntries.slice(0, 20).map((entry) => {
    const metadata =
      entry.metadata && typeof entry.metadata === 'object'
        ? entry.metadata
        : ({} as Record<string, unknown>);
    let detail = entry.action.replace(/_/g, ' ').toLowerCase();
    if (entry.action === 'UPDATE_USER_ROLE') {
      const from = typeof metadata.oldRole === 'string' ? getRoleLabel(metadata.oldRole) : '?';
      const to = typeof metadata.newRole === 'string' ? getRoleLabel(metadata.newRole) : '?';
      detail = `Role changed ${from} → ${to}`;
    } else if (entry.action === 'CREATE_STAFF_USER') {
      const role = typeof metadata.role === 'string' ? getRoleLabel(metadata.role) : '';
      detail = `Created staff user${role ? ` as ${role}` : ''}`;
    }
    // Resolve target email from active users
    const targetUser = allUsers.find((u) => u.id === entry.targetId);
    return {
      id: entry.id,
      actorEmail: entry.userEmail ?? 'Unknown',
      action: entry.action,
      targetEmail: targetUser?.email ?? entry.targetId ?? 'Unknown',
      detail,
      when: formatDateLabel(entry.createdAt),
    };
  });

  return {
    users: allUsers,
    totalActive,
    totalSuspended,
    adminCount,
    rolesBreakdown,
    recentAudit,
  };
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
    isVisible: category.isVisible ?? true,
    orderIndex: category.orderIndex ?? 0,
    usageReferences: tours
      .filter((tour) => tour.category.trim().toLowerCase() === category.name.trim().toLowerCase())
      .slice(0, 6)
      .map((tour) => tour.title),
  }));

  return {
    categories: [...categoriesWithUsage].sort(
      (left, right) => (left.orderIndex ?? 0) - (right.orderIndex ?? 0)
    ),
    summary: {
      total: categories.length,
      empty: emptyCategories.length,
      uncategorizedTours: uncategorizedTours.length,
      totalAssignments,
      visible: categoriesWithUsage.filter((category) => category.isVisible).length,
      hidden: categoriesWithUsage.filter((category) => !category.isVisible).length,
      missingImage: categoriesWithUsage.filter(
        (category) => !category.image || category.image.trim().length === 0
      ).length,
    },
  };
}

export async function getDestinationGovernanceData() {
  const [destinationResponse, homepageWorkspace] = await Promise.all([
    fetchAdminGateway<DestinationsResponse>('/api/destinations?page=1&limit=200&scope=admin'),
    getHomepageMerchandisingWorkspace(),
  ]);

  const destinations = destinationResponse.destinations;
  const orderedIds = new Set(homepageWorkspace.homepage.draftSnapshot?.destinationOrderIds ?? []);
  const visibleIds = new Set(homepageWorkspace.homepage.draftSnapshot?.visibleDestinationIds ?? []);
  const liveVisibleIds = new Set(
    homepageWorkspace.homepage.liveSnapshot?.visibleDestinationIds ?? []
  );
  const destinationsWithoutImage = destinations.filter(
    (destination) => !destination.image || destination.image.trim().length === 0
  ).length;
  const orderedList = homepageWorkspace.homepage.draftSnapshot?.destinationOrderIds ?? [];
  const enrichedDestinations = destinations.map((destination) => ({
    ...destination,
    image: resolveStorefrontAssetUrl(destination.image),
    slug:
      typeof destination.slug === 'string' && destination.slug.trim().length > 0
        ? destination.slug.trim().toLowerCase()
        : typeof destination.langKey === 'string' && destination.langKey.trim().length > 0
          ? destination.langKey.trim().toLowerCase()
          : destination.name.trim().toLowerCase().replace(/\s+/g, '-'),
    isActive: destination.isActive ?? true,
    isTop: destination.isTop ?? visibleIds.has(destination.id),
    homepageVisible:
      (destination.isActive ?? true) && (destination.isTop ?? visibleIds.has(destination.id)),
    homepageDraftVisible: visibleIds.has(destination.id),
    homepageLiveVisible: liveVisibleIds.has(destination.id),
    homepageOrder:
      orderedList.findIndex((entry) => entry === destination.id) >= 0
        ? orderedList.findIndex((entry) => entry === destination.id) + 1
        : null,
    usageReferences: [
      ...((destination.isActive ?? true) ? ['Active'] : ['Inactive']),
      ...((destination.isTop ?? visibleIds.has(destination.id)) ? ['Top destination'] : []),
      ...(visibleIds.has(destination.id) ? ['Homepage draft visible'] : []),
      ...(liveVisibleIds.has(destination.id) ? ['Homepage live visible'] : []),
      ...(orderedIds.has(destination.id) ? ['Homepage ordered'] : []),
    ],
  }));

  const activeDestinations = enrichedDestinations.filter((destination) => destination.isActive);
  const topDestinations = enrichedDestinations.filter(
    (destination) => destination.isActive && destination.isTop
  );

  return {
    destinations: enrichedDestinations.sort(
      (left, right) => (left.orderIndex ?? 0) - (right.orderIndex ?? 0)
    ),
    orderedIds,
    visibleIds,
    summary: {
      total: destinations.length,
      active: activeDestinations.length,
      inactive: enrichedDestinations.length - activeDestinations.length,
      ordered: orderedIds.size,
      visible: topDestinations.length,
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
  const rawImages = normalizeGalleryResponse(response);

  const images = rawImages.map((image) => {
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
      url: resolveStorefrontAssetUrl(image.url),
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
      hasMore: rawImages.length === 200,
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

export async function getReviewsWorkspace(params?: {
  status?: string;
  tourId?: string;
  page?: number;
  q?: string;
  lowScore?: boolean;
}): Promise<ReviewsWorkspace> {
  const search = new URLSearchParams();
  search.set('page', String(params?.page ?? 1));
  search.set('limit', '30');
  if (params?.status && params.status !== 'all') search.set('status', params.status);
  if (params?.tourId && params.tourId !== 'all') search.set('tourId', params.tourId);
  if (params?.q) search.set('q', params.q);
  if (params?.lowScore) search.set('lowScore', 'true');

  const response = await fetchAdminGateway<AdminReviewsResponse>(
    `/api/admin/reviews?${search.toString()}`
  );

  const reviews: ReviewRecord[] = (response.reviews ?? []).map((r) => {
    const status = r.moderationState ?? r.status ?? 'pending';
    const createdAt = r.createdAt ?? '';
    return {
      id: r.id,
      content: r.content ?? '',
      status,
      overallRating: r.overallRating ?? 0,
      verified: r.verified ?? false,
      photoCount: r.photoCount ?? r.images?.length ?? 0,
      isFeatured: r.isFeatured ?? false,
      adminReply: r.adminReply ?? null,
      adminName: r.adminName ?? null,
      images: (r.images ?? []).map((url) => resolveStorefrontAssetUrl(url)),
      categoryRatings: r.categoryRatings ?? {},
      sourceLabel: r.sourceLabel ?? (r.verified ? 'Verified booking' : 'Internal review'),
      ageLabel: formatDateLabel(createdAt),
      createdAt,
      user: {
        id: r.user?.id ?? '',
        name: r.user?.name ?? 'Anonymous',
        image: r.user?.image ?? null,
      },
      tour: {
        id: r.tour?.id ?? '',
        title: r.tour?.title ?? 'Unknown tour',
        slug: r.tour?.slug ?? '',
      },
    };
  });

  const counts = {
    total: response.counts?.total ?? 0,
    pending: response.counts?.pending ?? 0,
    approved: response.counts?.approved ?? 0,
    rejected: response.counts?.rejected ?? 0,
    hidden: response.counts?.hidden ?? 0,
    verified: response.counts?.verified ?? 0,
    lowScore: response.counts?.lowScore ?? 0,
  };

  const pagination = response.pagination ?? {
    page: params?.page ?? 1,
    limit: 30,
    total: counts.total,
    totalPages: Math.ceil(counts.total / 30),
  };

  return { reviews, counts, pagination };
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
  const watchlist = tours
    .filter(
      (tour) =>
        tour.readinessScore < 60 ||
        tour.mediaHealth === 'issue' ||
        tour.missingIndicators.length > 1
    )
    .sort((left, right) => left.readinessScore - right.readinessScore)
    .slice(0, 5);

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

export async function getOperationalMasterData(): Promise<OperationalMasterData> {
  const response = await fetchAdminGateway<AdminSettingsResponse>('/api/admin/settings');

  return {
    pickupZones: parsePickupZonesSetting(response.settings[PICKUP_ZONES_SETTING_KEY]),
    datePlans: parseReusableDatePlansSetting(response.settings[REUSABLE_DATE_PLANS_SETTING_KEY]),
    ageRanges: parseAgeRangesSetting(response.settings[AGE_RANGES_SETTING_KEY]),
    seasonPresets: parseSeasonPresetsSetting(response.settings[SEASON_PRESETS_SETTING_KEY]),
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
    blocked: input.filter(
      (tour) =>
        tour.readinessScore < 60 ||
        tour.mediaHealth === 'issue' ||
        tour.missingIndicators.length > 1
    ).length,
    scheduled: input.filter((tour) => tour.hasScheduledRelease).length,
    averageReadiness:
      input.length > 0
        ? Math.round(input.reduce((sum, tour) => sum + tour.readinessScore, 0) / input.length)
        : 0,
  };
}
