import type { BookingRecord } from './super-admin-bookings-data';
import { describe, expect, it } from 'vitest';
import {
  bookingNetAmount,
  buildSuperAdminActionEvent,
  buildSuperAdminPageViewEvent,
  buildSuperAdminRoutePerformanceEvent,
  buildStorefrontFunnelStages,
  calculateNetRevenueAfterCancellation,
  inferSuperAdminSurface,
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

  it('infers telemetry surfaces from primary route paths', () => {
    expect(inferSuperAdminSurface('/dashboard')).toBe('dashboard');
    expect(inferSuperAdminSurface('/settings')).toBe('settings');
    expect(inferSuperAdminSurface('/users-access')).toBe('users-access');
    expect(inferSuperAdminSurface('/taxonomy/categories')).toBe('taxonomy');
  });

  it('builds page-view telemetry events with normalized path and search', () => {
    const event = buildSuperAdminPageViewEvent({
      path: 'settings',
      search: 'tab=workspace',
      locale: 'en',
      referrer: 'https://example.com/dashboard',
    });

    expect(event.type).toBe('page_view');
    expect(event.name).toBe('route_view');
    expect(event.surface).toBe('settings');
    expect(event.path).toBe('/settings');
    expect(event.search).toBe('?tab=workspace');
    expect(event.metadata).toMatchObject({
      locale: 'en',
      referrer: 'https://example.com/dashboard',
    });
  });

  it('builds route-performance and action telemetry events', () => {
    const performanceEvent = buildSuperAdminRoutePerformanceEvent({
      path: '/bookings',
      durationMs: 482.6,
      mode: 'client-navigation',
      metrics: { renderMs: 483 },
    });
    const actionEvent = buildSuperAdminActionEvent({
      name: 'settings_group_saved',
      path: '/settings',
      metadata: { group: 'workspace', changedFields: 3 },
    });

    expect(performanceEvent.type).toBe('route_performance');
    expect(performanceEvent.durationMs).toBe(483);
    expect(performanceEvent.metadata).toMatchObject({ mode: 'client-navigation' });

    expect(actionEvent.type).toBe('action');
    expect(actionEvent.name).toBe('settings_group_saved');
    expect(actionEvent.surface).toBe('settings');
    expect(actionEvent.metadata).toMatchObject({
      group: 'workspace',
      changedFields: 3,
    });
  });

  it('merges web-vitals metadata into route-performance events', () => {
    const event = buildSuperAdminRoutePerformanceEvent({
      path: '/dashboard',
      durationMs: 2010.4,
      mode: 'web-vitals',
      metrics: { LCP: 2010 },
      metadata: {
        metricId: 'v3-123',
        exceeded: true,
      },
    });

    expect(event.durationMs).toBe(2010);
    expect(event.metrics).toMatchObject({ LCP: 2010 });
    expect(event.metadata).toMatchObject({
      mode: 'web-vitals',
      metricId: 'v3-123',
      exceeded: true,
    });
  });
});
