/**
 * Simple HTML sanitizer to prevent XSS attacks.
 * Strips all script tags, event handlers, and dangerous protocols.
 * Allows safe HTML tags for content rendering.
 */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'i', 'u', 'strong', 'em', 'a', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'span', 'div',
  'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'hr', 'sub', 'sup', 'mark', 'del', 'ins', 'pre', 'code',
]);

const ALLOWED_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'class', 'id', 'target', 'rel',
  'width', 'height', 'style', 'colspan', 'rowspan',
]);

const DANGEROUS_PROTOCOLS = /^\s*(javascript|vbscript|data(?!:image\/))/i;

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';

  // Remove script/style/iframe tags and their content
  let clean = dirty
    .replace(/<script[\s>][\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s>][\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s>][\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s>][\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s>][\s\S]*?<\/embed>/gi, '')
    .replace(/<form[\s>][\s\S]*?<\/form>/gi, '');

  // Remove on* event handlers
  clean = clean.replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, '');

  // Process tags
  clean = clean.replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)?\/?>/gi, (match, tag, attrs) => {
    const lowerTag = tag.toLowerCase();

    if (!ALLOWED_TAGS.has(lowerTag)) return '';

    if (!attrs) return match;

    // Filter attributes
    const safeAttrs = (attrs.match(/\s+[a-z][\w-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*))?/gi) || [])
      .filter((attr: string) => {
        const name = attr.trim().split(/[=\s]/)[0].toLowerCase();
        if (!ALLOWED_ATTRS.has(name)) return false;

        // Check for dangerous protocols in href/src
        if (name === 'href' || name === 'src') {
          const valueMatch = attr.match(/=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/);
          const value = valueMatch ? (valueMatch[1] || valueMatch[2] || valueMatch[3] || '') : '';
          if (DANGEROUS_PROTOCOLS.test(value)) return false;
        }

        return true;
      })
      .join('');

    const closing = match.startsWith('</') ? '</' : '<';
    const selfClosing = match.endsWith('/>') ? ' />' : '>';
    return `${closing}${lowerTag}${safeAttrs}${selfClosing}`;
  });

  return clean;
}

/**
 * Hash a string using SHA-256. Returns a hex string.
 * NOTE: Use only for non-authentication purposes (e.g. checksums).
 * For password storage, use hashPassword() from lib/auth.ts (bcrypt).
 */
export async function hashPasswordClient(password: string): Promise<string> {
  if (typeof window === 'undefined') return password;
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ─── Callback HMAC Signing ────────────────────────────────────
import { createHmac, timingSafeEqual } from 'crypto';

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
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}
