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

import { updateTourInlineFieldAction, updateTourStudioAction } from './actions';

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

  it('serializes tour-level meeting info from the locations step', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('title', 'Bosphorus Sunset Cruise');
    formData.set('status', 'draft');
    formData.set('meetingType', 'MEET_OR_PICKUP');
    formData.set('pickupDetails', 'Meet at Kabatas or request hotel pickup.');
    formData.set('pickupGeneralAreas', 'on');
    formData.set('allowCustomPickup', 'on');
    formData.set('pickupSpecificLocs', 'Kabatas\nGalataport');
    formData.set('pickupStartValue', '45');
    formData.set('pickupStartUnit', 'minutes');
    formData.set(
      'meetingPoints',
      JSON.stringify([
        {
          id: 'meeting-point-1',
          address: 'Kabatas Pier',
          instructions: 'Wait beside the ferry turnstiles.',
          lat: '41.0337',
          lng: '28.9921',
        },
      ])
    );

    const result = await updateTourStudioAction({ status: 'idle', message: '' }, formData);

    expect(result.status).toBe('success');

    const [, init] = fetchAdminGatewayMock.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      meetingInfo?: Record<string, unknown> | null;
    };

    expect(body.meetingInfo).toEqual({
      meetingType: 'MEET_OR_PICKUP',
      pickupGeneralAreas: true,
      pickupSpecificLocs: ['Kabatas', 'Galataport'],
      allowCustomPickup: true,
      customPickupToggle: true,
      pickupStartValue: 45,
      pickupStartUnit: 'minutes',
      pickupTimingOffset: 45,
      pickupDetails: 'Meet at Kabatas or request hotel pickup.',
      arrivalGuidance: 'Meet at Kabatas or request hotel pickup.',
      meetingPoints: [
        {
          address: 'Kabatas Pier',
          instructions: 'Wait beside the ferry turnstiles.',
          lat: 41.0337,
          lng: 28.9921,
          mapUrl: 'https://www.google.com/maps?q=41.0337%2C28.9921',
        },
      ],
      endAtMeetingPoint: false,
    });
  });

  it('persists location and destination from the locations step', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('title', 'Bosphorus Sunset Cruise');
    formData.set('status', 'draft');
    formData.set('locationId', 'loc-istanbul');
    formData.set('destinationId', 'dest-istanbul');

    const result = await updateTourStudioAction({ status: 'idle', message: '' }, formData);

    expect(result.status).toBe('success');

    const [, init] = fetchAdminGatewayMock.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      locationId?: string | null;
      destinationId?: string | null;
      tourContent?: { taxonomy?: { destinationId?: string | null } };
    };

    expect(body.locationId).toBe('loc-istanbul');
    expect(body.destinationId).toBe('dest-istanbul');
    expect(body.tourContent?.taxonomy?.destinationId).toBe('dest-istanbul');
  });
});

describe('updateTourInlineFieldAction', () => {
  beforeEach(() => {
    fetchAdminGatewayMock.mockReset();
    revalidatePathMock.mockReset();
  });

  it('persists a published lifecycle override for inline status changes', async () => {
    fetchAdminGatewayMock
      .mockResolvedValueOnce({
        id: 'tour-1',
        tourContent: {
          admin: {
            productLanguage: 'English',
          },
        },
      } as never)
      .mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('field', 'status');
    formData.set('value', 'published');

    await updateTourInlineFieldAction(formData);

    expect(fetchAdminGatewayMock).toHaveBeenCalledTimes(2);
    const [, init] = fetchAdminGatewayMock.mock.calls[1] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      status?: string;
      tourContent?: { admin?: Record<string, unknown> };
    };

    expect(body.status).toBe('active');
    expect(body.tourContent?.admin).toEqual({
      productLanguage: 'English',
      lifecycleOverride: 'published',
    });
  });

  it('persists a visible visibility override for inline visibility changes', async () => {
    fetchAdminGatewayMock
      .mockResolvedValueOnce({
        id: 'tour-1',
        tourContent: {
          admin: {
            lifecycleOverride: 'validated',
          },
        },
      } as never)
      .mockResolvedValueOnce({} as never);

    const formData = new FormData();
    formData.set('tourId', 'tour-1');
    formData.set('field', 'visibility');
    formData.set('value', 'visible');

    await updateTourInlineFieldAction(formData);

    expect(fetchAdminGatewayMock).toHaveBeenCalledTimes(2);
    const [, init] = fetchAdminGatewayMock.mock.calls[1] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      status?: string;
      tourContent?: { admin?: Record<string, unknown> };
    };

    expect(body.status).toBe('active');
    expect(body.tourContent?.admin).toEqual({
      lifecycleOverride: 'validated',
      visibilityOverride: 'visible',
    });
  });
});
