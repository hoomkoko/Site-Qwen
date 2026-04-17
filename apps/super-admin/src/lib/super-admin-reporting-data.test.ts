import { describe, expect, it } from 'vitest';

import type { BookingRecord } from './super-admin-bookings-data';
import {
  buildChannelPerformanceRows,
  buildTourPerformanceRows,
} from './super-admin-reporting-data';

function booking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id: overrides.id ?? 'bk-1',
    reference: overrides.reference ?? 'REF-1',
    tourTitle: overrides.tourTitle ?? 'Tour',
    tourId: overrides.tourId ?? 'tour-1',
    optionLabel: overrides.optionLabel ?? 'Option',
    customerName: overrides.customerName ?? 'Customer',
    customerEmail: overrides.customerEmail ?? 'customer@example.com',
    status: overrides.status ?? 'confirmed',
    paymentStatus: overrides.paymentStatus ?? 'paid',
    totalAmount: overrides.totalAmount ?? 1000,
    currency: 'TRY',
    formattedTotal: 'TRY 1,000',
    participants: [],
    headcount: 1,
    tourDate: '2026-04-17',
    tourDateLabel: '17 Apr 2026',
    createdAt: overrides.createdAt ?? '2026-04-17T10:00:00.000Z',
    createdAtLabel: '17 Apr',
    updatedAt: overrides.updatedAt ?? '2026-04-17T10:00:00.000Z',
    channel: overrides.channel ?? 'direct',
    notes: '',
    flagged: false,
    cancellationStatus: overrides.cancellationStatus ?? 'active',
    issues: overrides.issues ?? [],
    topIssue: overrides.topIssue ?? null,
  };
}

describe('super-admin-reporting-data', () => {
  it('builds tour performance with net revenue and cancellation rate', () => {
    const rows = buildTourPerformanceRows([
      booking({ id: '1', tourId: 'tour-a', tourTitle: 'Tour A', totalAmount: 2000 }),
      booking({
        id: '2',
        tourId: 'tour-a',
        tourTitle: 'Tour A',
        status: 'cancelled',
        paymentStatus: 'paid',
        totalAmount: 1000,
        createdAt: '2026-04-18T10:00:00.000Z',
      }),
      booking({ id: '3', tourId: 'tour-b', tourTitle: 'Tour B', totalAmount: 1500 }),
    ]);

    expect(rows[0]?.tourTitle).toBe('Tour A');
    expect(rows[0]?.netRevenue).toBe(2000);
    expect(rows[0]?.bookingCount).toBe(2);
    expect(rows[0]?.cancelledBookings).toBe(1);
    expect(rows[0]?.cancellationRate).toBe(50);
    expect(rows[0]?.lastBookedAt).toBe('2026-04-18T10:00:00.000Z');
  });

  it('builds channel performance using cancellation-adjusted net revenue', () => {
    const rows = buildChannelPerformanceRows([
      booking({ id: '1', channel: 'direct', totalAmount: 3000 }),
      booking({ id: '2', channel: 'b2b', totalAmount: 1200 }),
      booking({
        id: '3',
        channel: 'direct',
        status: 'refunded',
        paymentStatus: 'refunded',
        cancellationStatus: 'refunded',
        totalAmount: 500,
      }),
    ]);

    expect(rows[0]?.channel).toBe('direct');
    expect(rows[0]?.netRevenue).toBe(2500);
    expect(rows[1]?.channel).toBe('b2b');
    expect(rows[1]?.netRevenue).toBe(1200);
  });
});
