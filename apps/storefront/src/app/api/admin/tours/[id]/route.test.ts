import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findUniqueMock,
  updateMock,
  transactionMock,
  revalidatePathMock,
  requireAdminCapabilityMock,
  createCatalogEntityVersionMock,
  getLatestCatalogEntityVersionMock,
  sanitizeTourGalleryMediaSnapshotMock,
  logAuditMock,
} = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  updateMock: vi.fn(),
  transactionMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  requireAdminCapabilityMock: vi.fn(),
  createCatalogEntityVersionMock: vi.fn(),
  getLatestCatalogEntityVersionMock: vi.fn(),
  sanitizeTourGalleryMediaSnapshotMock: vi.fn(),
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
  safeJsonParse: async (req: Request) => req.json(),
  safeParseDate: (value: unknown) => {
    if (!value || typeof value !== 'string') return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  },
  handlePrismaUniqueError: () => null,
  logAudit: logAuditMock,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/features/admin/catalog/lib/catalog-version-store', () => ({
  catalogDraftWorkspaceStatuses: ['draft', 'in_review', 'approved', 'scheduled'],
  createCatalogEntityVersion: createCatalogEntityVersionMock,
  getLatestCatalogEntityVersion: getLatestCatalogEntityVersionMock,
}));

vi.mock('@/lib/gallery-backed-assets', () => ({
  sanitizeTourGalleryMediaSnapshot: sanitizeTourGalleryMediaSnapshotMock,
}));

import { PUT } from './route';

describe('PUT /api/admin/tours/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    requireAdminCapabilityMock.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@sealand.test',
    });

    findUniqueMock.mockResolvedValue({
      id: 'tour-1',
      title: 'Original title',
      slug: 'original-tour',
      status: 'active',
      subtitle: null,
      videoUrl: null,
      verticalVideo: null,
      description: null,
      price: 120,
      durationText: null,
      durationHours: null,
      currency: 'TRY',
      capacity: 20,
      mainImage: null,
      sideImages: [],
      images: [],
      gallery: [],
      badge: null,
      highlights: [],
      itinerary: null,
      includes: [],
      excludes: [],
      pricingType: 'PER_PERSON',
      customTag: null,
      adultPrice: null,
      adultDiscount: null,
      childPrice: null,
      childDiscount: null,
      infantPrice: null,
      infantDiscount: null,
      basePriceDiscount: null,
      isGroupPackage: false,
      isFeatured: false,
      packageTourIds: [],
      comboDiscount: null,
      otaPrice: null,
      importantInfo: [],
      bookingQuestions: null,
      addons: null,
      guideInfo: null,
      meetingInfo: null,
      tourContent: null,
      durationParams: null,
      startDate: null,
      endDate: null,
      categoryId: 'cat-1',
      locationId: 'loc-1',
    });

    getLatestCatalogEntityVersionMock.mockResolvedValue(null);
    sanitizeTourGalleryMediaSnapshotMock.mockImplementation(
      async (_tx: unknown, snapshot: unknown) => snapshot
    );
    createCatalogEntityVersionMock.mockResolvedValue({
      id: 'ver-1',
      diffSummary: { changedFields: ['title', 'slug'] },
    });
    updateMock.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'tour-1',
      ...data,
    }));
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback({
        tour: {
          update: updateMock,
        },
      })
    );
  });

  it('updates the live tour row and revalidates storefront paths', async () => {
    const request = new Request('http://localhost/api/admin/tours/tour-1', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Updated title',
        slug: 'updated-tour',
        status: 'active',
        description: 'Now live on storefront',
        highlights: ['Fresh copy'],
        gallery: ['/uploads/hero.jpg'],
      }),
    });

    const response = await PUT(request as never, {
      params: Promise.resolve({ id: 'tour-1' }),
    });

    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 'tour-1' },
      data: expect.objectContaining({
        title: 'Updated title',
        slug: 'updated-tour',
        status: 'active',
        description: 'Now live on storefront',
        highlights: ['Fresh copy'],
        gallery: ['/uploads/hero.jpg'],
      }),
    });
    expect(createCatalogEntityVersionMock).toHaveBeenCalledTimes(1);
    expect(revalidatePathMock).toHaveBeenCalledWith('/tours/original-tour');
    expect(revalidatePathMock).toHaveBeenCalledWith('/tours/updated-tour');
    expect(logAuditMock).toHaveBeenCalledTimes(1);
  });

  it('preserves newer draft snapshot fields when a partial save updates the tour', async () => {
    getLatestCatalogEntityVersionMock.mockResolvedValue({
      snapshot: {
        id: 'tour-1',
        title: 'Draft title',
        slug: 'original-tour',
        status: 'draft',
        subtitle: 'Draft subtitle',
        description: 'Draft description',
        tourContent: {
          summary: {
            shortDescription: 'Draft short description',
          },
        },
      },
    });

    const request = new Request('http://localhost/api/admin/tours/tour-1', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Retitled from studio',
      }),
    });

    const response = await PUT(request as never, {
      params: Promise.resolve({ id: 'tour-1' }),
    });

    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 'tour-1' },
      data: expect.objectContaining({
        title: 'Retitled from studio',
        subtitle: 'Draft subtitle',
        description: 'Draft description',
        tourContent: {
          summary: {
            shortDescription: 'Draft short description',
          },
        },
      }),
    });
  });

  it('persists destination into tourContent taxonomy and keeps the selected location', async () => {
    const request = new Request('http://localhost/api/admin/tours/tour-1', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        locationId: 'loc-istanbul',
        destinationId: 'dest-istanbul',
      }),
    });

    const response = await PUT(request as never, {
      params: Promise.resolve({ id: 'tour-1' }),
    });

    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 'tour-1' },
      data: expect.objectContaining({
        locationId: 'loc-istanbul',
        tourContent: {
          taxonomy: {
            destinationId: 'dest-istanbul',
          },
        },
      }),
    });
    expect(createCatalogEntityVersionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        snapshot: expect.objectContaining({
          locationId: 'loc-istanbul',
          destinationId: 'dest-istanbul',
          tourContent: {
            taxonomy: {
              destinationId: 'dest-istanbul',
            },
          },
        }),
      })
    );
  });
});
