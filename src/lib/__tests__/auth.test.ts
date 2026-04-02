import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mock Next.js server-only modules before importing auth ───────────────────
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    set: vi.fn(),
    delete: vi.fn(),
    get: vi.fn(),
  })),
}));

vi.mock('../prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../logger', () => ({
  log: vi.fn(),
}));

import {
  hashPassword,
  verifyPassword,
  createToken,
  verifyToken,
  type JWTPayload,
} from '@/lib/auth';

// ─── hashPassword / verifyPassword ───────────────────────────────────────────

describe('hashPassword', () => {
  it('returns a bcrypt hash (starts with $2b$)', async () => {
    const hash = await hashPassword('TestPassword1');
    expect(hash).toMatch(/^\$2[ab]\$/);
  });

  it('produces different hashes for the same password (salted)', async () => {
    const h1 = await hashPassword('SamePassword1');
    const h2 = await hashPassword('SamePassword1');
    expect(h1).not.toBe(h2);
  });
});

describe('verifyPassword', () => {
  it('returns true for the correct password', async () => {
    const hash = await hashPassword('CorrectPassword1');
    expect(await verifyPassword('CorrectPassword1', hash)).toBe(true);
  });

  it('returns false for an incorrect password', async () => {
    const hash = await hashPassword('CorrectPassword1');
    expect(await verifyPassword('WrongPassword1', hash)).toBe(false);
  });
});

// ─── createToken / verifyToken ────────────────────────────────────────────────

describe('createToken / verifyToken', () => {
  const user = { id: 'cluser123', email: 'test@sealand.com', role: 'USER' };

  beforeEach(() => {
    // Provide a test JWT secret so auth.ts does not fall back to the dev default in tests
    process.env.JWT_SECRET = 'test-secret-at-least-32-chars-long!!';
    (process.env as NodeJS.ProcessEnv & { NODE_ENV: string }).NODE_ENV = 'test';
  });

  it('createToken returns a non-empty string', async () => {
    const token = await createToken(user);
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(0);
  });

  it('verifyToken decodes a valid token', async () => {
    const token = await createToken(user);
    const payload = await verifyToken(token);
    expect(payload).not.toBeNull();
    expect((payload as JWTPayload).userId).toBe(user.id);
    expect((payload as JWTPayload).email).toBe(user.email);
    expect((payload as JWTPayload).role).toBe(user.role);
  });

  it('verifyToken returns null for a garbage string', async () => {
    const result = await verifyToken('not.a.valid.token');
    expect(result).toBeNull();
  });

  it('verifyToken returns null for a malformed token', async () => {
    // A token signed with a different algorithm/secret will fail verification
    const malformedJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiJ4In0.bad_signature_here';
    const result = await verifyToken(malformedJwt);
    expect(result).toBeNull();
  });
});
