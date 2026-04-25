import { describe, expect, it } from 'vitest';
import { getAdminCapabilities, hasAdminCapability, type AdminCapability } from '@sealand/auth';

describe('SeaLand admin capability matrix', () => {
  it.each([
    ['SUPER_ADMIN', ['users:manage', 'roles:manage', 'bookings:read', 'bookings:write']],
    ['ADMIN', ['users:manage', 'roles:manage', 'bookings:read', 'bookings:write']],
    ['EDITOR', ['tours:write', 'homepage:manage', 'reviews:moderate']],
    ['CONTENT_MANAGER', ['homepage:manage', 'tours:read', 'gallery:manage']],
    ['OPERATIONS_MANAGER', ['bookings:read', 'bookings:write', 'messages:manage']],
    ['SUPPORT_AGENT', ['bookings:read', 'messages:manage']],
    ['FINANCE_VIEWER', ['bookings:read', 'audit:read']],
  ])('%s exposes its expected operational capabilities', (role, capabilities) => {
    for (const capability of capabilities) {
      expect(hasAdminCapability(role, capability as AdminCapability)).toBe(true);
    }
  });

  it('keeps content-only roles out of users and booking mutation capabilities', () => {
    expect(hasAdminCapability('EDITOR', 'users:manage')).toBe(false);
    expect(hasAdminCapability('EDITOR', 'roles:manage')).toBe(false);
    expect(hasAdminCapability('CONTENT_MANAGER', 'bookings:read')).toBe(false);
    expect(hasAdminCapability('SUPPORT_AGENT', 'bookings:write')).toBe(false);
  });

  it('does not grant customer or guide staff capabilities', () => {
    expect(getAdminCapabilities('CUSTOMER')).toEqual([]);
    expect(getAdminCapabilities('GUIDE')).toEqual([]);
  });
});
