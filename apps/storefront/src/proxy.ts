import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  CSRF_EXCLUDE_PATHS,
  CSRF_PROTECTED_METHODS,
  generateCsrfToken,
  validateCsrfToken,
} from '@/lib/csrf';

const ORIGIN_EXCLUDE_PATHS = [
  '/api/payments/callback',
  '/api/cron/cleanup',
  '/api/cron/emails',
  '/api/cron/catalog-releases',
];

let _proxyJwtSecret: Uint8Array | null = null;
function getProxyJwtSecret(): Uint8Array {
  if (!_proxyJwtSecret) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('FATAL: JWT_SECRET environment variable is not set.');
    }
    if (secret.length < 32) {
      throw new Error('FATAL: JWT_SECRET must be at least 32 characters long.');
    }
    _proxyJwtSecret = new TextEncoder().encode(secret);
  }
  return _proxyJwtSecret;
}
const COOKIE_NAME = 'sealand_token';

const PROTECTED_PATHS = ['/profile'];

// Rate limiting for sensitive routes.
const RATE_LIMIT_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/change-password',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/contact',
  '/api/cart/abandoned',
  '/api/promo',
  '/api/payments/initialize', // payment spam prevention
  '/api/bookings', // booking spam prevention
];
const RATE_LIMIT = 20;
const WINDOW_MS = 60 * 1000;

const MAX_MAP_SIZE = 10_000;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredEntries() {
  const now = Date.now();
  for (const [key, val] of rateLimitMap) {
    if (now > val.resetAt) rateLimitMap.delete(key);
  }
}

function isRateLimited(key: string): boolean {
  const now = Date.now();

  if (rateLimitMap.size > MAX_MAP_SIZE) {
    pruneExpiredEntries();
  }

  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  entry.count++;
  return entry.count > RATE_LIMIT;
}

function normalizeOrigin(value: string | null | undefined) {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function isAllowedMutationOrigin(req: NextRequest) {
  const origin = normalizeOrigin(req.headers.get('origin'));
  const refererOrigin = normalizeOrigin(req.headers.get('referer'));
  const candidate = origin ?? refererOrigin;
  if (!candidate) return true;

  const allowed = new Set(
    [
      req.nextUrl.origin,
      process.env.NEXT_PUBLIC_BASE_URL,
      process.env.SUPER_ADMIN_ORIGIN,
      process.env.STOREFRONT_PUBLIC_URL,
      process.env.SEALAND_STOREFRONT_PUBLIC_URL,
      process.env.NEXT_PUBLIC_STOREFRONT_URL,
    ]
      .map(normalizeOrigin)
      .filter((value): value is string => Boolean(value))
  );

  return allowed.has(candidate);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── 1. Rate limiting ──────────────────────────────────────
  if (RATE_LIMIT_PATHS.some((p) => pathname.startsWith(p))) {
    const ip =
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';
    if (isRateLimited(`${ip}:${pathname}`)) {
      console.warn(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'warn',
          event: 'RATE_LIMIT_HIT',
          ip,
          details: { path: pathname },
        })
      );
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }
  }

  // ── 2. CSRF validation for API mutation routes ────────────
  const isApiMutation = pathname.startsWith('/api/') && CSRF_PROTECTED_METHODS.has(req.method);

  if (
    isApiMutation &&
    !ORIGIN_EXCLUDE_PATHS.some((p) => pathname.startsWith(p)) &&
    !isAllowedMutationOrigin(req)
  ) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  if (isApiMutation && !CSRF_EXCLUDE_PATHS.some((p) => pathname.startsWith(p))) {
    const csrfCookie = req.cookies.get(CSRF_COOKIE)?.value;
    const csrfHeader = req.headers.get(CSRF_HEADER) ?? undefined;

    if (!(await validateCsrfToken(csrfCookie, csrfHeader))) {
      return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
    }
  }

  // ── 3. Page auth guards ───────────────────────────────────
  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));

  // Helper: ensure CSRF cookie exists on every response
  async function withCsrfCookie(res: NextResponse) {
    if (!req.cookies.get(CSRF_COOKIE)) {
      res.cookies.set(CSRF_COOKIE, await generateCsrfToken(), {
        httpOnly: false,
        sameSite: 'strict',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      });
    }
    return res;
  }

  if (!isProtected) {
    return withCsrfCookie(NextResponse.next());
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return withCsrfCookie(NextResponse.redirect(new URL('/login', req.url)));
  }

  try {
    await jwtVerify(token, getProxyJwtSecret());

    return withCsrfCookie(NextResponse.next());
  } catch {
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.set(COOKIE_NAME, '', { maxAge: 0, path: '/' });
    return withCsrfCookie(response);
  }
}

export const config = {
  matcher: [
    // Auth-guarded pages
    '/profile/:path*',
    // All API routes (CSRF validation + rate limiting)
    '/api/:path*',
  ],
};
