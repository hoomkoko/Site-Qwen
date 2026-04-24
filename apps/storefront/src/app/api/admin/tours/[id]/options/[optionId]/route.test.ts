import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  archiveLiveTourOptionMock,
  createCatalogEntityVersionMock,
  findFirstMock,
  getLatestCatalogEntityVersionMock,
  logAuditMock,
  revalidateTourPublicSurfacesMock,
  requireAdminCapabilityMock,
  transactionMock,
  upsertLiveTourOptionFromSnapshotMock,
} = vi.hoisted(() => ({
  archiveLiveTourOptionMock: vi.fn(),
  createCatalogEntityVersionMock: vi.fn(),
  findFirstMock: vi.fn(),
  getLatestCatalogEntityVersionMock: vi.fn(),
  logAuditMock: vi.fn(),
  revalidateTourPublicSurfacesMock: vi.fn(),
  requireAdminCapabilityMock: vi.fn(),
  transactionMock: vi.fn(),
  upsertLiveTourOptionFromSnapshotMock: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tourOption: {
      findFirst: findFirstMock,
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
  logAudit: logAuditMock,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/lib/catalog-cache', () => ({
  revalidateTourPublicSurfaces: revalidateTourPublicSurfacesMock,
}));

vi.mock('@/features/admin/catalog/lib/catalog-release-engine', () => ({
  archiveLiveTourOption: archiveLiveTourOptionMock,
  upsertLiveTourOptionFromSnapshot: upsertLiveTourOptionFromSnapshotMock,
}));

vi.mock('@/features/admin/catalog/lib/catalog-version-store', () => ({
  catalogDraftWorkspaceStatuses: ['draft', 'in_review', 'approved', 'scheduled'],
  createCatalogEntityVersion: createCatalogEntityVersionMock,
  getLatestCatalogEntityVersion: getLatestCatalogEntityVersionMock,
}));

import { DELETE, PUT } from './route';

const existingOption = {
  id: 'option-1',
  tourId: 'tour-1',
  title: 'Morning cruise',
  description: null,
  price: 80,
  childPrice: null,
  originalPrice: null,
  discountPct: null,
  pricingType: 'PER_PERSON',
  isPopular: false,
  isDefault: true,
  greetingLang: null,
  meetingPoint: null,
  cancellationHrs: null,
  reserveNowPay: true,
  sortOrder: 0,
  status: 'active',
  languages: [],
  timeSlots: ['09:00'],
  summaryBullets: [],
  availabilityNote: null,
  meetingOverride: null,
  pricingTiers: null,
  scheduleRules: null,
  capacityRules: null,
  policyOverrides: null,
  optionContent: null,
  createdAt: new Date('2026-04-01T00:00:00.000Z'),
  updatedAt: new Date('2026-04-01T00:00:00.000Z'),
};

describe('admin tour option live synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    requireAdminCapabilityMock.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@sealand.test',
    });
    findFirstMock.mockResolvedValue(existingOption);
    getLatestCatalogEntityVersionMock.mockResolvedValue(null);
    createCatalogEntityVersionMock.mockResolvedValue({ id: 'version-1', versionNumber: 1 });
    upsertLiveTourOptionFromSnapshotMock.mockResolvedValue({
      ...existingOption,
      price: 95,
      timeSlots: ['10:00'],
    });
    archiveLiveTourOptionMock.mockResolvedValue(undefined);
    revalidateTourPublicSurfacesMock.mockResolvedValue(undefined);
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback({ tx: true })
    );
  });

  it('updates the draft snapshot, writes the live option row, and revalidates public tour surfaces', async () => {
    const scheduleRules = {
      recurrence: { frequency: 'daily', startDate: '2026-05-01', endDate: null },
      operatingWindows: [{ startTime: '10:00', endTime: '12:00', daysOfWeek: [] }],
      blackoutDates: [],
    };
    const request = new Request('http://localhost/api/admin/tours/tour-1/options/option-1', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        price: 95,
        timeSlots: ['10:00'],
        scheduleRules,
      }),
    });

    const response = await PUT(request as never, {
      params: Promise.resolve({ id: 'tour-1', optionId: 'option-1' }),
    });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      id: 'option-1',
      tourId: 'tour-1',
      price: 95,
      timeSlots: ['10:00'],
      scheduleRules,
    });
    expect(createCatalogEntityVersionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'TourOption',
        entityId: 'option-1',
        parentEntityId: 'tour-1',
        snapshot: expect.objectContaining({
          price: 95,
          timeSlots: ['10:00'],
          scheduleRules: expect.objectContaining({
            recurrence: expect.objectContaining({
              frequency: 'daily',
              startDate: '2026-05-01',
              endDate: null,
            }),
            operatingWindows: [
              expect.objectContaining({
                startTime: '10:00',
                endTime: '12:00',
              }),
            ],
          }),
        }),
      })
    );
    expect(upsertLiveTourOptionFromSnapshotMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tourId: 'tour-1',
        optionId: 'option-1',
        snapshot: expect.objectContaining({
          price: 95,
          timeSlots: ['10:00'],
          scheduleRules: expect.objectContaining({
            recurrence: expect.objectContaining({
              frequency: 'daily',
              startDate: '2026-05-01',
              endDate: null,
            }),
            operatingWindows: [
              expect.objectContaining({
                startTime: '10:00',
                endTime: '12:00',
              }),
            ],
          }),
        }),
      })
    );
    expect(revalidateTourPublicSurfacesMock).toHaveBeenCalledWith('tour-1');
  });

  it('archives the live option immediately when the admin deletes an option', async () => {
    const request = new Request('http://localhost/api/admin/tours/tour-1/options/option-1', {
      method: 'DELETE',
    });

    const response = await DELETE(request as never, {
      params: Promise.resolve({ id: 'tour-1', optionId: 'option-1' }),
    });

    expect(response.status).toBe(200);
    expect(archiveLiveTourOptionMock).toHaveBeenCalledWith({
      tx: { tx: true },
      tourId: 'tour-1',
      optionId: 'option-1',
    });
    expect(revalidateTourPublicSurfacesMock).toHaveBeenCalledWith('tour-1');
  });
});
