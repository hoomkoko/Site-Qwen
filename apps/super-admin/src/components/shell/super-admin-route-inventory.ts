// ─── Role definitions ─────────────────────────────────────────────────────────

export const FIXED_ROLES = [
  'super_admin',
  'catalog_manager',
  'media_manager',
  'booking_operations',
  'finance_reporting',
  'support_content',
] as const;

export type StaffRole = (typeof FIXED_ROLES)[number];

/**
 * Maps each nav group to the roles that can see it.
 * If a role is not listed, the group is hidden for that role.
 * super_admin always sees everything.
 */
const ROLE_ACCESS: Record<string, readonly StaffRole[]> = {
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
  settings: ['super_admin'],
};

export function normalizeRole(role: string): StaffRole {
  const lower = role.toLowerCase();
  // Backend may send 'ADMIN' or 'SUPER_ADMIN' — both map to super_admin
  if (lower === 'admin' || lower === 'super_admin') return 'super_admin';
  // Allow the other fixed roles through directly
  if ((FIXED_ROLES as readonly string[]).includes(lower)) return lower as StaffRole;
  // Unknown roles fall back to most-restricted role
  return 'support_content';
}

export function navGroupVisibleForRole(groupId: string, role: string): boolean {
  const allowed = ROLE_ACCESS[groupId];
  if (!allowed) return false;
  const normalized = normalizeRole(role);
  return (allowed as readonly string[]).includes(normalized);
}

// ─── Nav structure ────────────────────────────────────────────────────────────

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
        href: '/',
        label: 'Dashboard',
        description: 'Operational overview — bookings, revenue, pending tasks',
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
        href: '/catalog/tours',
        label: 'All Tours',
        description: 'Tour catalog — manage lifecycle, pricing, and readiness',
        shortcut: 'G T',
        primary: true,
      },
      {
        href: '/catalog/tours/new',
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
        href: '/merchandising/homepage',
        label: 'Homepage Editor',
        description: 'Edit blocks, featured tours, hero, and homepage sections',
        shortcut: 'G H',
        primary: true,
      },
    ],
  },
  {
    id: 'media',
    label: 'Media',
    icon: 'ML',
    children: [
      {
        href: '/content-media/library',
        label: 'Media Library',
        description: 'Upload, organize, crop, and manage all media assets',
        shortcut: 'G M',
        primary: true,
      },
    ],
  },
  {
    id: 'taxonomy',
    label: 'Taxonomy',
    icon: 'TX',
    children: [
      {
        href: '/catalog/categories',
        label: 'Categories',
        description: 'Manage tour categories — create, edit, reorder, archive',
        primary: true,
      },
      {
        href: '/catalog/destinations',
        label: 'Destinations',
        description: 'Manage destinations — create, edit, assign media, visibility',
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
        label: 'Revenue & Reports',
        description: 'Net revenue, bookings trends, conversion funnel, and exports',
        shortcut: 'G R',
        primary: true,
      },
    ],
  },
  {
    id: 'users',
    label: 'Users & Access',
    icon: 'UA',
    children: [
      {
        href: '/governance/roles',
        label: 'Users & Access',
        description: 'Invite users, assign roles, suspend access, view audit history',
        shortcut: 'G U',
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
  o: '/',
  t: '/catalog/tours',
  h: '/merchandising/homepage',
  m: '/content-media/library',
  b: '/bookings',
  r: '/reporting',
  u: '/governance/roles',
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
    href: '/catalog/tours/new',
    label: 'New Tour',
    description: 'Start guided tour creation wizard',
    shortcut: 'N T',
    group: 'Quick Actions',
    icon: 'AC',
    primary: true,
  },
  {
    href: '/content-media/library',
    label: 'Open Media Library',
    description: 'Go to the media library',
    shortcut: 'N M',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/governance/roles',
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
