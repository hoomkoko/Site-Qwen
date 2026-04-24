import { describe, expect, it, vi } from 'vitest';

import {
  listTourAvailabilityByDate,
  validateTourOptionSelectionAvailability,
} from '@/lib/option-availability';

const availabilityDate = new Date('2026-05-01T00:00:00.000Z');

const meetingOption = {
  id: 'option-meeting',
  title: 'Meet at pier',
  status: 'active',
  timeSlots: [],
  availabilityNote: null,
  scheduleRules: null,
  capacityRules: { mode: 'fixed', maxGuests: 10 },
};

const pickupOption = {
  id: 'option-pickup',
  title: 'Hotel pickup',
  status: 'active',
  timeSlots: [],
  availabilityNote: null,
  scheduleRules: null,
  capacityRules: { mode: 'fixed', maxGuests: 1 },
};

function createAvailabilityScope(args?: {
  reservations?: Array<{ date: Date; slots: number; optionId: string | null }>;
  tourAvailability?: Array<Record<string, unknown>>;
  optionAvailability?: Array<Record<string, unknown>>;
}) {
  return {
    tour: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'tour-1',
        capacity: 20,
        tourOptions: [meetingOption, pickupOption],
      }),
    },
    tourAvailability: {
      findMany: vi.fn().mockResolvedValue(args?.tourAvailability ?? []),
    },
    tourOptionAvailability: {
      findMany: vi.fn().mockResolvedValue(args?.optionAvailability ?? []),
    },
    cartReservation: {
      findMany: vi.fn().mockResolvedValue(args?.reservations ?? []),
    },
  };
}

describe('validateTourOptionSelectionAvailability', () => {
  it('returns every active option id so PDP option cards can map availability by visible card id', async () => {
    const scope = createAvailabilityScope();
    scope.tour.findUnique.mockResolvedValue({
      id: 'tour-1',
      capacity: 20,
      tourOptions: [
        {
          ...meetingOption,
          id: 'morning-run-a',
          title: 'Morning cruise',
          timeSlots: ['09:00'],
          isDefault: true,
          isPopular: false,
          sortOrder: 1,
        },
        {
          ...meetingOption,
          id: 'morning-run-b',
          title: 'Morning cruise',
          timeSlots: ['09:00'],
          isDefault: false,
          isPopular: false,
          sortOrder: 2,
        },
      ],
    });

    const snapshot = await listTourAvailabilityByDate(scope as never, {
      tourId: 'tour-1',
      from: '2026-05-01',
      to: '2026-05-01',
    });

    expect(snapshot?.availability[0]?.options.map((option) => option.optionId)).toEqual([
      'morning-run-a',
      'morning-run-b',
    ]);
  });

  it('uses the selected option id so one sold-out option does not block another option', async () => {
    const scope = createAvailabilityScope({
      reservations: [{ date: availabilityDate, slots: 1, optionId: 'option-pickup' }],
    });

    const pickupResult = await validateTourOptionSelectionAvailability(scope as never, {
      tourId: 'tour-1',
      date: '2026-05-01',
      requestedSlots: 1,
      optionId: 'option-pickup',
    });

    expect(pickupResult).toMatchObject({
      ok: false,
      reason: 'OPTION_INSUFFICIENT',
      option: {
        optionId: 'option-pickup',
        availableSlots: 0,
      },
    });

    const meetingResult = await validateTourOptionSelectionAvailability(scope as never, {
      tourId: 'tour-1',
      date: '2026-05-01',
      requestedSlots: 2,
      optionId: 'option-meeting',
    });

    expect(meetingResult).toMatchObject({
      ok: true,
      option: {
        optionId: 'option-meeting',
        availableSlots: 10,
      },
    });
  });

  it('returns unavailable options beside available options for the same selected date', async () => {
    const scope = createAvailabilityScope({
      optionAvailability: [
        {
          optionId: 'option-meeting',
          date: availabilityDate,
          totalSlots: 5,
          bookedSlots: 0,
          isBlocked: false,
          note: null,
        },
        {
          optionId: 'option-pickup',
          date: availabilityDate,
          totalSlots: 3,
          bookedSlots: 0,
          isBlocked: true,
          note: 'Pickup unavailable on this date.',
        },
      ],
    });

    const snapshot = await listTourAvailabilityByDate(scope as never, {
      tourId: 'tour-1',
      from: '2026-05-01',
      to: '2026-05-01',
    });

    expect(snapshot?.availability[0]?.options).toEqual([
      expect.objectContaining({
        optionId: 'option-meeting',
        status: 'available',
        availableSlots: 5,
      }),
      expect.objectContaining({
        optionId: 'option-pickup',
        status: 'blocked',
        availableSlots: 0,
        note: 'Pickup unavailable on this date.',
      }),
    ]);
  });

  it('treats draft options as sellable and filters only hidden option statuses from the query', async () => {
    const scope = createAvailabilityScope();
    scope.tour.findUnique.mockResolvedValue({
      id: 'tour-1',
      capacity: 20,
      tourOptions: [{ ...meetingOption, status: 'draft' }],
    });

    const result = await validateTourOptionSelectionAvailability(scope as never, {
      tourId: 'tour-1',
      date: '2026-05-01',
      requestedSlots: 2,
      optionId: 'option-meeting',
    });

    expect(result).toMatchObject({
      ok: true,
      option: {
        optionId: 'option-meeting',
        availableSlots: 10,
      },
    });
    expect(scope.tour.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          tourOptions: expect.objectContaining({
            where: { status: { notIn: ['inactive', 'archived'] } },
          }),
        }),
      })
    );
  });

  it('excludes the current cart item reservation when validating cart quantity updates', async () => {
    const scope = createAvailabilityScope();

    const result = await validateTourOptionSelectionAvailability(scope as never, {
      tourId: 'tour-1',
      date: '2026-05-01',
      requestedSlots: 1,
      optionId: 'option-pickup',
      excludeCartItemIds: ['cart-item-1'],
    });

    expect(result).toMatchObject({ ok: true });
    expect(scope.cartReservation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          cartItemId: { notIn: ['cart-item-1'] },
        }),
      })
    );
  });

  it('blocks the selected option for a dated option-level blackout', async () => {
    const scope = createAvailabilityScope();
    scope.tour.findUnique.mockResolvedValue({
      id: 'tour-1',
      capacity: 20,
      tourOptions: [
        meetingOption,
        {
          ...pickupOption,
          scheduleRules: {
            blackoutDates: [{ startDate: '2026-05-01', endDate: '2026-05-01' }],
          },
        },
      ],
    });

    const result = await validateTourOptionSelectionAvailability(scope as never, {
      tourId: 'tour-1',
      date: '2026-05-01',
      requestedSlots: 1,
      optionId: 'option-pickup',
    });

    expect(result).toMatchObject({
      ok: false,
      reason: 'OPTION_BLOCKED',
      option: {
        optionId: 'option-pickup',
        note: 'Blackout rule blocks this date.',
      },
    });
  });
});
