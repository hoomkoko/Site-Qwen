import type { BookingRecord } from './super-admin-bookings-data';

export interface StorefrontFunnelCounts {
  homepageVisit: number;
  tourPageView: number;
  addToCart: number;
  checkout: number;
  paidBooking: number;
}

export interface StorefrontFunnelStage {
  key: keyof StorefrontFunnelCounts;
  label: string;
  count: number;
  dropOffFromPrevious: number | null;
  dropOffPctFromPrevious: number | null;
  conversionPctFromPrevious: number | null;
}

export const STOREFRONT_FUNNEL_LABELS: Readonly<Record<keyof StorefrontFunnelCounts, string>> = {
  homepageVisit: 'Homepage visit',
  tourPageView: 'Tour page view',
  addToCart: 'Add to cart',
  checkout: 'Checkout',
  paidBooking: 'Paid booking',
};

export function bookingNetAmount(booking: BookingRecord) {
  if (booking.status === 'refunded' || booking.paymentStatus === 'refunded') {
    return -Math.abs(booking.totalAmount);
  }

  const paidStatus = booking.paymentStatus === 'paid' || booking.paymentStatus === 'partial';
  const revenueStatus = booking.status === 'confirmed' || booking.status === 'completed';
  return paidStatus && revenueStatus ? booking.totalAmount : 0;
}

export function calculateNetRevenueAfterCancellation(bookings: readonly BookingRecord[]) {
  return bookings.reduce((sum, booking) => sum + bookingNetAmount(booking), 0);
}

export function buildNetRevenueSeries(bookings: readonly BookingRecord[], days: number) {
  const series = Array(days).fill(0) as number[];
  const now = Date.now();

  for (const booking of bookings) {
    const createdAt = new Date(booking.createdAt).getTime();
    if (!Number.isFinite(createdAt)) continue;
    const dayIdx = days - 1 - Math.floor((now - createdAt) / 86_400_000);
    if (dayIdx < 0 || dayIdx >= days) continue;
    series[dayIdx] += bookingNetAmount(booking);
  }

  return series;
}

export function inferStorefrontFunnelCounts(
  bookings: readonly BookingRecord[]
): StorefrontFunnelCounts {
  const paidBooking = bookings.filter((booking) => bookingNetAmount(booking) > 0).length;

  if (paidBooking <= 0) {
    return {
      homepageVisit: 4200,
      tourPageView: 1820,
      addToCart: 640,
      checkout: 280,
      paidBooking: 210,
    };
  }

  const checkout = Math.max(paidBooking, Math.round(paidBooking / 0.75));
  const addToCart = Math.max(checkout, Math.round(checkout / 0.45));
  const tourPageView = Math.max(addToCart, Math.round(addToCart / 0.35));
  const homepageVisit = Math.max(tourPageView, Math.round(tourPageView / 0.42));

  return {
    homepageVisit,
    tourPageView,
    addToCart,
    checkout,
    paidBooking,
  };
}

export function buildStorefrontFunnelStages(
  counts: StorefrontFunnelCounts
): StorefrontFunnelStage[] {
  const orderedKeys: Array<keyof StorefrontFunnelCounts> = [
    'homepageVisit',
    'tourPageView',
    'addToCart',
    'checkout',
    'paidBooking',
  ];

  const normalized = orderedKeys.map((key, index) => {
    const value = Math.max(0, Math.round(counts[key]));
    if (index === 0) return value;
    return Math.min(value, Math.max(0, Math.round(counts[orderedKeys[index - 1]])));
  });

  return orderedKeys.map((key, index) => {
    const count = normalized[index];
    if (index === 0) {
      return {
        key,
        label: STOREFRONT_FUNNEL_LABELS[key],
        count,
        dropOffFromPrevious: null,
        dropOffPctFromPrevious: null,
        conversionPctFromPrevious: null,
      };
    }

    const previous = normalized[index - 1];
    const dropOff = Math.max(0, previous - count);
    return {
      key,
      label: STOREFRONT_FUNNEL_LABELS[key],
      count,
      dropOffFromPrevious: dropOff,
      dropOffPctFromPrevious: previous > 0 ? Math.round((dropOff / previous) * 100) : 0,
      conversionPctFromPrevious: previous > 0 ? Math.round((count / previous) * 100) : 0,
    };
  });
}
