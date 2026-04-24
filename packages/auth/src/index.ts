export const staffSurfaceIds = ['operator-admin', 'super-admin'] as const;
export const adminRoleValues = [
  'CUSTOMER',
  'GUIDE',
  'ADMIN',
  'SUPER_ADMIN',
  'EDITOR',
  'OPERATIONS_MANAGER',
  'SUPPORT_AGENT',
  'FINANCE_VIEWER',
  'CONTENT_MANAGER',
] as const;
export const sharedStaffAccessRoles = [
  'ADMIN',
  'SUPER_ADMIN',
  'EDITOR',
  'OPERATIONS_MANAGER',
  'SUPPORT_AGENT',
  'FINANCE_VIEWER',
  'CONTENT_MANAGER',
] as const;
export const sharedStaffSessionCookieName = 'sealand_token';
export const sharedStaffSessionMaxAgeSeconds = 60 * 60 * 24 * 7;

export type StaffSurfaceId = (typeof staffSurfaceIds)[number];
export type AdminRole = (typeof adminRoleValues)[number];
export type SharedStaffAccessRole = (typeof sharedStaffAccessRoles)[number];
export type AdminCapability =
  | 'dashboard:view'
  | 'homepage:manage'
  | 'tours:read'
  | 'tours:write'
  | 'taxonomy:manage'
  | 'gallery:manage'
  | 'posts:manage'
  | 'bookings:read'
  | 'bookings:write'
  | 'reviews:moderate'
  | 'messages:manage'
  | 'newsletter:read'
  | 'users:manage'
  | 'roles:manage'
  | 'settings:manage'
  | 'audit:read'
  | 'jobs:view'
  | 'featureFlags:manage';

const fullAdminCapabilities: readonly AdminCapability[] = [
  'dashboard:view',
  'homepage:manage',
  'tours:read',
  'tours:write',
  'taxonomy:manage',
  'gallery:manage',
  'posts:manage',
  'bookings:read',
  'bookings:write',
  'reviews:moderate',
  'messages:manage',
  'newsletter:read',
  'users:manage',
  'roles:manage',
  'settings:manage',
  'audit:read',
  'jobs:view',
  'featureFlags:manage',
] as const;

export const adminRoleCapabilityMatrix: Partial<Record<AdminRole, readonly AdminCapability[]>> = {
  ADMIN: fullAdminCapabilities,
  SUPER_ADMIN: fullAdminCapabilities,
  EDITOR: [
    'dashboard:view',
    'homepage:manage',
    'tours:read',
    'tours:write',
    'taxonomy:manage',
    'gallery:manage',
    'posts:manage',
    'reviews:moderate',
  ],
  OPERATIONS_MANAGER: [
    'dashboard:view',
    'tours:read',
    'bookings:read',
    'bookings:write',
    'reviews:moderate',
    'messages:manage',
    'newsletter:read',
    'audit:read',
    'jobs:view',
  ],
  SUPPORT_AGENT: [
    'dashboard:view',
    'tours:read',
    'bookings:read',
    'messages:manage',
    'reviews:moderate',
  ],
  FINANCE_VIEWER: ['dashboard:view', 'bookings:read', 'audit:read'],
  CONTENT_MANAGER: [
    'dashboard:view',
    'homepage:manage',
    'tours:read',
    'taxonomy:manage',
    'gallery:manage',
    'posts:manage',
  ],
};

export interface SharedStaffSessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  image?: string | null;
  phone?: string | null;
  address?: string | null;
}

export function getSharedStaffSessionCookieName() {
  return sharedStaffSessionCookieName;
}

export function getStaffSessionCookieName(_surface: StaffSurfaceId) {
  return sharedStaffSessionCookieName;
}

export function canAccessStaffSurface(
  role: string | null | undefined
): role is SharedStaffAccessRole {
  return typeof role === 'string' && sharedStaffAccessRoles.includes(role as SharedStaffAccessRole);
}

export function canAccessSuperAdminSurface(role: string | null | undefined) {
  return canAccessStaffSurface(role);
}

export function isKnownAdminRole(role: string | null | undefined): role is AdminRole {
  return typeof role === 'string' && adminRoleValues.includes(role as AdminRole);
}

export function getAdminCapabilities(role: string | null | undefined): readonly AdminCapability[] {
  if (!isKnownAdminRole(role)) {
    return [];
  }

  return adminRoleCapabilityMatrix[role] ?? [];
}

export function hasAdminAccess(role: string | null | undefined): boolean {
  return getAdminCapabilities(role).length > 0;
}

export function hasAdminCapability(
  role: string | null | undefined,
  capability: AdminCapability
): boolean {
  return getAdminCapabilities(role).includes(capability);
}

export function getAdminRoleLabel(role: string | null | undefined): string {
  switch (role) {
    case 'CUSTOMER':
      return 'Customer';
    case 'GUIDE':
      return 'Guide';
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'CONTENT_MANAGER':
      return 'Content Manager';
    case 'OPERATIONS_MANAGER':
      return 'Operations Manager';
    case 'SUPPORT_AGENT':
      return 'Support Agent';
    case 'FINANCE_VIEWER':
      return 'Finance Viewer';
    case 'EDITOR':
      return 'Editor';
    case 'ADMIN':
      return 'Admin';
    default:
      return 'Admin';
  }
}

export function getSharedStaffSessionCookieOptions(options?: {
  secure?: boolean;
  maxAge?: number;
  domain?: string;
}) {
  const secure =
    options?.secure ??
    (process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PUBLIC_BASE_URL?.startsWith('https'));
  const domain = options?.domain ?? process.env.SEALAND_STAFF_COOKIE_DOMAIN;

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: options?.maxAge ?? sharedStaffSessionMaxAgeSeconds,
    ...(domain ? { domain } : {}),
  };
}
