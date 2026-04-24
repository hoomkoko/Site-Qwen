import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findUniqueMock,
  updateMock,
  transactionMock,
  revalidatePathMock,
  requireAdminCapabilityMock,
  createCatalogEntityVersionMock,
  getLatestCatalogEntityVersionMock,
  logAuditMock,
} = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  updateMock: vi.fn(),
  transactionMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  requireAdminCapabilityMock: vi.fn(),
  createCatalogEntityVersionMock: vi.fn(),
  getLatestCatalogEntityVersionMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tour: {
      findUnique: findUniqueMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock('@/lib/auth', () => ({
  AuthError: class AuthError extends Error {
    status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  requireAdminCapability: requireAdminCapabilityMock,
}));

vi.mock('@/lib/api-utils', () => ({
  errorResponse: (message: string, status: number) => Response.json({ error: message }, { status }),
  successResponse: (data: unknown, status = 200) => Response.json(data, { status }),
  logAudit: logAuditMock,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/features/admin/catalog/lib/catalog-version-store', () => ({
  catalogDraftWorkspaceStatuses: ['draft', 'in_review', 'approved', 'scheduled'],
  createCatalogEntityVersion: createCatalogEntityVersionMock,
  getLatestCatalogEntityVersion: getLatestCatalogEntityVersionMock,
}));

import { DELETE } from './route';

describe('DELETE /api/admin/tours/[id]/vertical-video', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    requireAdminCapabilityMock.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@sealand.test',
    });
    findUniqueMock.mockResolvedValue({
      id: 'tour-1',
      title: 'Bosphorus Tour',
      slug: 'bosphorus-tour',
      status: 'draft',
      verticalVideo: 'https://www.instagram.com/reel/CxYz123abc/',
    });
    getLatestCatalogEntityVersionMock.mockResolvedValue({
      snapshot: {
        id: 'tour-1',
        title: 'Bosphorus Tour',
        slug: 'bosphorus-tour',
        status: 'draft',
        verticalVideo: 'https://www.instagram.com/reel/CxYz123abc/',
      },
    });
    createCatalogEntityVersionMock.mockResolvedValue({
      id: 'version-1',
      diffSummary: { changedFields: ['verticalVideo'] },
    });
    updateMock.mockResolvedValue({
      id: 'tour-1',
      slug: 'bosphorus-tour',
      verticalVideo: null,
    });
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback({
        tour: {
          update: updateMock,
        },
      })
    );
  });

  it('nullifies the vertical video and writes audit/version records', async () => {
    const response = await DELETE(
      new Request('http://localhost/api/admin/tours/tour-1/vertical-video') as never,
      {
        params: Promise.resolve({ id: 'tour-1' }),
      }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.verticalVideo).toBeNull();
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 'tour-1' },
      data: { verticalVideo: null },
    });
    expect(createCatalogEntityVersionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'Tour',
        entityId: 'tour-1',
        snapshot: expect.objectContaining({ verticalVideo: null }),
      })
    );
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE_TOUR_VERTICAL_VIDEO',
        metadata: expect.objectContaining({ after: null }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith('/tours/bosphorus-tour');
  });
});
