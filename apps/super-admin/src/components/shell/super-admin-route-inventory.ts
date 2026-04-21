export const FIXED_ROLES = [
  'super_admin',
  'catalog_manager',
  'media_manager',
  'booking_operations',
  'finance_reporting',
  'support_content',
] as const;

export type StaffRole = (typeof FIXED_ROLES)[number];
export type SuperAdminSurfaceId =
  | 'dashboard'
  | 'tours'
  | 'homepage'
  | 'media'
  | 'taxonomy'
  | 'bookings'
  | 'reporting'
  | 'users'
  | 'reviews'
  | 'settings';

const LEGACY_ROLE_MAP: Record<string, StaffRole> = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'super_admin',
  EDITOR: 'catalog_manager',
  CONTENT_MANAGER: 'catalog_manager',
  MEDIA_MANAGER: 'media_manager',
  OPERATIONS_MANAGER: 'booking_operations',
  FINANCE_VIEWER: 'finance_reporting',
  SUPPORT_AGENT: 'support_content',
};

export const FIXED_ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: 'Super Admin',
  catalog_manager: 'Catalog Manager',
  media_manager: 'Media Manager',
  booking_operations: 'Booking Operations',
  finance_reporting: 'Finance / Reporting',
  support_content: 'Support / Content Assistant',
};

const ROLE_ACCESS: Record<SuperAdminSurfaceId, readonly StaffRole[]> = {
  dashboard: [
    'super_admin',
    'catalog_manager',
    'media_manager',
    'booking_operations',
    'finance_reporting',
    'support_content',
  ],
  tours: ['super_admin', 'catalog_manager', 'support_content'],
  homepage: ['super_admin', 'catalog_manager'],
  media: ['super_admin', 'media_manager', 'catalog_manager'],
  taxonomy: ['super_admin', 'catalog_manager'],
  bookings: ['super_admin', 'booking_operations', 'support_content', 'finance_reporting'],
  reporting: ['super_admin', 'finance_reporting'],
  users: ['super_admin'],
  reviews: ['super_admin', 'catalog_manager', 'support_content'],
  settings: ['super_admin'],
};

export function normalizeRole(role: string): StaffRole {
  const upper = role.trim().toUpperCase();
  if (LEGACY_ROLE_MAP[upper]) {
    return LEGACY_ROLE_MAP[upper];
  }

  const lower = role.trim().toLowerCase();

  if (lower === 'admin' || lower === 'super_admin') return 'super_admin';
  if ((FIXED_ROLES as readonly string[]).includes(lower)) return lower as StaffRole;

  return 'support_content';
}

export function canAccessSurface(surfaceId: SuperAdminSurfaceId, role: string): boolean {
  const allowed = ROLE_ACCESS[surfaceId];
  const normalized = normalizeRole(role);
  return (allowed as readonly string[]).includes(normalized);
}

export function navGroupVisibleForRole(groupId: string, role: string): boolean {
  return groupId in ROLE_ACCESS ? canAccessSurface(groupId as SuperAdminSurfaceId, role) : false;
}

export function getFixedRoleLabel(role: string): string {
  return FIXED_ROLE_LABELS[normalizeRole(role)];
}

export interface SuperAdminNavItem {
  href: string;
  pathname: string;
  label: string;
  description: string;
  shortcut?: string;
  primary?: boolean;
}

export interface SuperAdminNavGroup {
  id: string;
  label: string;
  icon: string;
  children: SuperAdminNavItem[];
}

export interface SuperAdminRouteDescriptor extends SuperAdminNavItem {
  id: string;
  surface: SuperAdminSurfaceId;
  groupId: string;
  groupLabel: string;
  icon: string;
}

export interface SuperAdminBreadcrumbItem {
  href: string;
  label: string;
}

export interface SuperAdminShortcutHelpItem {
  shortcut: string;
  label: string;
  description: string;
  href?: string;
}

export const SUPER_ADMIN_ROUTE_INVENTORY: readonly SuperAdminRouteDescriptor[] = [
  {
    id: 'dashboard-home',
    surface: 'dashboard',
    groupId: 'dashboard',
    groupLabel: 'Dashboard',
    icon: 'DS',
    href: '/dashboard',
    pathname: '/dashboard',
    label: 'Dashboard',
    description: 'Operational overview - bookings, revenue, pending tasks',
    shortcut: 'G O',
    primary: true,
  },
  {
    id: 'tours-list',
    surface: 'tours',
    groupId: 'tours',
    groupLabel: 'Tours',
    icon: 'TR',
    href: '/tours',
    pathname: '/tours',
    label: 'All Tours',
    description: 'Tour catalog - manage lifecycle, pricing, and readiness',
    shortcut: 'G T',
    primary: true,
  },
  {
    id: 'tours-new',
    surface: 'tours',
    groupId: 'tours',
    groupLabel: 'Tours',
    icon: 'TR',
    href: '/tours/new',
    pathname: '/tours/new',
    label: 'New Tour',
    description: 'Create a draft tour shell and jump into the first option flow',
    shortcut: 'N T',
  },
  {
    id: 'homepage-editor',
    surface: 'homepage',
    groupId: 'homepage',
    groupLabel: 'Homepage',
    icon: 'HP',
    href: '/homepage',
    pathname: '/homepage',
    label: 'Homepage Editor',
    description: 'Edit blocks, featured tours, hero, and homepage sections',
    shortcut: 'G H',
    primary: true,
  },
  {
    id: 'media-library',
    surface: 'media',
    groupId: 'media',
    groupLabel: 'Media Library',
    icon: 'ML',
    href: '/media',
    pathname: '/media',
    label: 'Media Library',
    description: 'Upload, organize, crop, and manage all media assets',
    shortcut: 'G M',
    primary: true,
  },
  {
    id: 'taxonomy-home',
    surface: 'taxonomy',
    groupId: 'taxonomy',
    groupLabel: 'Categories & Destinations',
    icon: 'TX',
    href: '/taxonomy',
    pathname: '/taxonomy',
    label: 'Taxonomy',
    description: 'Manage storefront categories, mapping, visibility, and shared media',
    shortcut: 'G C',
    primary: true,
  },
  {
    id: 'taxonomy-destinations',
    surface: 'taxonomy',
    groupId: 'taxonomy',
    groupLabel: 'Categories & Destinations',
    icon: 'TX',
    href: '/taxonomy/destinations',
    pathname: '/taxonomy/destinations',
    label: 'Destinations',
    description: 'Manage homepage destinations, ordering, visibility, and imagery',
  },
  {
    id: 'bookings-home',
    surface: 'bookings',
    groupId: 'bookings',
    groupLabel: 'Bookings',
    icon: 'BK',
    href: '/bookings',
    pathname: '/bookings',
    label: 'Bookings',
    description: 'Live booking operations and customer fulfilment',
    shortcut: 'G B',
    primary: true,
  },
  {
    id: 'reporting-home',
    surface: 'reporting',
    groupId: 'reporting',
    groupLabel: 'Reporting',
    icon: 'RP',
    href: '/reporting',
    pathname: '/reporting',
    label: 'Revenue and Reports',
    description: 'Net revenue, bookings trends, conversion funnel, and exports',
    shortcut: 'G R',
    primary: true,
  },
  {
    id: 'users-home',
    surface: 'users',
    groupId: 'users',
    groupLabel: 'Users & Roles',
    icon: 'UA',
    href: '/users-access',
    pathname: '/users-access',
    label: 'Users & Roles',
    description: 'Invite users, assign roles, suspend access, view audit history',
    shortcut: 'G U',
    primary: true,
  },
  {
    id: 'reviews-home',
    surface: 'reviews',
    groupId: 'reviews',
    groupLabel: 'Reviews',
    icon: 'RV',
    href: '/reviews',
    pathname: '/reviews',
    label: 'Reviews',
    description: 'Moderate pending reviews, inspect media, and clear queue backlog',
    shortcut: 'G V',
    primary: true,
  },
  {
    id: 'settings-home',
    surface: 'settings',
    groupId: 'settings',
    groupLabel: 'Settings',
    icon: 'SE',
    href: '/settings',
    pathname: '/settings',
    label: 'Settings',
    description: 'Platform configuration and preferences',
    shortcut: 'G S',
    primary: true,
  },
  {
    id: 'settings-pickup-zones',
    surface: 'settings',
    groupId: 'settings',
    groupLabel: 'Settings',
    icon: 'SE',
    href: '/settings/pickup-zones',
    pathname: '/settings/pickup-zones',
    label: 'Pickup Zones',
    description: 'Shared pickup master data reused by option logistics and checkout',
  },
  {
    id: 'settings-season-plans',
    surface: 'settings',
    groupId: 'settings',
    groupLabel: 'Settings',
    icon: 'SE',
    href: '/settings/season-plans',
    pathname: '/settings/season-plans',
    label: 'Season Plans',
    description: 'Reusable season plans shared across option-owned schedule coverage',
  },
  {
    id: 'settings-age-ranges',
    surface: 'settings',
    groupId: 'settings',
    groupLabel: 'Settings',
    icon: 'SE',
    href: '/settings/age-ranges',
    pathname: '/settings/age-ranges',
    label: 'Age Ranges',
    description: 'Global traveler age bands reused by option pricing and traveler setup',
  },
  {
    id: 'settings-season-presets',
    surface: 'settings',
    groupId: 'settings',
    groupLabel: 'Settings',
    icon: 'SE',
    href: '/settings/season-presets',
    pathname: '/settings/season-presets',
    label: 'Season Presets',
    description: 'Reusable winter, spring, summer, and autumn seasonal presets',
  },
] as const;

export const SUPER_ADMIN_NAV_GROUPS: readonly SuperAdminNavGroup[] = Array.from(
  SUPER_ADMIN_ROUTE_INVENTORY.reduce((groups, route) => {
    if (!groups.has(route.groupId)) {
      groups.set(route.groupId, {
        id: route.groupId,
        label: route.groupLabel,
        icon: route.icon,
        children: [],
      });
    }

    groups.get(route.groupId)?.children.push({
      href: route.href,
      pathname: route.pathname,
      label: route.label,
      description: route.description,
      shortcut: route.shortcut,
      primary: route.primary,
    });

    return groups;
  }, new Map<string, SuperAdminNavGroup>()).values()
);

export const SUPER_ADMIN_GOTO_SHORTCUTS: Readonly<Record<string, string>> = {
  o: '/dashboard',
  t: '/tours',
  c: '/taxonomy',
  h: '/homepage',
  m: '/media',
  b: '/bookings',
  u: '/users-access',
  s: '/settings',
};

export const SUPER_ADMIN_COMMAND_ITEMS = SUPER_ADMIN_NAV_GROUPS.flatMap((group) =>
  group.children.map((item) => ({
    ...item,
    group: group.label,
    icon: group.icon,
  }))
);

const SUPER_ADMIN_QUICK_ACTIONS = [
  {
    href: '/tours/new',
    label: 'New Tour',
    description: 'Start shell-first tour creation',
    shortcut: 'N T',
    group: 'Quick Actions',
    icon: 'AC',
    primary: true,
  },
  {
    href: '/bookings?issueState=actionable',
    label: 'Open Action Queue',
    description: 'Jump into bookings that need operator action',
    shortcut: 'N B',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/users-access?view=invite-create#invite-staff-user',
    label: 'Invite User',
    description: 'Open the invitation form for a new team member',
    shortcut: 'N U',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/reviews?view=pending&status=pending',
    label: 'Moderate Reviews',
    description: 'Open the pending review moderation queue',
    shortcut: 'N R',
    group: 'Quick Actions',
    icon: 'AC',
  },
] as const;

export const SUPER_ADMIN_COMMAND_PALETTE_ITEMS = [
  ...SUPER_ADMIN_COMMAND_ITEMS,
  ...SUPER_ADMIN_QUICK_ACTIONS,
] as const;

export const SUPER_ADMIN_SHORTCUT_HELP: readonly SuperAdminShortcutHelpItem[] = [
  {
    shortcut: 'Ctrl/Cmd + K',
    label: 'Open Command Menu',
    description: 'Search routes, tools, and quick actions.',
  },
  {
    shortcut: '?',
    label: 'Keyboard Help',
    description: 'Open this shortcuts reference overlay.',
  },
  ...SUPER_ADMIN_ROUTE_INVENTORY.filter((route) => Boolean(route.shortcut)).map((route) => ({
    shortcut: route.shortcut as string,
    label: route.label,
    description: route.description,
    href: route.href,
  })),
  ...SUPER_ADMIN_QUICK_ACTIONS.filter((item) => Boolean(item.shortcut)).map((item) => ({
    shortcut: item.shortcut as string,
    label: item.label,
    description: item.description,
    href: item.href,
  })),
] as const;

function humanizeSegment(segment: string) {
  return segment
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function resolveDynamicBreadcrumbLabel(segments: string[], index: number) {
  const segment = segments[index];

  if (segment === 'new') return 'New Tour';
  if (segment === 'preview') return 'Preview';

  if (segments[0] === 'bookings' && index === 1) {
    return 'Booking Detail';
  }

  if (segments[0] === 'tours' && index === 1) {
    return 'Tour Studio';
  }

  return humanizeSegment(segment);
}

export function buildSuperAdminBreadcrumbs(pathname: string): SuperAdminBreadcrumbItem[] {
  const normalizedPath = pathname.split('?')[0] || '/dashboard';
  const segments = normalizedPath.split('/').filter(Boolean);
  const crumbs: SuperAdminBreadcrumbItem[] = [{ href: '/dashboard', label: 'SeaLand' }];

  if (segments.length === 0) {
    return crumbs;
  }

  segments.forEach((_, index) => {
    const href = `/${segments.slice(0, index + 1).join('/')}`;
    const exactRoute =
      SUPER_ADMIN_ROUTE_INVENTORY.find((route) => route.pathname === href) ??
      SUPER_ADMIN_ROUTE_INVENTORY.find(
        (route) => route.pathname === `/${segments[0]}` && index === 0
      );

    const label = exactRoute?.label ?? resolveDynamicBreadcrumbLabel(segments, index);

    const previous = crumbs[crumbs.length - 1];
    if (!previous || previous.href !== href) {
      crumbs.push({ href, label });
    }
  });

  return crumbs;
}
