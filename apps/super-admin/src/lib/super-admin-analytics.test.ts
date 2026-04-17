import type { BookingRecord } from './super-admin-bookings-data';
import { describe, expect, it } from 'vitest';
import {
  bookingNetAmount,
  buildStorefrontFunnelStages,
  calculateNetRevenueAfterCancellation,
} from './super-admin-analytics';

function booking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    id: overrides.id ?? 'bk-1',
    reference: 'REF-1',
    tourTitle: 'Tour',
    tourId: 'tour-1',
    optionLabel: 'Option',
    customerName: 'Customer',
    customerEmail: 'customer@example.com',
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
    channel: 'direct',
    notes: '',
    flagged: false,
    cancellationStatus: 'active',
    issues: [],
    topIssue: null,
  };
}

describe('super-admin-analytics', () => {
  it('calculates booking net amount for confirmed, cancelled, and refunded bookings', () => {
    expect(
      bookingNetAmount(booking({ status: 'confirmed', paymentStatus: 'paid', totalAmount: 2000 }))
    ).toBe(2000);
    expect(
      bookingNetAmount(booking({ status: 'cancelled', paymentStatus: 'paid', totalAmount: 2000 }))
    ).toBe(0);
    expect(
      bookingNetAmount(
        booking({ status: 'refunded', paymentStatus: 'refunded', totalAmount: 2000 })
      )
    ).toBe(-2000);
  });

  it('uses net revenue after cancellation when summing period totals', () => {
    const bookings = [
      booking({ id: '1', status: 'confirmed', paymentStatus: 'paid', totalAmount: 3000 }),
      booking({ id: '2', status: 'completed', paymentStatus: 'partial', totalAmount: 1200 }),
      booking({ id: '3', status: 'cancelled', paymentStatus: 'paid', totalAmount: 800 }),
      booking({ id: '4', status: 'refunded', paymentStatus: 'refunded', totalAmount: 500 }),
    ];

    expect(calculateNetRevenueAfterCancellation(bookings)).toBe(3700);
  });

  it('keeps storefront funnel stage order and non-increasing counts', () => {
    const stages = buildStorefrontFunnelStages({
      homepageVisit: 1000,
      tourPageView: 900,
      addToCart: 500,
      checkout: 450,
      paidBooking: 300,
    });

    expect(stages.map((stage) => stage.key)).toEqual([
      'homepageVisit',
      'tourPageView',
      'addToCart',
      'checkout',
      'paidBooking',
    ]);

    for (let index = 1; index < stages.length; index += 1) {
      expect(stages[index].count).toBeLessThanOrEqual(stages[index - 1].count);
    }
  });
});
