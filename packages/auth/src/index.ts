export const staffSurfaceIds = ['operator-admin', 'super-admin'] as const;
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
export type SharedStaffAccessRole = (typeof sharedStaffAccessRoles)[number];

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
