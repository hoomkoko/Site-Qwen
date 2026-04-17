import { normalizeRole } from '@/components/shell/super-admin-route-inventory';
import { buildTourPerformanceRows } from '@/lib/super-admin-reporting-data';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import { bookingNetAmount } from '@/lib/super-admin-analytics';
import { listBookings } from '@/lib/super-admin-bookings-data';
import {
  filterBookingsByDateWindow,
  resolveDashboardDateWindow,
} from '@/lib/super-admin-dashboard-logic';

function toCsvCell(value: string | number | null | undefined) {
  const normalized = value == null ? '' : String(value);
  return `"${normalized.replaceAll('"', '""')}"`;
}

function formatDateInput(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function GET(request: Request) {
  const session = await getSuperAdminSession();
  const role = normalizeRole(session?.role ?? '');

  if (!session || (role !== 'super_admin' && role !== 'finance_reporting')) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') === 'tours' ? 'tours' : 'bookings';
  const channel = searchParams.get('channel') ?? '';
  const window = resolveDashboardDateWindow({
    range: searchParams.get('range') ?? undefined,
    compare: searchParams.get('compare') ?? undefined,
    from: searchParams.get('from') ?? undefined,
    to: searchParams.get('to') ?? undefined,
  });

  const queryStart = window.compareEnabled && window.compareFrom ? window.compareFrom : window.from;
  const result = await listBookings({
    page: 1,
    limit: 500,
    status: '',
    query: '',
    channel,
    dateFrom: formatDateInput(queryStart),
    dateTo: formatDateInput(window.to),
  });

  const bookings = filterBookingsByDateWindow(result.bookings, window.from, window.to);
  let csv = '';

  if (mode === 'tours') {
    const rows = buildTourPerformanceRows(bookings);
    csv = [
      [
        'Tour',
        'Bookings',
        'Paid bookings',
        'Cancelled bookings',
        'Net revenue',
        'Average booking value',
        'Cancellation rate %',
        'Last booked at',
        'Channels',
      ]
        .map(toCsvCell)
        .join(','),
      ...rows.map((row) =>
        [
          row.tourTitle,
          row.bookingCount,
          row.paidBookings,
          row.cancelledBookings,
          row.netRevenue,
          row.averageBookingValue,
          row.cancellationRate,
          row.lastBookedAt,
          row.channels.join(' | '),
        ]
          .map(toCsvCell)
          .join(',')
      ),
    ].join('\n');
  } else {
    csv = [
      [
        'Reference',
        'Tour',
        'Option',
        'Customer',
        'Channel',
        'Booking status',
        'Payment status',
        'Cancellation status',
        'Gross total',
        'Net revenue contribution',
        'Tour date',
        'Booked at',
        'Top issue',
      ]
        .map(toCsvCell)
        .join(','),
      ...bookings.map((booking) =>
        [
          booking.reference,
          booking.tourTitle,
          booking.optionLabel,
          booking.customerName,
          booking.channel,
          booking.status,
          booking.paymentStatus,
          booking.cancellationStatus,
          booking.totalAmount,
          bookingNetAmount(booking),
          booking.tourDate,
          booking.createdAt,
          booking.topIssue?.title ?? '',
        ]
          .map(toCsvCell)
          .join(',')
      ),
    ].join('\n');
  }

  return new Response(csv, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="sealand-report-${mode}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
