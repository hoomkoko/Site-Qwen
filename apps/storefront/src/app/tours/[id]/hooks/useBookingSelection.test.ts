import { describe, expect, it } from 'vitest';

import {
  resolveAggregateBookingDateConstraints,
  resolveEarliestBookableOptionIndex,
} from './useBookingSelection';

const baseOption = {
  isDefault: false,
  isPopular: false,
  sortOrder: 0,
  availableFrom: null,
  availableUntil: null,
  availableDays: [],
  blackoutDates: [],
};

describe('booking option date selection', () => {
  it('starts on the option with the earliest bookable date instead of the default option', () => {
    const index = resolveEarliestBookableOptionIndex(
      [
        {
          ...baseOption,
          isDefault: true,
          sortOrder: 0,
          availableFrom: '2026-06-10',
        },
        {
          ...baseOption,
          sortOrder: 1,
          availableFrom: '2026-05-15',
        },
      ],
      '2026-05-01'
    );

    expect(index).toBe(1);
  });

  it('uses the earliest date where at least one option can run for the date picker window', () => {
    const constraints = resolveAggregateBookingDateConstraints(
      [
        {
          ...baseOption,
          availableFrom: '2026-05-01',
          availableDays: [1],
          blackoutDates: [{ startDate: '2026-05-04', endDate: '2026-05-04' }],
        },
        {
          ...baseOption,
          availableFrom: '2026-05-03',
          availableDays: [5],
        },
      ],
      '2026-05-01'
    );

    expect(constraints.dateMin).toBe('2026-05-08');
    expect(constraints.dateAvailableDays).toEqual([1, 5]);
    expect(constraints.dateBlackouts).toEqual([]);
  });
});
