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
    label: 'Media Library',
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
    id: 'bookings',
    label: 'Bookings',
    icon: 'BK',
    children: [
      {
        href: '/bookings',
        label: 'Bookings',
        description: 'Live booking operations and customer fulfillment',
        shortcut: 'G B',
        primary: true,
      },
    ],
  },
  {
    id: 'categories',
    label: 'Categories & Destinations',
    icon: 'CD',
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
    id: 'users',
    label: 'Users & Roles',
    icon: 'UR',
    children: [
      {
        href: '/governance/roles',
        label: 'Users & Roles',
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
  c: '/catalog/categories',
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
