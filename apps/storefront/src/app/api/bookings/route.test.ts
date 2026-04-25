import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { MockAuthError, requireAuthMock, bookingFindManyMock, bookingCountMock } = vi.hoisted(
  () => ({
    MockAuthError: class MockAuthError extends Error {
      status: number;

      constructor(message: string, status: number) {
        super(message);
        this.status = status;
      }
    },
    requireAuthMock: vi.fn(),
    bookingFindManyMock: vi.fn(),
    bookingCountMock: vi.fn(),
  })
);

vi.mock('@/lib/auth', () => ({
  AuthError: MockAuthError,
  requireAuth: requireAuthMock,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    booking: {
      findMany: bookingFindManyMock,
      count: bookingCountMock,
    },
  },
}));

vi.mock('@/lib/email', () => ({
  sendBookingConfirmation: vi.fn(),
}));

describe('GET /api/bookings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    bookingFindManyMock.mockResolvedValue([]);
    bookingCountMock.mockResolvedValue(0);
  });

  it('does not let content roles read all customer bookings', async () => {
    const { GET } = await import('./route');
    requireAuthMock.mockResolvedValue({ id: 'content-1', role: 'CONTENT_MANAGER' });

    const response = await GET(new NextRequest('http://localhost/api/bookings'));

    expect(response.status).toBe(200);
    expect(bookingFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'content-1' },
        include: expect.objectContaining({ user: false }),
      })
    );
    expect(bookingCountMock).toHaveBeenCalledWith({ where: { userId: 'content-1' } });
  });

  it('allows booking-capable roles to read the operational booking list', async () => {
    const { GET } = await import('./route');
    requireAuthMock.mockResolvedValue({ id: 'support-1', role: 'SUPPORT_AGENT' });

    const response = await GET(new NextRequest('http://localhost/api/bookings'));

    expect(response.status).toBe(200);
    expect(bookingFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        include: expect.objectContaining({
          user: { select: { id: true, name: true, email: true } },
        }),
      })
    );
  });
});
