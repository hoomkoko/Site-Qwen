/**
 * Sanitizes HTML using isomorphic-dompurify (battle-tested XSS protection).
 * Works in both Node.js (server) and browser environments.
 * Replaces the previous custom regex-based sanitizer.
 */
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'b',
      'i',
      'u',
      'strong',
      'em',
      'a',
      'ul',
      'ol',
      'li',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'blockquote',
      'span',
      'div',
      'img',
      'figure',
      'figcaption',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'hr',
      'sub',
      'sup',
      'mark',
      'del',
      'ins',
      'pre',
      'code',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'rel', 'width', 'height', 'colspan', 'rowspan'],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
    FORBID_ATTR: ['style', 'class', 'id', 'target'],
  });
}

/**
 * Hash a string using SHA-256. Returns a hex string.
 * NOTE: Use only for non-authentication purposes (e.g. checksums).
 * For password storage, use hashPassword() from lib/auth.ts (bcrypt).
 */
export async function hashPasswordClient(password: string): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error(
      'hashPasswordClient() is client-only. Use bcrypt via lib/auth.ts for server-side hashing.'
    );
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ─── Callback HMAC Signing ────────────────────────────────────
import { createHmac, timingSafeEqual, randomBytes } from 'crypto';

/**
 * Signs a sorted, comma-joined bookingIds list with HMAC-SHA256.
 * Prevents callback URL tampering.
 */
export function signCallbackPayload(bookingIds: string[]): string {
  const secret = process.env.CALLBACK_SECRET;
  if (!secret) throw new Error('CALLBACK_SECRET env var is missing');
  const payload = [...bookingIds].sort().join(',');
  return createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Verifies a callback signature using timing-safe comparison.
 */
export function verifyCallbackSignature(bookingIds: string[], sig: string): boolean {
  const secret = process.env.CALLBACK_SECRET;
  if (!secret || !sig) return false;
  try {
    const expected = signCallbackPayload(bookingIds);
    return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'));
  } catch {
    return false;
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validate password strength
 * Returns null if valid, error message if invalid
 */
export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
  if (!/\d/.test(password)) return 'Password must contain a number';
  return null;
}

/**
 * Generate a cryptographically random ID
 */
export function generateSecureId(): string {
  if (typeof window !== 'undefined' && window.crypto) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return randomBytes(16).toString('hex');
}
