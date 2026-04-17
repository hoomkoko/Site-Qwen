import type { BookingRecord } from './super-admin-bookings-data';
import { describe, expect, it } from 'vitest';
import {
  buildDayLabels,
  calculatePercentDelta,
  filterBookingsByDateWindow,
  resolveDashboardDateWindow,
  sortTasksByPriorityAndAge,
} from './super-admin-dashboard-logic';

function booking(id: string, createdAt: string): BookingRecord {
  return {
    id,
    reference: `REF-${id}`,
    tourTitle: 'Tour',
    tourId: 'tour-1',
    optionLabel: 'Option',
    customerName: 'Customer',
    customerEmail: 'customer@example.com',
    status: 'confirmed',
    paymentStatus: 'paid',
    totalAmount: 1000,
    currency: 'TRY',
    formattedTotal: 'TRY 1,000',
    participants: [],
    headcount: 1,
    tourDate: '2026-04-17',
    tourDateLabel: '17 Apr 2026',
    createdAt,
    createdAtLabel: '17 Apr',
    updatedAt: createdAt,
    channel: 'direct',
    notes: '',
    flagged: false,
    cancellationStatus: 'active',
    issues: [],
    topIssue: null,
  };
}

describe('super-admin-dashboard-logic', () => {
  it('resolves built-in date range and compare window correctly', () => {
    const now = new Date('2026-04-17T10:00:00.000Z');
    const result = resolveDashboardDateWindow({ range: '7d', compare: 'prev' }, now);

    expect(result.key).toBe('7d');
    expect(result.totalDays).toBe(7);
    expect(result.compareEnabled).toBe(true);
    expect(result.compareFrom).not.toBeNull();
    expect(result.compareTo).not.toBeNull();
  });

  it('normalizes custom date order and keeps inclusive days', () => {
    const now = new Date('2026-04-17T10:00:00.000Z');
    const result = resolveDashboardDateWindow(
      { range: 'custom', from: '2026-04-20', to: '2026-04-18' },
      now
    );

    expect(result.key).toBe('custom');
    expect(result.totalDays).toBe(3);
    expect(result.fromInput).toBe('2026-04-18');
    expect(result.toInput).toBe('2026-04-20');
  });

  it('filters bookings by resolved date window', () => {
    const from = new Date('2026-04-10T00:00:00.000Z');
    const to = new Date('2026-04-12T23:59:59.999Z');
    const bookings = [
      booking('1', '2026-04-09T12:00:00.000Z'),
      booking('2', '2026-04-10T12:00:00.000Z'),
      booking('3', '2026-04-12T19:00:00.000Z'),
      booking('4', '2026-04-13T09:00:00.000Z'),
    ];

    const filtered = filterBookingsByDateWindow(bookings, from, to);
    expect(filtered.map((item) => item.id)).toEqual(['2', '3']);
  });

  it('sorts pending tasks by priority then age', () => {
    const sorted = sortTasksByPriorityAndAge([
      { id: 'b', priority: 2, createdAt: '2026-04-17T10:00:00.000Z' },
      { id: 'a', priority: 1, createdAt: '2026-04-17T11:00:00.000Z' },
      { id: 'c', priority: 1, createdAt: '2026-04-17T09:00:00.000Z' },
    ]);

    expect(sorted.map((item) => item.id)).toEqual(['c', 'a', 'b']);
  });

  it('calculates percent deltas with zero-previous handling', () => {
    expect(calculatePercentDelta(0, 0)).toBe(0);
    expect(calculatePercentDelta(10, 0)).toBe(100);
    expect(calculatePercentDelta(120, 100)).toBe(20);
    expect(calculatePercentDelta(80, 100)).toBe(-20);
  });

  it('builds day labels matching day count', () => {
    const labels = buildDayLabels(new Date('2026-04-15T00:00:00.000Z'), 3);
    expect(labels).toHaveLength(3);
  });
});
