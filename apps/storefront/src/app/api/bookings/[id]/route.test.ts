import { beforeEach, describe, expect, it, vi } from 'vitest';

const { MockAuthError, requireAuthMock, requireAdminCapabilityMock, bookingFindUniqueMock } =
  vi.hoisted(() => ({
    MockAuthError: class MockAuthError extends Error {
      status: number;

      constructor(message: string, status: number) {
        super(message);
        this.status = status;
      }
    },
    requireAuthMock: vi.fn(),
    requireAdminCapabilityMock: vi.fn(),
    bookingFindUniqueMock: vi.fn(),
  }));

vi.mock('@/lib/auth', () => ({
  AuthError: MockAuthError,
  requireAuth: requireAuthMock,
  requireAdminCapability: requireAdminCapabilityMock,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    booking: {
      findUnique: bookingFindUniqueMock,
    },
  },
}));

vi.mock('@/lib/email', () => ({
  sendBookingStatusEmail: vi.fn(),
}));

vi.mock('@/lib/option-availability', () => ({
  extractOptionIdFromSelection: vi.fn(),
  validateTourOptionSelectionAvailability: vi.fn(),
}));

import { GET, DELETE } from './route';

describe('/api/bookings/[id] access control', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    bookingFindUniqueMock.mockResolvedValue({
      id: 'booking-1',
      userId: 'customer-b',
      tour: {},
      user: { id: 'customer-b', name: 'Customer B', email: 'b@example.com', phone: null },
    });
  });

  it('returns 403 when a customer requests another customer booking', async () => {
    requireAuthMock.mockResolvedValue({ id: 'customer-a', role: 'CUSTOMER' });

    const response = await GET(new Request('http://localhost/api/bookings/booking-1') as never, {
      params: Promise.resolve({ id: 'booking-1' }),
    });

    expect(response.status).toBe(403);
  });

  it('requires bookings:write for deletion', async () => {
    requireAdminCapabilityMock.mockRejectedValue(new MockAuthError('Forbidden', 403));

    const response = await DELETE(new Request('http://localhost/api/bookings/booking-1') as never, {
      params: Promise.resolve({ id: 'booking-1' }),
    });

    expect(response.status).toBe(403);
    expect(requireAdminCapabilityMock).toHaveBeenCalledWith('bookings:write');
  });
});
