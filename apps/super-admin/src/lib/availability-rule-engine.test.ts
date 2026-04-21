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

  it('marks future covered dates as limited when a release window has not opened yet', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-2',
        title: 'Harbor transfer',
        status: 'active',
        timeSlots: ['10:00'],
        scheduleRules: {
          recurrence: {
            frequency: 'daily',
            startDate: '2026-04-20',
          },
        },
        capacityRules: {
          mode: 'fixed_total',
          maxGuests: 12,
          releaseWindowHours: 24,
        },
      },
      {
        startDate: '2026-04-20',
        days: 3,
        now: '2026-04-19T12:00:00.000Z',
      }
    );

    expect(calendar.days.map((day) => day.state)).toEqual(['available', 'limited', 'limited']);
    expect(calendar.days[1]?.reasons[0]).toContain('Release window opens 24h');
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

  it('uses reusable date plans as the date coverage source of truth when they are linked', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-4',
        title: 'Evening cruise',
        status: 'active',
        timeSlots: ['18:30'],
        optionContent: {
          operations: {
            datePlans: [
              {
                id: 'summer-2026',
                label: 'Summer 2026',
                startDate: '2026-06-01',
                endDate: '2026-06-07',
                daysOfWeek: ['MO', 'WE', 'FR'],
                sortOrder: 10,
                isActive: true,
              },
            ],
          },
        },
      },
      {
        startDate: '2026-06-01',
        days: 7,
      }
    );

    expect(calendar.summary.recurrenceSummary).toBe('Date plan · Summer 2026');
    expect(calendar.summary.hasRuleCoverage).toBe(true);
    expect(calendar.days.map((day) => [day.date, day.state])).toEqual([
      ['2026-06-01', 'available'],
      ['2026-06-02', 'unscheduled'],
      ['2026-06-03', 'available'],
      ['2026-06-04', 'unscheduled'],
      ['2026-06-05', 'available'],
      ['2026-06-06', 'unscheduled'],
      ['2026-06-07', 'unscheduled'],
    ]);
  });

  it('covers only dates within the configured month range for monthly plans', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-5',
        title: 'Monthly plan test',
        status: 'active',
        timeSlots: ['10:00'],
        optionContent: {
          operations: {
            datePlans: [
              {
                id: 'summer-monthly',
                label: 'Summer months',
                applicability: 'monthly',
                startDate: '2026-01-01',
                endDate: '2026-12-31',
                monthStart: 6,
                monthEnd: 8,
                daysOfWeek: [],
                sortOrder: 0,
                isActive: true,
              },
            ],
          },
        },
      },
      {
        startDate: '2026-05-30',
        days: 5,
      }
    );

    expect(calendar.days.map((day) => [day.date, day.state])).toEqual([
      ['2026-05-30', 'unscheduled'],
      ['2026-05-31', 'unscheduled'],
      ['2026-06-01', 'available'],
      ['2026-06-02', 'available'],
      ['2026-06-03', 'available'],
    ]);
  });

  it('covers the same month window every year for yearly plans regardless of the start year', () => {
    const calendar = deriveAvailabilityCalendar(
      {
        id: 'option-6',
        title: 'Yearly plan test',
        status: 'active',
        timeSlots: ['10:00'],
        optionContent: {
          operations: {
            datePlans: [
              {
                id: 'annual-spring-summer',
                label: 'Spring\u2013Summer (annual)',
                applicability: 'yearly',
                startDate: '2025-04-01',
                monthStart: 4,
                monthEnd: 9,
                daysOfWeek: [],
                sortOrder: 0,
                isActive: true,
              },
            ],
          },
        },
      },
      {
        startDate: '2026-03-30',
        days: 5,
      }
    );

    expect(calendar.days.map((day) => [day.date, day.state])).toEqual([
      ['2026-03-30', 'unscheduled'],
      ['2026-03-31', 'unscheduled'],
      ['2026-04-01', 'available'],
      ['2026-04-02', 'available'],
      ['2026-04-03', 'available'],
    ]);
  });
});
