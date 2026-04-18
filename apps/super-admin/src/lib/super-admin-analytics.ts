import type { BookingRecord } from './super-admin-bookings-data';
import type { SuperAdminTelemetryEvent } from '@sealand/validation';

export const SUPER_ADMIN_WEB_VITAL_BUDGETS = {
  LCP: 2000,
  INP: 200,
  CLS: 0.05,
} as const;

export type SuperAdminWebVitalName = keyof typeof SUPER_ADMIN_WEB_VITAL_BUDGETS;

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

function normalizePath(path: string) {
  if (!path.startsWith('/')) {
    return `/${path}`;
  }

  return path;
}

export function inferSuperAdminSurface(path: string) {
  const normalized = normalizePath(path);

  if (normalized === '/' || normalized.startsWith('/dashboard')) return 'dashboard';
  if (normalized.startsWith('/tours')) return 'tours';
  if (normalized.startsWith('/homepage')) return 'homepage';
  if (normalized.startsWith('/media')) return 'media';
  if (normalized.startsWith('/taxonomy')) return 'taxonomy';
  if (normalized.startsWith('/bookings')) return 'bookings';
  if (normalized.startsWith('/reporting')) return 'reporting';
  if (normalized.startsWith('/users-access')) return 'users-access';
  if (normalized.startsWith('/reviews')) return 'reviews';
  if (normalized.startsWith('/settings')) return 'settings';
  if (normalized.startsWith('/login')) return 'login';

  return 'unknown';
}

function sanitizeSearch(search: string | null | undefined) {
  if (!search) return null;
  return search.startsWith('?') ? search : `?${search}`;
}

export function buildSuperAdminPageViewEvent(input: {
  path: string;
  search?: string | null;
  locale?: string | null;
  referrer?: string | null;
}): SuperAdminTelemetryEvent {
  const path = normalizePath(input.path);

  return {
    type: 'page_view',
    name: 'route_view',
    surface: inferSuperAdminSurface(path),
    path,
    search: sanitizeSearch(input.search),
    occurredAt: new Date().toISOString(),
    metadata: {
      locale: input.locale ?? null,
      referrer: input.referrer ?? null,
    },
  };
}

export function buildSuperAdminRoutePerformanceEvent(input: {
  path: string;
  search?: string | null;
  durationMs: number;
  mode: 'initial-load' | 'client-navigation' | 'web-vitals';
  metrics?: Record<string, number> | null;
  metadata?: Record<string, string | number | boolean | null> | null;
}): SuperAdminTelemetryEvent {
  const path = normalizePath(input.path);

  return {
    type: 'route_performance',
    name: 'route_settled',
    surface: inferSuperAdminSurface(path),
    path,
    search: sanitizeSearch(input.search),
    durationMs: Math.max(0, Math.round(input.durationMs)),
    metrics: input.metrics ?? null,
    occurredAt: new Date().toISOString(),
    metadata: {
      mode: input.mode,
      ...(input.metadata ?? {}),
    },
  };
}

export function buildSuperAdminActionEvent(input: {
  name: string;
  path: string;
  search?: string | null;
  metadata?: Record<string, string | number | boolean | null> | null;
}): SuperAdminTelemetryEvent {
  const path = normalizePath(input.path);

  return {
    type: 'action',
    name: input.name,
    surface: inferSuperAdminSurface(path),
    path,
    search: sanitizeSearch(input.search),
    occurredAt: new Date().toISOString(),
    metadata: input.metadata ?? null,
  };
}
