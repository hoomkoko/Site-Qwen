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
  },
  {
    id: 'merchandising',
    label: 'Merchandising',
    description: 'Control homepage placement, badges, ranking, and discovery strategy.',
  },
  {
    id: 'release',
    label: 'Release Management',
    description: 'Coordinate validation, preview, publish, rollback, and audit history.',
    href: '/releases',
  },
  {
    id: 'governance',
    label: 'Governance',
    description: 'Own permissions, approvals, environment controls, and QA accountability.',
    href: '/audit',
  },
];

export interface SuperAdminNavItem {
  href: string;
  label: string;
  description: string;
  match: 'exact' | 'prefix';
}

export interface SuperAdminNavGroup {
  title: string;
  items: readonly SuperAdminNavItem[];
}

export const superAdminNavigation: readonly SuperAdminNavGroup[] = [
  {
    title: 'Workspace',
    items: [
      {
        href: '/',
        label: 'Overview',
        description: 'Control posture and release focus',
        match: 'exact',
      },
      {
        href: '/releases',
        label: 'Releases',
        description: 'Draft, validate, publish, rollback',
        match: 'prefix',
      },
      {
        href: '/audit',
        label: 'Audit',
        description: 'Review system activity and approvals',
        match: 'prefix',
      },
    ],
  },
  {
    title: 'Catalog',
    items: [
      {
        href: '/catalog',
        label: 'Catalog Home',
        description: 'Entity architecture and readiness',
        match: 'exact',
      },
      {
        href: '/catalog/tours',
        label: 'Tours',
        description: 'Operate the tour catalog workspace',
        match: 'prefix',
      },
    ],
  },
] as const;

export interface AdminGatewayPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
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

export interface AdminGatewayTourCompleteness {
  score: number;
  issues: string[];
}

export interface AdminGatewayTourRecord {
  id: string;
  title: string;
  slug?: string | null;
  status?: string | null;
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
}

export interface AdminGatewayToursResponse {
  tours: AdminGatewayTourRecord[];
  pagination?: AdminGatewayPagination;
}

export interface AdminGatewayErrorResponse {
  error: string;
}
