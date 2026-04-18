import { getSharedStaffSessionCookieName, getSharedStaffSessionCookieOptions } from '@sealand/auth';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import type { User } from '../generated/prisma';
import {
  hasAdminAccess,
  hasAdminCapability,
  type AdminCapability,
} from '@/features/admin/shared/utils/permissions';
import { sanitizeUserUploadAvatar } from '@/lib/non-gallery-upload-assets';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is not set.');
  }
  if (secret.length < 32) {
    throw new Error('FATAL: JWT_SECRET must be at least 32 characters long.');
  }
  return new TextEncoder().encode(secret);
}

let _jwtSecretCached: Uint8Array | null = null;
function resolveJwtSecret(): Uint8Array {
  if (!_jwtSecretCached) _jwtSecretCached = getJwtSecret();
  return _jwtSecretCached;
}
const COOKIE_NAME = getSharedStaffSessionCookieName();
const TOKEN_EXPIRY = '7d';

// ─── PASSWORD ───────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ─── JWT ────────────────────────────────────────────────────

export interface JWTPayload {
  userId: string;
  email: string | null;
  role: string;
}

export async function createToken(user: {
  id: string;
  email: string | null;
  role: string;
}): Promise<string> {
  return new SignJWT({
    userId: user.id,
    email: user.email,
    role: user.role,
  } satisfies JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(resolveJwtSecret());
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, resolveJwtSecret());
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

// ─── SESSION (Cookie) ───────────────────────────────────────

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(
    COOKIE_NAME,
    token,
    getSharedStaffSessionCookieOptions({
      secure:
        process.env.NODE_ENV === 'production' &&
        process.env.NEXT_PUBLIC_BASE_URL?.startsWith('https'),
    })
  );
}

export async function removeSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(
    COOKIE_NAME,
    '',
    getSharedStaffSessionCookieOptions({
      secure:
        process.env.NODE_ENV === 'production' &&
        process.env.NEXT_PUBLIC_BASE_URL?.startsWith('https'),
      maxAge: 0,
    })
  );
}

export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value ?? null;
}

// ─── CURRENT USER ───────────────────────────────────────────

export type SafeUser = Omit<User, 'password'>;

export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });
  if (!user) return null;

  const safeUser = { ...user } as Omit<User, 'password'> & { password?: string };
  delete safeUser.password;
  return sanitizeUserUploadAvatar(safeUser);
}

// ─── AUTH GUARD HELPERS ─────────────────────────────────────

export async function requireAuth(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError('Unauthorized', 401);
  return user;
}

export async function requireAdmin(): Promise<SafeUser> {
  const user = await requireAuth();
  if (!hasAdminAccess(user.role)) throw new AuthError('Forbidden', 403);
  return user;
}

export async function requireAdminCapability(capability: AdminCapability): Promise<SafeUser> {
  const user = await requireAdmin();
  if (!hasAdminCapability(user.role, capability)) throw new AuthError('Forbidden', 403);
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
