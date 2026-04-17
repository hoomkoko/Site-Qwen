import { describe, expect, it } from 'vitest';

import {
  deriveBookingIssues,
  getBookingIssueSummary,
  matchesBookingIssueFilter,
  type BookingRecord,
} from './super-admin-bookings-data';

function booking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  const base: BookingRecord = {
    id: 'bk-1',
    reference: 'SL-1',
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
    createdAt: '2026-04-17T09:00:00.000Z',
    createdAtLabel: '17 Apr, 09:00',
    updatedAt: '2026-04-17T09:00:00.000Z',
    channel: 'direct',
    notes: '',
    flagged: false,
    cancellationStatus: 'active',
    issues: [],
    topIssue: null,
  };

  const next = { ...base, ...overrides };
  if (overrides.issues === undefined) {
    next.issues = deriveBookingIssues(next);
    next.topIssue = next.issues[0] ?? null;
  }

  return next;
}

describe('super-admin-bookings-data', () => {
  it('prioritizes payment failures above softer booking issues', () => {
    const issues = deriveBookingIssues({
      status: 'pending',
      paymentStatus: 'failed',
      flagged: true,
    });

    expect(issues.map((issue) => issue.code)).toEqual([
      'payment-failed',
      'pending-confirmation',
      'support-follow-up',
    ]);
    expect(issues[0]?.severity).toBe('issue');
  });

  it('matches actionable and severity issue filters', () => {
    const record = booking({ status: 'pending', paymentStatus: 'pending' });

    expect(matchesBookingIssueFilter(record, 'actionable')).toBe(true);
    expect(matchesBookingIssueFilter(record, 'warning')).toBe(true);
    expect(matchesBookingIssueFilter(record, 'issue')).toBe(false);
  });

  it('summarizes booking issue counts for operations metrics', () => {
    const summary = getBookingIssueSummary([
      booking({ status: 'pending', paymentStatus: 'paid' }),
      booking({ id: 'bk-2', paymentStatus: 'failed', status: 'pending' }),
      booking({ id: 'bk-3', status: 'cancelled', paymentStatus: 'paid' }),
      booking({ id: 'bk-4', flagged: true }),
    ]);

    expect(summary.actionableCount).toBe(4);
    expect(summary.issueCount).toBe(2);
    expect(summary.paymentIssueCount).toBe(1);
    expect(summary.cancellationFollowUpCount).toBe(1);
    expect(summary.pendingConfirmationCount).toBe(2);
  });
});
