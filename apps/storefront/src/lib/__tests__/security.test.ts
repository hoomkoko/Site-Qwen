import { describe, it, expect, beforeEach, afterEach } from 'vitest';

// ─── Tests for pure functions (no Prisma needed) ─────────────────────────────

import {
  sanitizeHtml,
  isValidEmail,
  validatePassword,
  generateSecureId,
  signCallbackPayload,
  verifyCallbackSignature,
} from '@/lib/security';

// ─── sanitizeHtml ─────────────────────────────────────────────────────────────

describe('sanitizeHtml', () => {
  it('returns empty string for falsy input', () => {
    expect(sanitizeHtml('')).toBe('');
  });

  it('strips script tags', () => {
    const result = sanitizeHtml('<p>Hello</p><script>alert("xss")</script>');
    expect(result).not.toContain('<script');
    expect(result).toContain('<p>Hello</p>');
  });

  it('allows safe HTML tags', () => {
    const input = '<h1>Title</h1><p><strong>Bold</strong> and <em>italic</em></p>';
    expect(sanitizeHtml(input)).toBe(input);
  });

  it('strips event handlers', () => {
    const result = sanitizeHtml('<img src="x" onerror="alert(1)" />');
    expect(result).not.toContain('onerror');
  });

  it('strips data attributes', () => {
    const result = sanitizeHtml('<div data-evil="payload">content</div>');
    expect(result).not.toContain('data-evil');
  });

  it('strips styling and target attributes from rich text', () => {
    const result = sanitizeHtml(
      '<p id="x" class="hero" style="color:red"><a href="/tours" target="_blank">Tours</a></p>'
    );
    expect(result).not.toContain(' id=');
    expect(result).not.toContain(' class=');
    expect(result).not.toContain(' style=');
    expect(result).not.toContain(' target=');
    expect(result).toContain('href="/tours"');
  });

  it('strips unsafe javascript URLs', () => {
    const result = sanitizeHtml('<a href="javascript:alert(1)">Bad link</a>');
    expect(result).not.toContain('javascript:');
  });
});

// ─── isValidEmail ─────────────────────────────────────────────────────────────

describe('isValidEmail', () => {
  it.each([
    ['user@example.com', true],
    ['a@b.c', true],
    ['invalid', false],
    ['@no-user.com', false],
    ['no-domain@', false],
    ['spaces in@email.com', false],
  ])('isValidEmail(%s) => %s', (email, expected) => {
    expect(isValidEmail(email)).toBe(expected);
  });
});

// ─── validatePassword ─────────────────────────────────────────────────────────

describe('validatePassword', () => {
  it('returns null for a strong password', () => {
    expect(validatePassword('StrongP1ss')).toBeNull();
  });

  it('rejects short passwords', () => {
    expect(validatePassword('Ab1')).toContain('8 characters');
  });

  it('requires uppercase', () => {
    expect(validatePassword('alllower1')).toContain('uppercase');
  });

  it('requires lowercase', () => {
    expect(validatePassword('ALLUPPER1')).toContain('lowercase');
  });

  it('requires a digit', () => {
    expect(validatePassword('NoDigitsHere')).toContain('number');
  });
});

// ─── generateSecureId ─────────────────────────────────────────────────────────

describe('generateSecureId', () => {
  it('returns a 32-char hex string', () => {
    const id = generateSecureId();
    expect(id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('produces unique values', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateSecureId()));
    expect(ids.size).toBe(100);
  });
});

// ─── HMAC signing ─────────────────────────────────────────────────────────────

describe('signCallbackPayload / verifyCallbackSignature', () => {
  const originalEnv = process.env.CALLBACK_SECRET;

  beforeEach(() => {
    process.env.CALLBACK_SECRET = 'test-hmac-secret-32-chars-long!!';
  });

  afterEach(() => {
    process.env.CALLBACK_SECRET = originalEnv;
  });

  it('sign then verify returns true', () => {
    const ids = ['booking-1', 'booking-2'];
    const sig = signCallbackPayload(ids);
    expect(verifyCallbackSignature(ids, sig)).toBe(true);
  });

  it('verify fails with tampered IDs', () => {
    const sig = signCallbackPayload(['booking-1']);
    expect(verifyCallbackSignature(['booking-2'], sig)).toBe(false);
  });

  it('verify fails with empty signature', () => {
    expect(verifyCallbackSignature(['booking-1'], '')).toBe(false);
  });

  it('signing is order-independent (sorted internally)', () => {
    const s1 = signCallbackPayload(['b', 'a']);
    const s2 = signCallbackPayload(['a', 'b']);
    expect(s1).toBe(s2);
  });

  it('throws when CALLBACK_SECRET is missing', () => {
    delete process.env.CALLBACK_SECRET;
    expect(() => signCallbackPayload(['x'])).toThrow('CALLBACK_SECRET');
  });
});
