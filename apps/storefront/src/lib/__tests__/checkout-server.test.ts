import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  log: vi.fn(),
  requireAuth: vi.fn(),
  tourOptionFindMany: vi.fn(),
  userCreate: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  AuthError: class AuthError extends Error {
    status: number;

    constructor(message: string, status = 401) {
      super(message);
      this.status = status;
    }
  },
  requireAuth: mocks.requireAuth,
}));

vi.mock('@/lib/logger', () => ({
  log: mocks.log,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tourOption: {
      findMany: mocks.tourOptionFindMany,
    },
    user: {
      create: mocks.userCreate,
      findUnique: mocks.userFindUnique,
    },
  },
}));

import {
  PICKUP_HOTEL_ADDRESS_QUESTION,
  PICKUP_HOTEL_NAME_QUESTION,
  PICKUP_LATITUDE_ANSWER,
  PICKUP_LONGITUDE_ANSWER,
} from '@/lib/checkout';
import { validatePickupAnswersForCheckoutItems } from '@/lib/checkout-server';

const pickupGeofence = {
  type: 'circle',
  center: { lat: 41.0082, lng: 28.9784 },
  radiusMeters: 500,
};

const pickupOption = {
  id: 'option-pickup',
  meetingOverride: { pickupOverrideEnabled: true },
  optionContent: {
    operations: {
      logisticsMode: 'pickup',
      logistics: {
        pickupGeofence,
      },
    },
  },
};

describe('validatePickupAnswersForCheckoutItems', () => {
  beforeEach(() => {
    mocks.tourOptionFindMany.mockReset();
  });

  it('accepts pickup answers when hotel coordinates are inside the persisted pickup region', async () => {
    mocks.tourOptionFindMany.mockResolvedValue([pickupOption]);

    const result = await validatePickupAnswersForCheckoutItems([
      {
        tourId: 'tour-1',
        option: { id: 'option-pickup', label: 'Hotel pickup' },
        bookingAnswers: {
          [PICKUP_HOTEL_NAME_QUESTION]: 'Pera Palace',
          [PICKUP_HOTEL_ADDRESS_QUESTION]: 'Mesrutiyet Cd. No:52',
          [PICKUP_LATITUDE_ANSWER]: '41.00821',
          [PICKUP_LONGITUDE_ANSWER]: '28.97841',
        },
      },
    ]);

    expect(result).toEqual({ ok: true });
  });

  it('rejects pickup checkout when the selected hotel coordinate is outside the pickup region', async () => {
    mocks.tourOptionFindMany.mockResolvedValue([pickupOption]);

    const result = await validatePickupAnswersForCheckoutItems([
      {
        tourId: 'tour-1',
        option: { id: 'option-pickup', label: 'Hotel pickup' },
        bookingAnswers: {
          [PICKUP_HOTEL_NAME_QUESTION]: 'Pera Palace',
          [PICKUP_HOTEL_ADDRESS_QUESTION]: 'Mesrutiyet Cd. No:52',
          [PICKUP_LATITUDE_ANSWER]: '41.05',
          [PICKUP_LONGITUDE_ANSWER]: '28.9784',
        },
      },
    ]);

    expect(result).toEqual({
      ok: false,
      tourId: 'tour-1',
      message: 'Selected pickup location is outside the configured pickup zone.',
    });
  });

  it('treats a persisted pickup geofence as requiring map coordinates even for legacy option metadata', async () => {
    mocks.tourOptionFindMany.mockResolvedValue([
      {
        id: 'option-pickup',
        meetingOverride: null,
        optionContent: {
          operations: {
            logistics: {
              pickupGeofence,
            },
          },
        },
      },
    ]);

    const result = await validatePickupAnswersForCheckoutItems([
      {
        tourId: 'tour-1',
        option: { id: 'option-pickup', label: 'Hotel pickup' },
        bookingAnswers: {
          [PICKUP_HOTEL_NAME_QUESTION]: 'Pera Palace',
          [PICKUP_HOTEL_ADDRESS_QUESTION]: 'Mesrutiyet Cd. No:52',
        },
      },
    ]);

    expect(result).toEqual({
      ok: false,
      tourId: 'tour-1',
      message: 'Please select your hotel location on the pickup map.',
    });
  });

  it('does not require hotel answers for non-pickup options', async () => {
    mocks.tourOptionFindMany.mockResolvedValue([
      {
        id: 'option-meeting',
        meetingOverride: null,
        optionContent: {
          operations: {
            logisticsMode: 'meeting-point',
            logistics: {
              meetingAddresses: [{ address: 'Karakoy Pier' }],
            },
          },
        },
      },
    ]);

    const result = await validatePickupAnswersForCheckoutItems([
      {
        tourId: 'tour-1',
        option: { id: 'option-meeting', label: 'Meeting point' },
        bookingAnswers: {},
      },
    ]);

    expect(result).toEqual({ ok: true });
  });
});
