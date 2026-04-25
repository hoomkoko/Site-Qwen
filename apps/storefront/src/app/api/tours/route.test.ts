import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { queryRawMock, tourFindManyMock, tourCountMock } = vi.hoisted(() => ({
  queryRawMock: vi.fn(),
  tourFindManyMock: vi.fn(),
  tourCountMock: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $queryRaw: queryRawMock,
    tour: {
      findMany: tourFindManyMock,
      count: tourCountMock,
    },
  },
}));

vi.mock('@/lib/logger', () => ({
  log: vi.fn(),
}));

import { GET } from './route';

describe('GET /api/tours', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryRawMock.mockResolvedValue([]);
    tourFindManyMock.mockResolvedValue([]);
    tourCountMock.mockResolvedValue(0);
  });

  it('returns 400 for malformed numeric and date filters', async () => {
    const response = await GET(
      new NextRequest('http://localhost/api/tours?minPrice=abc&dateFrom=bad')
    );

    expect(response.status).toBe(400);
    expect(queryRawMock).not.toHaveBeenCalled();
    expect(tourFindManyMock).not.toHaveBeenCalled();
  });

  it('handles SQL metacharacters in search through tagged Prisma SQL', async () => {
    queryRawMock.mockResolvedValueOnce([{ count: BigInt(0) }]).mockResolvedValueOnce([]);

    const response = await GET(
      new NextRequest(
        `http://localhost/api/tours?search=${encodeURIComponent('x\'; DROP TABLE "Tour"; --')}`
      )
    );

    expect(response.status).toBe(200);
    expect(queryRawMock).toHaveBeenCalledTimes(2);
    expect(tourFindManyMock).not.toHaveBeenCalled();
  });
});
