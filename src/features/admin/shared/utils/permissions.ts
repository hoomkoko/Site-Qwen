import { adminRoleValues, type AdminRole } from '@/features/admin/shared/schemas/admin-role-schema';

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

export function isKnownAdminRole(role: string | null | undefined): role is AdminRole {
  return typeof role === 'string' && (adminRoleValues as readonly string[]).includes(role);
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
