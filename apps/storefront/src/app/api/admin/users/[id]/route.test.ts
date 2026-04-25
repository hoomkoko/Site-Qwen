import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  MockAuthError,
  requireAdminCapabilityMock,
  userFindUniqueMock,
  userUpdateMock,
  logAuditMock,
} = vi.hoisted(() => ({
  MockAuthError: class MockAuthError extends Error {
    status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  requireAdminCapabilityMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  userUpdateMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  AuthError: MockAuthError,
  requireAdminCapability: requireAdminCapabilityMock,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
      update: userUpdateMock,
    },
  },
}));

vi.mock('@/lib/api-utils', () => ({
  errorResponse: (message: string, status: number) => Response.json({ error: message }, { status }),
  successResponse: (data: unknown, status = 200) => Response.json(data, { status }),
  safeJsonParse: async (req: Request) => req.json(),
  logAudit: logAuditMock,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/lib/logger', () => ({
  log: vi.fn(),
}));

import { PUT } from './route';

describe('PUT /api/admin/users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userFindUniqueMock.mockResolvedValue({
      id: 'user-1',
      email: 'catalog@sealand.test',
      role: 'EDITOR',
    });
    userUpdateMock.mockResolvedValue({
      id: 'user-1',
      email: 'catalog@sealand.test',
      role: 'SUPER_ADMIN',
    });
  });

  it('rejects catalog manager role escalation to SUPER_ADMIN', async () => {
    requireAdminCapabilityMock.mockRejectedValue(new MockAuthError('Forbidden', 403));

    const response = await PUT(
      new Request('http://localhost/api/admin/users/user-1', {
        method: 'PUT',
        body: JSON.stringify({ role: 'SUPER_ADMIN' }),
      }) as never,
      { params: Promise.resolve({ id: 'user-1' }) }
    );

    expect(response.status).toBe(403);
    expect(requireAdminCapabilityMock).toHaveBeenCalledWith('roles:manage');
    expect(userUpdateMock).not.toHaveBeenCalled();
  });

  it('prevents admins from removing their own staff access', async () => {
    requireAdminCapabilityMock.mockResolvedValue({
      id: 'user-1',
      email: 'admin@sealand.test',
      role: 'SUPER_ADMIN',
    });

    const response = await PUT(
      new Request('http://localhost/api/admin/users/user-1', {
        method: 'PUT',
        body: JSON.stringify({ role: 'CUSTOMER' }),
      }) as never,
      { params: Promise.resolve({ id: 'user-1' }) }
    );

    expect(response.status).toBe(400);
    expect(userUpdateMock).not.toHaveBeenCalled();
  });
});
