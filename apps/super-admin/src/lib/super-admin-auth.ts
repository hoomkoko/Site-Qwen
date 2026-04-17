import type { StaffAuthResponse, StaffAuthUser } from '@sealand/admin-sdk';
import {
  canAccessSuperAdminSurface,
  getSharedStaffSessionCookieName,
  getSharedStaffSessionCookieOptions,
} from '@sealand/auth';
import type { StaffLoginInput } from '@sealand/validation';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  canAccessSurface,
  type SuperAdminSurfaceId,
} from '@/components/shell/super-admin-route-inventory';

import { AdminGatewayError, fetchAdminGateway, getAdminGatewayBaseUrl } from './admin-gateway';

const controlSessionCookie = getSharedStaffSessionCookieName();

export interface SuperAdminSession {
  id: string;
  email: string;
  name: string;
  role: string;
}

type SessionFailureReason = 'invalid-credentials' | 'forbidden-surface' | 'gateway-unreachable';

function mapStaffUserToSession(user: StaffAuthUser): SuperAdminSession {
  return {
    id: user.id,
    email: user.email ?? 'No email on file',
    name: user.name?.trim() || user.email?.trim() || 'SeaLand Staff',
    role: user.role,
  };
}

async function setSharedStaffSessionToken(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(
    controlSessionCookie,
    token,
    getSharedStaffSessionCookieOptions({
      secure: process.env.NODE_ENV === 'production',
    })
  );
}

export function getSuperAdminLoginHelp() {
  return {
    gatewayOrigin: getAdminGatewayBaseUrl(),
    allowedRoles: [
      'ADMIN',
      'SUPER_ADMIN',
      'EDITOR',
      'OPERATIONS_MANAGER',
      'SUPPORT_AGENT',
      'FINANCE_VIEWER',
      'CONTENT_MANAGER',
    ] as const,
  };
}

export async function createSuperAdminSession(input: StaffLoginInput) {
  try {
    const authResult = await fetchAdminGateway<StaffAuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });

    if (!canAccessSuperAdminSurface(authResult.user.role)) {
      return { ok: false as const, reason: 'forbidden-surface' as SessionFailureReason };
    }

    if (!authResult.token) {
      return { ok: false as const, reason: 'gateway-unreachable' as SessionFailureReason };
    }

    await setSharedStaffSessionToken(authResult.token);

    return {
      ok: true as const,
      session: mapStaffUserToSession(authResult.user),
    };
  } catch (error) {
    if (error instanceof AdminGatewayError && error.status === 401) {
      return { ok: false as const, reason: 'invalid-credentials' as SessionFailureReason };
    }

    return { ok: false as const, reason: 'gateway-unreachable' as SessionFailureReason };
  }
}

export async function clearSuperAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(
    controlSessionCookie,
    '',
    getSharedStaffSessionCookieOptions({
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0,
    })
  );
}

export async function getSuperAdminSession() {
  const cookieStore = await cookies();
  const rawSession = cookieStore.get(controlSessionCookie)?.value;

  if (!rawSession) {
    return null;
  }

  try {
    const authMe = await fetchAdminGateway<StaffAuthResponse>('/api/auth/me');
    const user = authMe.user;

    if (!canAccessSuperAdminSurface(user.role)) {
      return null;
    }

    return mapStaffUserToSession(user);
  } catch (error) {
    if (error instanceof AdminGatewayError && (error.status === 401 || error.status === 403)) {
      return null;
    }

    throw error;
  }
}

export async function requireSuperAdminSession() {
  try {
    const session = await getSuperAdminSession();

    if (!session) {
      redirect('/login');
    }

    return session;
  } catch (error) {
    if (error instanceof AdminGatewayError && (error.status === 401 || error.status === 403)) {
      redirect('/login');
    }

    throw error;
  }
}

export async function requireSuperAdminSurfaceAccess(surfaceId: SuperAdminSurfaceId) {
  const session = await requireSuperAdminSession();

  if (!canAccessSurface(surfaceId, session.role)) {
    redirect('/dashboard');
  }

  return session;
}
