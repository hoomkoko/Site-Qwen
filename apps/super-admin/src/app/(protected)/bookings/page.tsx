import Link from 'next/link';

import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import {
  getBookingMetrics,
  listBookings,
  type BookingStatus,
} from '@/lib/super-admin-bookings-data';

import { BookingsTable } from './bookings-table';

export const metadata = {
  title: 'Bookings — SeaLand Super Admin',
};

const STATUS_FILTERS: { label: string; value: BookingStatus | '' }[] = [
  { label: 'All', value: '' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Pending', value: 'pending' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Refunded', value: 'refunded' },
];

interface PageProps {
  searchParams: Promise<{
    page?: string;
    status?: string;
    query?: string;
    channel?: string;
  }>;
}

export default async function BookingsPage({ searchParams }: PageProps) {
  await requireSuperAdminSession();

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const status = (params.status ?? '') as BookingStatus | '';
  const query = params.query ?? '';
  const channel = params.channel ?? '';

  const { bookings, pagination } = await listBookings({
    page,
    limit: 25,
    status,
    query,
    channel,
  });

  const metrics = getBookingMetrics(bookings);

  function buildUrl(overrides: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    if (overrides.status ?? status) qs.set('status', String(overrides.status ?? status));
    if (overrides.query ?? query) qs.set('query', String(overrides.query ?? query));
    if (overrides.channel ?? channel) qs.set('channel', String(overrides.channel ?? channel));
    const p = overrides.page ?? page;
    if (Number(p) > 1) qs.set('page', String(p));
    const str = qs.toString();
    return `/bookings${str ? `?${str}` : ''}`;
  }

  return (
    <div className="workspace-page">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1>Bookings</h1>
          <p className="page-meta">
            {pagination.total.toLocaleString()} booking{pagination.total !== 1 ? 's' : ''} total
            {status && ` · filtered by ${status}`}
          </p>
        </div>
        <div className="page-header-actions">
          <Link href="/customers" className="control-secondary-link">
            Customer records
          </Link>
        </div>
      </div>

      {/* KPI strip */}
      <div className="metric-strip" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="metric-tile">
          <p className="metric-label">Total bookings</p>
          <p className="metric-value">{pagination.total.toLocaleString()}</p>
          <p className="metric-sub">All time, this view</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">Confirmed</p>
          <p className="metric-value">{metrics.confirmedCount}</p>
          <p className="metric-sub">Active bookings</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">Pending</p>
          <p className="metric-value">{metrics.pendingCount}</p>
          <p className="metric-sub">Awaiting action</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">Revenue (paid)</p>
          <p className="metric-value" style={{ fontSize: 'clamp(1.1rem, 1.8vw, 1.6rem)' }}>
            {metrics.formattedRevenue}
          </p>
          <p className="metric-sub">Confirmed payments</p>
        </div>
      </div>

      {/* Filter strip */}
      <div className="filter-strip">
        {/* Status filter pills */}
        <div className="filter-row">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.value}
              href={buildUrl({ status: f.value, page: 1 })}
              className="filter-chip"
              data-active={status === f.value ? 'true' : 'false'}
              aria-current={status === f.value ? 'page' : undefined}
            >
              {f.label}
            </Link>
          ))}
        </div>

        {/* Search form */}
        <form
          method="GET"
          action="/bookings"
          style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}
        >
          {status && <input type="hidden" name="status" value={status} />}
          {channel && <input type="hidden" name="channel" value={channel} />}
          <input
            type="search"
            name="query"
            defaultValue={query}
            placeholder="Search tour, customer, reference…"
            style={{
              padding: '7px 12px',
              border: '1px solid var(--line)',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.8)',
              fontSize: '0.84rem',
              minWidth: 260,
            }}
          />
          <button type="submit" className="control-secondary-link">
            Search
          </button>
          {(query || status || channel) && (
            <Link href="/bookings" className="control-ghost-button">
              Clear
            </Link>
          )}
        </form>
      </div>

      {/* Bookings data table (client component with drawer) */}
      <BookingsTable
        bookings={bookings}
        total={pagination.total}
        page={page}
        totalPages={pagination.totalPages}
      />
    </div>
  );
}
