/**
 * CSRF Protection — Double-Submit Cookie Pattern
 *
 * How it works:
 * 1. Server sets a `csrf_token` cookie (NOT httpOnly, so client JS can read it)
 * 2. Client reads the cookie and sends the same value in the `X-CSRF-Token` header
 * 3. Middleware compares cookie value with the header value
 *
 * Security relies on the fact that cross-origin scripts cannot read cookies.
 * Compatible with Next.js Edge runtime (uses Web Crypto API only).
 */

export const CSRF_COOKIE = "csrf_token";
export const CSRF_HEADER = "x-csrf-token";

/** Routes excluded from CSRF validation (webhooks + auth bootstrapping) */
export const CSRF_EXCLUDE_PATHS = [
  "/api/payments/callback", // Iyzico callback (3rd party POST, no CSRF token)
  "/api/cron/cleanup",      // server-to-server cron — authenticated via Bearer token
  "/api/cron/emails",       // server-to-server cron — authenticated via Bearer token
  "/api/auth/login",        // unauthenticated — CSRF not applicable
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/csrf",         // token endpoint itself
  "/api/auth/forgot-password",  // unauthenticated — user may not have CSRF cookie
  "/api/auth/reset-password",   // unauthenticated — token-based verification
];

/** HTTP methods that require CSRF validation */
export const CSRF_PROTECTED_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Generates a random 32-byte hex CSRF token using the Web Crypto API.
 * Safe to use in the Next.js Edge runtime.
 */
export function generateCsrfToken(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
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
export function validateCsrfToken(
  cookieValue: string | undefined,
  headerValue: string | undefined
): boolean {
  if (!cookieValue || !headerValue) return false;
  return safeCompare(cookieValue, headerValue);
}
