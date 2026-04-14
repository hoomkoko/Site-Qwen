import Link from 'next/link';

import {
  ControlPageHeader,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import {
  getBookingMetrics,
  listBookings,
  type BookingStatus,
} from '@/lib/super-admin-bookings-data';

import { BookingsTable } from './bookings-table';

export const metadata = {
  title: 'Bookings - SeaLand Super Admin',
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

  const tableQuery = new URLSearchParams();
  if (status) tableQuery.set('status', status);
  if (query) tableQuery.set('query', query);
  if (channel) tableQuery.set('channel', channel);

  return (
    <div className="workspace-page cp-bookings-page">
      <ControlPageHeader
        eyebrow="Overview / Bookings"
        title="Bookings workspace"
        description="Track booking lifecycle, surface pending operations, and resolve customer-impacting issues quickly."
        meta={`${pagination.total.toLocaleString()} bookings total${status ? ` | ${status}` : ''}`}
        actions={
          <Link href="/customers" className="control-secondary-link">
            Customer records
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip cp-bookings-metric-strip">
        <MetricBlock
          label="Total bookings"
          value={pagination.total.toLocaleString()}
          support="Current view scope"
          tone="info"
        />
        <MetricBlock
          label="Confirmed"
          value={metrics.confirmedCount}
          support="Active confirmed bookings"
          tone="success"
        />
        <MetricBlock
          label="Pending"
          value={metrics.pendingCount}
          support="Awaiting operator action"
          tone={metrics.pendingCount > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Revenue (paid)"
          value={metrics.formattedRevenue}
          support="Confirmed payments only"
          tone="default"
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <div className="filter-row">
            {STATUS_FILTERS.map((filter) => (
              <Link
                key={filter.value}
                href={buildUrl({ status: filter.value, page: 1 })}
                className="filter-chip"
                data-active={status === filter.value ? 'true' : 'false'}
                aria-current={status === filter.value ? 'page' : undefined}
              >
                {filter.label}
              </Link>
            ))}
          </div>
        }
        trailing={
          <form method="GET" action="/bookings" className="bookings-search-form">
            {status && <input type="hidden" name="status" value={status} />}
            {channel && <input type="hidden" name="channel" value={channel} />}
            <input
              type="search"
              name="query"
              defaultValue={query}
              className="bookings-search-input"
              placeholder="Search tour, customer, reference"
              aria-label="Search bookings"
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
        }
      />

      <BookingsTable
        bookings={bookings}
        total={pagination.total}
        page={page}
        totalPages={pagination.totalPages}
        baseQuery={tableQuery.toString()}
      />
    </div>
  );
}
