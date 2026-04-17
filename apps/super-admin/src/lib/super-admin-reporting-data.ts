import { bookingNetAmount } from './super-admin-analytics';
import type { BookingRecord } from './super-admin-bookings-data';

export interface ReportingTourPerformanceRow {
  tourId: string;
  tourTitle: string;
  bookingCount: number;
  paidBookings: number;
  cancelledBookings: number;
  netRevenue: number;
  averageBookingValue: number;
  cancellationRate: number;
  lastBookedAt: string | null;
  channels: string[];
}

export interface ReportingChannelPerformanceRow {
  channel: string;
  bookingCount: number;
  paidBookings: number;
  cancelledBookings: number;
  netRevenue: number;
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function buildTourPerformanceRows(
  bookings: readonly BookingRecord[]
): ReportingTourPerformanceRow[] {
  const grouped = new Map<
    string,
    {
      tourId: string;
      tourTitle: string;
      bookingCount: number;
      paidBookings: number;
      cancelledBookings: number;
      netRevenue: number;
      grossConfirmedAmount: number;
      lastBookedAt: string | null;
      channels: Set<string>;
    }
  >();

  for (const booking of bookings) {
    const existing = grouped.get(booking.tourId) ?? {
      tourId: booking.tourId,
      tourTitle: booking.tourTitle,
      bookingCount: 0,
      paidBookings: 0,
      cancelledBookings: 0,
      netRevenue: 0,
      grossConfirmedAmount: 0,
      lastBookedAt: null,
      channels: new Set<string>(),
    };

    existing.bookingCount += 1;
    existing.netRevenue += bookingNetAmount(booking);
    if (booking.status === 'confirmed' || booking.status === 'completed') {
      existing.paidBookings += 1;
      existing.grossConfirmedAmount += booking.totalAmount;
    }
    if (booking.status === 'cancelled' || booking.status === 'refunded') {
      existing.cancelledBookings += 1;
    }
    if (booking.channel) existing.channels.add(booking.channel);
    if (!existing.lastBookedAt || new Date(booking.createdAt) > new Date(existing.lastBookedAt)) {
      existing.lastBookedAt = booking.createdAt;
    }

    grouped.set(booking.tourId, existing);
  }

  return Array.from(grouped.values())
    .map((row) => ({
      tourId: row.tourId,
      tourTitle: row.tourTitle,
      bookingCount: row.bookingCount,
      paidBookings: row.paidBookings,
      cancelledBookings: row.cancelledBookings,
      netRevenue: row.netRevenue,
      averageBookingValue: row.paidBookings
        ? round(row.grossConfirmedAmount / row.paidBookings, 0)
        : 0,
      cancellationRate: row.bookingCount
        ? round((row.cancelledBookings / row.bookingCount) * 100)
        : 0,
      lastBookedAt: row.lastBookedAt,
      channels: Array.from(row.channels).sort(),
    }))
    .sort((left, right) => {
      if (right.netRevenue !== left.netRevenue) return right.netRevenue - left.netRevenue;
      if (right.bookingCount !== left.bookingCount) return right.bookingCount - left.bookingCount;
      return left.tourTitle.localeCompare(right.tourTitle);
    });
}

export function buildChannelPerformanceRows(
  bookings: readonly BookingRecord[]
): ReportingChannelPerformanceRow[] {
  const grouped = new Map<string, ReportingChannelPerformanceRow>();

  for (const booking of bookings) {
    const channel = booking.channel || 'direct';
    const existing = grouped.get(channel) ?? {
      channel,
      bookingCount: 0,
      paidBookings: 0,
      cancelledBookings: 0,
      netRevenue: 0,
    };

    existing.bookingCount += 1;
    existing.netRevenue += bookingNetAmount(booking);
    if (booking.status === 'confirmed' || booking.status === 'completed')
      existing.paidBookings += 1;
    if (booking.status === 'cancelled' || booking.status === 'refunded')
      existing.cancelledBookings += 1;
    grouped.set(channel, existing);
  }

  return Array.from(grouped.values()).sort((left, right) => {
    if (right.netRevenue !== left.netRevenue) return right.netRevenue - left.netRevenue;
    return left.channel.localeCompare(right.channel);
  });
}
