import { describe, expect, it } from 'vitest';

import {
  extractCreatedStaffUserId,
  extractCreateStaffUserTempPassword,
  normalizeUsersAccessAuditEntries,
  normalizeUsersAccessGatewayUsers,
  normalizeUsersAccessRoleMembers,
} from './super-admin-users-access-utils';

describe('super-admin-users-access-utils', () => {
  it('normalizes gateway user payloads and drops invalid records', () => {
    const users = normalizeUsersAccessGatewayUsers({
      users: [
        {
          id: ' user-1 ',
          name: ' Ayse Kaya ',
          email: ' ayse@sealandtrip.com ',
          role: 'ADMIN',
          createdAt: '2026-04-18T09:00:00.000Z',
        },
        { id: '', role: 'ADMIN' },
        { id: 'user-2', role: null },
        null,
      ],
    });

    expect(users).toEqual([
      {
        id: 'user-1',
        name: 'Ayse Kaya',
        email: 'ayse@sealandtrip.com',
        role: 'ADMIN',
        createdAt: '2026-04-18T09:00:00.000Z',
      },
    ]);
  });

  it('normalizes role members from raw arrays', () => {
    const members = normalizeUsersAccessRoleMembers([
      {
        id: 'user-2',
        name: null,
        email: ' ops@sealandtrip.com ',
        role: 'OPERATIONS_MANAGER',
        createdAt: null,
      },
      { id: 'user-3' },
    ]);

    expect(members).toEqual([
      {
        id: 'user-2',
        name: null,
        email: 'ops@sealandtrip.com',
        role: 'OPERATIONS_MANAGER',
        createdAt: null,
      },
    ]);
  });

  it('normalizes audit entries and replaces invalid metadata with an empty object', () => {
    const entries = normalizeUsersAccessAuditEntries({
      data: [
        {
          id: 'audit-1',
          action: 'CREATE_STAFF_USER',
          userEmail: 'admin@sealandtrip.com',
          targetId: 'user-1',
          createdAt: '2026-04-18T10:00:00.000Z',
          metadata: null,
        },
        {
          id: 'audit-2',
          action: '',
          createdAt: '2026-04-18T11:00:00.000Z',
        },
      ],
    });

    expect(entries).toEqual([
      {
        id: 'audit-1',
        action: 'CREATE_STAFF_USER',
        userEmail: 'admin@sealandtrip.com',
        targetId: 'user-1',
        createdAt: '2026-04-18T10:00:00.000Z',
        metadata: {},
      },
    ]);
  });

  it('extracts a non-empty temporary password from create-user payloads', () => {
    expect(extractCreateStaffUserTempPassword({ tempPassword: ' SL-test-123 ' })).toBe(
      'SL-test-123'
    );
    expect(extractCreateStaffUserTempPassword({ tempPassword: '   ' })).toBeNull();
    expect(extractCreateStaffUserTempPassword(null)).toBeNull();
  });

  it('extracts a created staff user id from gateway payloads', () => {
    expect(extractCreatedStaffUserId({ id: ' user-42 ' })).toBe('user-42');
    expect(extractCreatedStaffUserId({ id: '' })).toBeNull();
    expect(extractCreatedStaffUserId(undefined)).toBeNull();
  });
});
