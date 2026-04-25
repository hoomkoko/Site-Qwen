/**
 * CSRF Protection — Signed Double-Submit Cookie Pattern
 *
 * How it works:
 * 1. Server sets a signed `csrf_token` cookie (NOT httpOnly, so client JS can read it)
 * 2. Client reads the cookie and sends the same value in the `X-CSRF-Token` header
 * 3. Middleware compares cookie/header and verifies the token HMAC
 *
 * Security relies on the fact that cross-origin scripts cannot read cookies.
 * Compatible with Next.js Edge runtime (uses Web Crypto API only).
 */

export const CSRF_COOKIE = 'csrf_token';
export const CSRF_HEADER = 'x-csrf-token';

/** Routes excluded from CSRF validation (webhooks + auth bootstrapping) */
export const CSRF_EXCLUDE_PATHS = [
  '/api/payments/callback', // Iyzico callback (3rd party POST, no CSRF token)
  '/api/cron/cleanup', // server-to-server cron — authenticated via Bearer token
  '/api/cron/emails', // server-to-server cron — authenticated via Bearer token
  '/api/auth/login', // unauthenticated — CSRF not applicable
  '/api/auth/register',
  '/api/auth/verify-email',
  '/api/auth/csrf', // token endpoint itself
  '/api/auth/forgot-password', // unauthenticated — user may not have CSRF cookie
  '/api/auth/reset-password', // unauthenticated — token-based verification
];

/** HTTP methods that require CSRF validation */
export const CSRF_PROTECTED_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function getCsrfSecret() {
  const secret = process.env.CSRF_SECRET ?? process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: CSRF_SECRET or JWT_SECRET environment variable is required.');
  }
  if (secret.length < 32) {
    throw new Error('FATAL: CSRF secret must be at least 32 characters long.');
  }
  return secret;
}

function base64Url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (const byte of view) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function signNonce(nonce: string): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getCsrfSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return base64Url(
    await globalThis.crypto.subtle.sign('HMAC', key, new TextEncoder().encode(nonce))
  );
}

/**
 * Generates a signed random CSRF token using the Web Crypto API.
 * Safe to use in the Next.js Edge runtime.
 */
export async function generateCsrfToken(): Promise<string> {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  const nonce = base64Url(bytes);
  return `${nonce}.${await signNonce(nonce)}`;
}

/**
 * Constant-time string comparison to mitigate timing attacks.
 * Returns true only if both strings are identical.
 */
function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Validates that the CSRF header matches the CSRF cookie.
 * Returns true if valid, false if the request should be rejected.
 */
export async function validateCsrfToken(
  cookieValue: string | undefined,
  headerValue: string | undefined
): Promise<boolean> {
  if (!cookieValue || !headerValue) return false;
  if (!safeCompare(cookieValue, headerValue)) return false;

  const [nonce, signature, ...extra] = cookieValue.split('.');
  if (!nonce || !signature || extra.length > 0) return false;

  return safeCompare(signature, await signNonce(nonce));
}
