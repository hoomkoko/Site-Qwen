import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}));

vi.mock('@/lib/admin-gateway', () => ({
  AdminGatewayError: class AdminGatewayError extends Error {
    status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  fetchAdminGateway: vi.fn(),
}));

vi.mock('@/lib/super-admin-auth', () => ({
  requireSuperAdminSurfaceAccess: vi.fn(async () => undefined),
}));

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';

import { updateTourStudioAction } from './actions';

const fetchAdminGatewayMock = vi.mocked(fetchAdminGateway);
const revalidatePathMock = vi.mocked(revalidatePath);

describe('updateTourStudioAction', () => {
  beforeEach(() => {
    fetchAdminGatewayMock.mockReset();
    revalidatePathMock.mockReset();
  });

  it('persists admin merchandising metadata from the editor form', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('title', 'Bosphorus Sunset Cruise');
    formData.set('status', 'draft');
    formData.set('isFeatured', 'true');
    formData.set('merchPriority', '7');
    formData.set('listingPosture', 'seasonal-spotlight');

    const result = await updateTourStudioAction({ status: 'idle', message: '' }, formData);

    expect(result.status).toBe('success');
    expect(fetchAdminGatewayMock).toHaveBeenCalledTimes(1);

    const [path, init] = fetchAdminGatewayMock.mock.calls[0] ?? [];
    expect(path).toBe('/api/admin/tours/tour-1');
    expect(init?.method).toBe('PUT');

    const body = JSON.parse(String(init?.body)) as {
      tourContent?: {
        admin?: {
          productLanguage?: string | null;
          merchPriority?: number | null;
          listingPosture?: string | null;
        };
      };
    };

    expect(body.tourContent?.admin).toEqual({
      productLanguage: null,
      merchPriority: 7,
      listingPosture: 'seasonal-spotlight',
    });
    expect(revalidatePathMock).toHaveBeenCalledWith('/tours/tour-1');
  });

  it('parses JSON itinerary rows from the inline repeater payload', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('title', 'Bosphorus Sunset Cruise');
    formData.set('status', 'draft');
    formData.set(
      'itineraryEntries',
      JSON.stringify([
        {
          id: 'itinerary-1',
          title: 'Galata Port',
          description: 'Boarding point',
          duration: '30 min',
          type: 'visit',
          lat: '41.0256',
          lng: '28.9817',
        },
      ])
    );

    const result = await updateTourStudioAction({ status: 'idle', message: '' }, formData);

    expect(result.status).toBe('success');

    const [, init] = fetchAdminGatewayMock.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      itinerary?: Array<Record<string, unknown>>;
    };

    expect(body.itinerary).toEqual([
      {
        title: 'Galata Port',
        description: 'Boarding point',
        duration: '30 min',
        type: 'visit',
        lat: 41.0256,
        lng: 28.9817,
      },
    ]);
  });

  it('recovers nested serialized itinerary rows before sending the update payload', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({} as never);

    const nestedRow = [
      {
        id: 'nested-1',
        title: 'Galata Port',
        description: 'Boarding point',
        duration: '30 min',
        type: 'visit',
        lat: '41.0256',
        lng: '28.9817',
      },
    ];

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('title', 'Bosphorus Sunset Cruise');
    formData.set('status', 'draft');
    formData.set(
      'itineraryEntries',
      JSON.stringify([
        {
          id: 'outer-1',
          title: JSON.stringify(nestedRow),
          description: '',
          duration: '',
          type: 'Stop',
          lat: '',
          lng: '',
        },
      ])
    );

    const result = await updateTourStudioAction({ status: 'idle', message: '' }, formData);

    expect(result.status).toBe('success');

    const [, init] = fetchAdminGatewayMock.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      itinerary?: Array<Record<string, unknown>>;
    };

    expect(body.itinerary).toEqual([
      {
        title: 'Galata Port',
        description: 'Boarding point',
        duration: '30 min',
        type: 'visit',
        lat: 41.0256,
        lng: 28.9817,
      },
    ]);
  });
});
