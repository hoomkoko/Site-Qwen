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

export const SUPER_ADMIN_NAV_GROUPS: readonly SuperAdminNavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'DS',
    children: [
      {
        href: '/dashboard',
        label: 'Dashboard',
        description: 'Operational overview - bookings, revenue, pending tasks',
        shortcut: 'G O',
        primary: true,
      },
    ],
  },
  {
    id: 'tours',
    label: 'Tours',
    icon: 'TR',
    children: [
      {
        href: '/tours',
        label: 'All Tours',
        description: 'Tour catalog - manage lifecycle, pricing, and readiness',
        shortcut: 'G T',
        primary: true,
      },
      {
        href: '/tours/new',
        label: 'New Tour',
        description: 'Create a new tour via guided wizard',
        shortcut: 'N T',
      },
    ],
  },
  {
    id: 'homepage',
    label: 'Homepage',
    icon: 'HP',
    children: [
      {
        href: '/homepage',
        label: 'Homepage Editor',
        description: 'Edit blocks, featured tours, hero, and homepage sections',
        shortcut: 'G H',
        primary: true,
      },
    ],
  },
  {
    id: 'media',
    label: 'Media Library',
    icon: 'ML',
    children: [
      {
        href: '/media',
        label: 'Media Library',
        description: 'Upload, organize, crop, and manage all media assets',
        shortcut: 'G M',
        primary: true,
      },
    ],
  },
  {
    id: 'taxonomy',
    label: 'Categories & Destinations',
    icon: 'TX',
    children: [
      {
        href: '/taxonomy/categories',
        label: 'Categories',
        description: 'Manage tour categories - create, edit, reorder, archive',
        primary: true,
      },
      {
        href: '/taxonomy/destinations',
        label: 'Destinations',
        description: 'Manage destinations - create, edit, assign media, visibility',
      },
    ],
  },
  {
    id: 'bookings',
    label: 'Bookings',
    icon: 'BK',
    children: [
      {
        href: '/bookings',
        label: 'Bookings',
        description: 'Live booking operations and customer fulfilment',
        shortcut: 'G B',
        primary: true,
      },
    ],
  },
  {
    id: 'reporting',
    label: 'Reporting',
    icon: 'RP',
    children: [
      {
        href: '/reporting',
        label: 'Revenue and Reports',
        description: 'Net revenue, bookings trends, conversion funnel, and exports',
        shortcut: 'G R',
        primary: true,
      },
    ],
  },
  {
    id: 'users',
    label: 'Users & Roles',
    icon: 'UA',
    children: [
      {
        href: '/users-access',
        label: 'Users & Roles',
        description: 'Invite users, assign roles, suspend access, view audit history',
        shortcut: 'G U',
        primary: true,
      },
    ],
  },
  {
    id: 'reviews',
    label: 'Reviews',
    icon: 'RV',
    children: [
      {
        href: '/reviews',
        label: 'Reviews',
        description: 'Moderate pending reviews, inspect media, and clear queue backlog',
        shortcut: 'G V',
        primary: true,
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'SE',
    children: [
      {
        href: '/settings',
        label: 'Settings',
        description: 'Platform configuration and preferences',
        shortcut: 'G S',
        primary: true,
      },
    ],
  },
] as const;

export const SUPER_ADMIN_GOTO_SHORTCUTS: Readonly<Record<string, string>> = {
  o: '/dashboard',
  t: '/tours',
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
    description: 'Start guided tour creation wizard',
    shortcut: 'N T',
    group: 'Quick Actions',
    icon: 'AC',
    primary: true,
  },
  {
    href: '/media',
    label: 'Open Media Library',
    description: 'Go to the media library',
    shortcut: 'N M',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/users-access',
    label: 'Invite User',
    description: 'Invite a new team member',
    shortcut: 'N U',
    group: 'Quick Actions',
    icon: 'AC',
  },
] as const;

export const SUPER_ADMIN_COMMAND_PALETTE_ITEMS = [
  ...SUPER_ADMIN_COMMAND_ITEMS,
  ...SUPER_ADMIN_QUICK_ACTIONS,
] as const;

export const BREADCRUMB_LABELS: Readonly<Record<string, string>> = {
  '': 'Dashboard',
  dashboard: 'Dashboard',
  bookings: 'Bookings',
  homepage: 'Homepage',
  media: 'Media Library',
  taxonomy: 'Taxonomy',
  'users-access': 'Users & Roles',
  tours: 'Tours',
  options: 'Options',
  categories: 'Categories',
  destinations: 'Destinations',
  reviews: 'Reviews',
  governance: 'Users & Access',
  audit: 'Audit Log',
  roles: 'Users & Access',
  'feature-flags': 'Feature Flags',
  reporting: 'Reporting',
  settings: 'Settings',
  new: 'New',
  preview: 'Preview',
};
