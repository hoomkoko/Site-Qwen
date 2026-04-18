import { Suspense } from 'react';

import Link from 'next/link';

import { SavedViewSelector } from '@/components/bookings';
import { BookingsDataTable } from '@/components/bookings';
import {
  ControlListPageLayout,
  ControlStandardPageHeader,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { buildSuperAdminBreadcrumbs } from '@/components/shell/super-admin-route-inventory';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import {
  getBookingMetrics,
  listBookings,
  type BookingIssueFilter,
  type BookingStatus,
} from '@/lib/super-admin-bookings-data';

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

const ISSUE_FILTERS: { label: string; value: BookingIssueFilter | '' }[] = [
  { label: 'All bookings', value: '' },
  { label: 'Action queue', value: 'actionable' },
  { label: 'Issues', value: 'issue' },
  { label: 'Warnings', value: 'warning' },
  { label: 'Info', value: 'info' },
];

interface PageProps {
  searchParams: Promise<{
    page?: string;
    status?: string;
    issueState?: string;
    query?: string;
    channel?: string;
    flagged?: string;
  }>;
}

export default async function BookingsPage({ searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('bookings');

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const status = (params.status ?? '') as BookingStatus | '';
  const issueState = (params.issueState ?? '') as BookingIssueFilter | '';
  const query = params.query ?? '';
  const channel = params.channel ?? '';

  const { bookings, pagination } = await listBookings({
    page,
    limit: 25,
    status,
    issueState,
    query,
    channel,
  });

  const metrics = getBookingMetrics(bookings);

  function buildUrl(overrides: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    if (overrides.status ?? status) qs.set('status', String(overrides.status ?? status));
    if (overrides.issueState ?? issueState) {
      qs.set('issueState', String(overrides.issueState ?? issueState));
    }
    if (overrides.query ?? query) qs.set('query', String(overrides.query ?? query));
    if (overrides.channel ?? channel) qs.set('channel', String(overrides.channel ?? channel));
    const p = overrides.page ?? page;
    if (Number(p) > 1) qs.set('page', String(p));
    const str = qs.toString();
    return `/bookings${str ? `?${str}` : ''}`;
  }

  const tableQuery = new URLSearchParams();
  if (status) tableQuery.set('status', status);
  if (issueState) tableQuery.set('issueState', issueState);
  if (query) tableQuery.set('query', query);
  if (channel) tableQuery.set('channel', channel);

  return (
    <ControlListPageLayout
      header={
        <ControlStandardPageHeader
          breadcrumbs={buildSuperAdminBreadcrumbs('/bookings')}
          eyebrow="Overview / Bookings"
          title="Bookings workspace"
          description="Run SeaLand booking operations with explicit issue triage, payment visibility, and customer follow-up from one queue."
          meta={`${pagination.total.toLocaleString()} bookings${status ? ` | booking status: ${status}` : ''}${issueState ? ` | issue state: ${issueState}` : ''}`}
          actions={
            <Link href="/bookings?issueState=actionable" className="control-secondary-link">
              Action queue
            </Link>
          }
        />
      }
      filters={
        <>
          <Suspense>
            <SavedViewSelector />
          </Suspense>

          <TableToolbar
            sticky
            leading={
              <div className="bookings-filter-stack">
                <div className="filter-row">
                  {ISSUE_FILTERS.map((filter) => (
                    <Link
                      key={filter.value}
                      href={buildUrl({ issueState: filter.value, page: 1 })}
                      className="filter-chip"
                      data-active={issueState === filter.value ? 'true' : 'false'}
                      aria-current={issueState === filter.value ? 'page' : undefined}
                    >
                      {filter.label}
                    </Link>
                  ))}
                </div>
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
              </div>
            }
            trailing={
              <form method="GET" action="/bookings" className="bookings-search-form">
                {status && <input type="hidden" name="status" value={status} />}
                {issueState && <input type="hidden" name="issueState" value={issueState} />}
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
                {(query || status || issueState || channel) && (
                  <Link href="/bookings" className="control-ghost-button">
                    Clear
                  </Link>
                )}
              </form>
            }
          />
        </>
      }
    >
      <section className="metric-strip cp-metric-strip cp-bookings-metric-strip">
        <MetricBlock
          label="Total bookings"
          value={pagination.total.toLocaleString()}
          support="Current view scope"
          tone="info"
        />
        <MetricBlock
          label="Action queue"
          value={metrics.actionableCount}
          support="Bookings needing triage"
          tone={metrics.actionableCount > 0 ? 'warning' : 'success'}
        />
        <MetricBlock
          label="Payment issues"
          value={metrics.paymentIssueCount}
          support="Failed payment follow-up"
          tone={metrics.paymentIssueCount > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Pending confirmation"
          value={metrics.pendingConfirmationCount}
          support="Bookings awaiting state change"
          tone={metrics.pendingConfirmationCount > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Refund follow-up"
          value={metrics.cancellationFollowUpCount}
          support="Cancelled bookings still paid"
          tone={metrics.cancellationFollowUpCount > 0 ? 'warning' : 'default'}
        />
      </section>

      <BookingsDataTable
        bookings={bookings}
        total={pagination.total}
        page={page}
        totalPages={pagination.totalPages}
        baseQuery={tableQuery.toString()}
      />
    </ControlListPageLayout>
  );
}
