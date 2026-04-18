import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./admin-gateway', () => ({
  fetchAdminGateway: vi.fn(),
}));

import {
  deriveBookingIssues,
  getBookingDetail,
  getBookingIssueSummary,
  listBookings,
  matchesBookingIssueFilter,
  type BookingRecord,
} from './super-admin-bookings-data';
import { fetchAdminGateway } from './admin-gateway';

const fetchAdminGatewayMock = vi.mocked(fetchAdminGateway);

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
  beforeEach(() => {
    fetchAdminGatewayMock.mockReset();
  });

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

  it('maps storefront booking payloads into super-admin records', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({
      bookings: [
        {
          id: 'cmnvl8w3q000701nrjhtt43b2',
          adultCount: 2,
          childCount: 1,
          infantCount: 0,
          totalPrice: 4500,
          status: 'PAID',
          paymentStatus: 'PAID',
          bookingDate: '2026-04-20T00:00:00.000Z',
          bookingOption: { label: 'Golden Horn Morning Cruise' },
          user: {
            name: 'Ada Lovelace',
            email: 'ada@sealand.test',
          },
          tour: {
            id: 'tour-1',
            title: 'Bosphorus Morning Cruise',
            slug: 'bosphorus-morning-cruise',
          },
          sourceChannel: 'Guest',
          createdAt: '2026-04-18T09:00:00.000Z',
          updatedAt: '2026-04-18T09:30:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 25, total: 1, totalPages: 1 },
    });

    const result = await listBookings();
    const [record] = result.bookings;

    expect(fetchAdminGatewayMock).toHaveBeenCalledWith('/api/admin/bookings?page=1&limit=25');
    expect(record).toMatchObject({
      id: 'cmnvl8w3q000701nrjhtt43b2',
      customerName: 'Ada Lovelace',
      customerEmail: 'ada@sealand.test',
      optionLabel: 'Golden Horn Morning Cruise',
      status: 'confirmed',
      paymentStatus: 'paid',
      headcount: 3,
      tourTitle: 'Bosphorus Morning Cruise',
    });
    expect(record.tourDate).toBe('2026-04-20T00:00:00.000Z');
  });

  it('loads booking detail through the real admin list contract', async () => {
    fetchAdminGatewayMock.mockResolvedValueOnce({
      bookings: [
        {
          id: 'cmnvl8w3q000701nrjhtt43b2',
          adultCount: 2,
          childCount: 0,
          infantCount: 0,
          totalPrice: 4500,
          status: 'PAID',
          paymentStatus: 'PAID',
          bookingDate: '2026-04-20T00:00:00.000Z',
          bookingOption: { label: 'Golden Horn Morning Cruise' },
          bookingAnswers: {
            Dietary: 'Vegetarian',
          },
          user: {
            name: 'Ada Lovelace',
            email: 'ada@sealand.test',
            phone: '+90 555 000 00 00',
          },
          tour: {
            id: 'tour-1',
            title: 'Bosphorus Morning Cruise',
            slug: 'bosphorus-morning-cruise',
            meetingInfo: {
              meetingPoints: [{ address: 'Kabatas Pier' }],
            },
          },
          communications: [
            {
              id: 'mail-1',
              template: 'booking-confirmation',
              status: 'SENT',
              sentAt: '2026-04-18T09:15:00.000Z',
            },
          ],
          refunds: [],
          fraudEvents: [],
          createdAt: '2026-04-18T09:00:00.000Z',
          updatedAt: '2026-04-18T09:30:00.000Z',
        },
      ],
    });

    const detail = await getBookingDetail('cmnvl8w3q000701nrjhtt43b2');

    expect(fetchAdminGatewayMock).toHaveBeenCalledWith(
      '/api/admin/bookings?bookingId=cmnvl8w3q000701nrjhtt43b2&page=1&limit=1'
    );
    expect(detail.customerPhone).toBe('+90 555 000 00 00');
    expect(detail.meetingPoint).toBe('Kabatas Pier');
    expect(detail.specialRequests).toContain('Dietary: Vegetarian');
    expect(detail.timeline[0]?.event).toBe('Email: booking-confirmation');
  });
});
