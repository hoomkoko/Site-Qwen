import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateCsrfToken, validateCsrfToken } from '@/lib/csrf';

describe('signed CSRF tokens', () => {
  const previousSecret = process.env.CSRF_SECRET;
  const previousJwtSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.CSRF_SECRET = 'test-csrf-secret-32-characters-long';
    delete process.env.JWT_SECRET;
  });

  afterEach(() => {
    process.env.CSRF_SECRET = previousSecret;
    process.env.JWT_SECRET = previousJwtSecret;
  });

  it('accepts a matching signed token in cookie and header', async () => {
    const token = await generateCsrfToken();

    expect(token).toContain('.');
    expect(await validateCsrfToken(token, token)).toBe(true);
  });

  it('rejects unsigned, missing, and tampered tokens', async () => {
    const token = await generateCsrfToken();
    const [nonce, signature] = token.split('.');

    expect(await validateCsrfToken('plain-token', 'plain-token')).toBe(false);
    expect(await validateCsrfToken(token, undefined)).toBe(false);
    expect(await validateCsrfToken(`${nonce}.${signature}x`, `${nonce}.${signature}x`)).toBe(false);
  });
});
