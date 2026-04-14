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
    id: 'overview',
    label: 'Overview',
    icon: 'OV',
    children: [
      {
        href: '/',
        label: 'Overview',
        description: 'Operations center and release posture',
        shortcut: 'G O',
        primary: true,
      },
      {
        href: '/bookings',
        label: 'Bookings',
        description: 'Live booking operations and fulfillment',
        shortcut: 'G B',
      },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    icon: 'CA',
    children: [
      {
        href: '/catalog',
        label: 'Catalog Home',
        description: 'Domain entrypoint for catalog operations',
        primary: true,
      },
      {
        href: '/catalog/tours',
        label: 'Tours',
        description: 'Structured tour directory and lifecycle',
        shortcut: 'G T',
      },
      {
        href: '/catalog/options',
        label: 'Options',
        description: 'Option posture and sellability controls',
      },
      {
        href: '/catalog/categories',
        label: 'Categories',
        description: 'Category taxonomy and governance',
      },
    ],
  },
  {
    id: 'content-media',
    label: 'Content & Media',
    icon: 'CM',
    children: [
      {
        href: '/content-media/library',
        label: 'Media Library',
        description: 'Asset quality, parity, and ordering',
        primary: true,
      },
      {
        href: '/content-media/reviews',
        label: 'Reviews',
        description: 'Review moderation and content safety',
      },
    ],
  },
  {
    id: 'pricing-inventory',
    label: 'Pricing & Inventory',
    icon: 'PI',
    children: [
      {
        href: '/pricing-inventory/pricing-rules',
        label: 'Pricing Rules',
        description: 'Rule stacks, markups, and simulations',
        shortcut: 'G P',
        primary: true,
      },
      {
        href: '/pricing-inventory/availability',
        label: 'Availability',
        description: 'Capacity windows and slot posture',
      },
    ],
  },
  {
    id: 'merchandising',
    label: 'Merchandising',
    icon: 'ME',
    children: [
      {
        href: '/merchandising',
        label: 'Merchandising Home',
        description: 'Placement controls and campaign posture',
        primary: true,
      },
      {
        href: '/merchandising/homepage',
        label: 'Homepage',
        description: 'Homepage ordering and featured modules',
      },
      {
        href: '/merchandising/collections',
        label: 'Collections',
        description: 'Collection curation and ranking',
      },
    ],
  },
  {
    id: 'governance',
    label: 'Governance',
    icon: 'GO',
    children: [
      {
        href: '/governance/releases',
        label: 'Releases',
        description: 'Pending, applied, failed, and rollback flows',
        shortcut: 'G R',
        primary: true,
      },
      {
        href: '/governance/audit',
        label: 'Audit Log',
        description: 'Actor, action, target, time, and impact',
        shortcut: 'G A',
      },
      {
        href: '/governance/feature-flags',
        label: 'Feature Flags',
        description: 'Flag posture and release safeguards',
        shortcut: 'G F',
      },
      {
        href: '/governance/roles',
        label: 'Roles & Access',
        description: 'Role governance and access boundaries',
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
        label: 'Platform Settings',
        description: 'Environment and platform configuration',
        shortcut: 'G S',
        primary: true,
      },
    ],
  },
] as const;

export const SUPER_ADMIN_GOTO_SHORTCUTS: Readonly<Record<string, string>> = {
  o: '/',
  b: '/bookings',
  c: '/catalog/tours',
  p: '/pricing-inventory/pricing-rules',
  r: '/governance/releases',
  a: '/governance/audit',
  f: '/governance/feature-flags',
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
    label: 'Create Tour Draft',
    description: 'Start a new tour authoring workflow',
    shortcut: 'N T',
    group: 'Quick Actions',
    icon: 'AC',
    primary: true,
  },
  {
    href: '/catalog/options?create=1',
    label: 'Create Option Draft',
    description: 'Open options workspace in create mode',
    shortcut: 'N O',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/pricing-inventory/pricing-rules#rule-create',
    label: 'Create Pricing Rule',
    description: 'Jump to pricing rule creation surface',
    shortcut: 'N P',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/content-media/library#upload-queue',
    label: 'Open Upload Queue',
    description: 'Go straight to media upload queue',
    shortcut: 'N M',
    group: 'Quick Actions',
    icon: 'AC',
  },
  {
    href: '/governance/releases',
    label: 'Process Release Queue',
    description: 'Inspect and process pending release states',
    shortcut: 'N R',
    group: 'Quick Actions',
    icon: 'AC',
  },
] as const;

export const SUPER_ADMIN_COMMAND_PALETTE_ITEMS = [
  ...SUPER_ADMIN_COMMAND_ITEMS,
  ...SUPER_ADMIN_QUICK_ACTIONS,
] as const;
