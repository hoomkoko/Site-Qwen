import { describe, expect, it } from 'vitest';

import { deriveAvailabilityCalendar, normalizeWeekdayCode } from './availability-rule-engine';

describe('availability-rule-engine', () => {
  it('normalizes weekday labels and weekday codes into canonical weekday codes', () => {
    expect(normalizeWeekdayCode('Mon')).toBe('MO');
    expect(normalizeWeekdayCode('TU')).toBe('TU');
    expect(normalizeWeekdayCode('Thursday')).toBe('TH');
    expect(normalizeWeekdayCode('sun')).toBe('SU');
    expect(normalizeWeekdayCode('')).toBeNull();
  });

  it('derives available, unscheduled, and blocked days from recurrence plus blackout rules', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-1',
        title: 'Sunrise cruise',
        status: 'active',
        timeSlots: ['09:00', '14:00'],
        scheduleRules: {
          recurrence: {
            frequency: 'selected_days',
            daysOfWeek: ['Mon', 'Wed', 'Fri'],
            startDate: '2026-04-20',
            endDate: '2026-04-26',
          },
          operatingWindows: [
            {
              label: 'Morning',
              daysOfWeek: ['MO', 'WE', 'FR'],
            },
          ],
          blackoutDates: [
            {
              startDate: '2026-04-22',
              reason: 'Maintenance',
            },
          ],
        },
        capacityRules: {
          mode: 'fixed_total',
          maxGuests: 24,
        },
      },
      {
        startDate: '2026-04-20',
        days: 7,
        now: '2026-04-19T12:00:00.000Z',
      }
    );

    expect(calendar.summary.hasRuleCoverage).toBe(true);
    expect(calendar.days.map((day) => [day.date, day.state])).toEqual([
      ['2026-04-20', 'available'],
      ['2026-04-21', 'unscheduled'],
      ['2026-04-22', 'blocked'],
      ['2026-04-23', 'unscheduled'],
      ['2026-04-24', 'available'],
      ['2026-04-25', 'unscheduled'],
      ['2026-04-26', 'unscheduled'],
    ]);
    expect(calendar.days[2]?.reasons[0]).toContain('Maintenance');
  });

  it('blocks every day when a manual sold-out override is enabled', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-3',
        title: 'Private charter',
        status: 'active',
        timeSlots: ['11:00'],
        scheduleRules: {
          recurrence: {
            frequency: 'daily',
            startDate: '2026-04-20',
          },
        },
        optionContent: {
          release: {
            manualSoldOutOverride: true,
          },
        },
      },
      {
        startDate: '2026-04-20',
        days: 3,
      }
    );

    expect(calendar.summary.manualSoldOutOverride).toBe(true);
    expect(calendar.days.every((day) => day.state === 'blocked')).toBe(true);
  });
});
