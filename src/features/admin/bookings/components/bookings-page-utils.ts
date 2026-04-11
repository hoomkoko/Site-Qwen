import type { ApiBooking } from '@/lib/api-client';

export const BOOKING_FILTER_DEFAULTS = {
  status: 'all',
  paymentStatus: 'all',
  tourId: 'all',
  upcoming: 'all',
  dateFrom: '',
  dateTo: '',
  bookingId: '',
};

export const BOOKING_STATUS_OPTIONS = [
  'PENDING',
  'PAID',
  'FAILED',
  'EXPIRED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
] as const;

export const PAYMENT_STATUS_OPTIONS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'EXPIRED'] as const;

export function statusTone(status?: string | null) {
  switch (status) {
    case 'PAID':
    case 'CONFIRMED':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'REFUND_PENDING':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'REFUNDED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'FAILED':
    case 'EXPIRED':
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

export function paymentTone(status?: string | null) {
  switch (status) {
    case 'PAID':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'REFUNDED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'EXPIRED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

export function inferSource(booking: ApiBooking) {
  if (booking.promoCode) {
    return 'Promo';
  }

  if (booking.userId) {
    return 'Account';
  }

  return 'Direct';
}

export function formatDateTime(value?: string | null) {
  if (!value) {
    return 'Not recorded';
  }

  return new Date(value).toLocaleString();
}
