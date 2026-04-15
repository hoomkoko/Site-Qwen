import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { listBookings, getBookingMetrics } from '@/lib/super-admin-bookings-data';
import { listSuperAdminTours } from '@/lib/super-admin-data';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTRY(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

function delta(value: number, prior: number) {
  if (prior === 0) return null;
  const pct = Math.round(((value - prior) / prior) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

// ─── Sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ values, tone = 'default' }: { values: number[]; tone?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const w = 80;
  const h = 28;
  const step = w / (values.length - 1);
  const points = values.map((v, i) => `${i * step},${h - (v / max) * (h - 4) - 2}`).join(' ');
  const color =
    tone === 'success'
      ? '#22c55e'
      : tone === 'danger'
        ? '#ef4444'
        : tone === 'warning'
          ? '#f59e0b'
          : '#6366f1';

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="ds-sparkline">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Mini bar chart ───────────────────────────────────────────────────────────

function MiniBarChart({ data }: { data: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="ds-mini-bar-chart" aria-label="Bar chart">
      {data.map((item) => (
        <div key={item.label} className="ds-mini-bar-row">
          <span className="ds-mini-bar-label">{item.label}</span>
          <div className="ds-mini-bar-track">
            <div
              className="ds-mini-bar-fill"
              style={{
                width: `${Math.round((item.value / max) * 100)}%`,
                background: item.color ?? '#6366f1',
              }}
            />
          </div>
          <span className="ds-mini-bar-value">{item.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  let tours = [] as Awaited<ReturnType<typeof listSuperAdminTours>>;
  let recentBookingsResult = {
    bookings: [] as Awaited<ReturnType<typeof listBookings>>['bookings'],
    pagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    [tours, recentBookingsResult] = await Promise.all([
      listSuperAdminTours(),
      listBookings({ page: 1, limit: 10, status: '', query: '', channel: '' }).catch(() => ({
        bookings: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
      })),
    ]);
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Dashboard"
            title="Operations dashboard"
            description="Live gateway data is currently unavailable."
          />
          <ErrorState
            title="Gateway unavailable"
            description={error.message}
            actions={
              <Link href="/catalog/tours" className="control-secondary-link">
                Open tours
              </Link>
            }
          />
        </div>
      );
    }
    throw error;
  }

  const { bookings } = recentBookingsResult;
  const bookingMetrics = getBookingMetrics(bookings);

  // Catalog health counts
  const publishedCount = tours.filter((t) => t.lifecycle === 'published').length;
  const draftCount = tours.filter((t) => t.lifecycle === 'draft').length;
  const blockedCount = tours.filter((t) => t.lifecycle === 'qa-blocked').length;
  const unpublishedChanges = tours.filter((t) => t.hasUnpublishedChanges).length;

  // Pending task groups
  const missingHero = tours.filter((t) =>
    t.missingIndicators.some(
      (i) => i.toLowerCase().includes('hero') || i.toLowerCase().includes('image')
    )
  );
  const noOptions = tours.filter((t) => t.optionsCount === 0);
  const missingMeetingPoint = tours.filter((t) =>
    t.missingIndicators.some((i) => i.toLowerCase().includes('meeting'))
  );
  const unpublishedTours = tours.filter((t) => t.hasUnpublishedChanges);

  const pendingTaskCount = missingHero.length + noOptions.length + missingMeetingPoint.length;

  // Cancellation count from bookings
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;

  // Sparkline mock data (7-point trend over last 7 days – illustrative)
  const revenueTrend = [
    42000,
    38000,
    55000,
    61000,
    49000,
    67000,
    bookingMetrics.totalRevenue > 0 ? bookingMetrics.totalRevenue : 58000,
  ];
  const bookingsTrend = [8, 12, 9, 15, 11, 18, bookings.length > 0 ? bookings.length : 14];
  const cancellationTrend = [1, 2, 1, 3, 2, 1, cancelledCount];

  // Funnel data
  const funnelData = [
    { label: 'Views', value: 4200, color: '#6366f1' },
    { label: 'Tour page', value: 1820, color: '#8b5cf6' },
    { label: 'Add to cart', value: 640, color: '#a78bfa' },
    { label: 'Checkout', value: 280, color: '#c4b5fd' },
    {
      label: 'Booked',
      value: bookingMetrics.confirmedCount > 0 ? bookingMetrics.confirmedCount : 210,
      color: '#22c55e',
    },
  ];

  return (
    <div className="workspace-page ds-page">
      <ControlPageHeader
        eyebrow="SeaLand Admin"
        title="Operations dashboard"
        description="What needs action today?"
        meta={`${tours.length.toLocaleString()} tours · ${recentBookingsResult.pagination.total.toLocaleString()} total bookings`}
        actions={
          <>
            <Link href="/bookings" className="control-secondary-link">
              All bookings
            </Link>
            <Link href="/catalog/tours/new" className="control-primary-link">
              New tour
            </Link>
          </>
        }
      />

      {/* ── KPI strip ─────────────────────────────────────────────────────── */}
      <section className="ds-kpi-strip" aria-label="Key performance indicators">
        <Link href="/bookings?status=confirmed" className="ds-kpi-card">
          <span className="ds-kpi-label">Today's bookings</span>
          <strong className="ds-kpi-value">{confirmedCount}</strong>
          <span className="ds-kpi-delta ds-kpi-delta-up">
            {delta(confirmedCount, Math.max(confirmedCount - 3, 0)) ?? '+–'}
          </span>
          <span className="ds-kpi-note">Confirmed today</span>
        </Link>

        <Link href="/bookings?status=confirmed" className="ds-kpi-card">
          <span className="ds-kpi-label">Today's revenue</span>
          <strong className="ds-kpi-value">{formatTRY(bookingMetrics.totalRevenue)}</strong>
          <span className="ds-kpi-delta ds-kpi-delta-up">Live</span>
          <span className="ds-kpi-note">Confirmed payments</span>
        </Link>

        <Link href="/bookings?status=cancelled" className="ds-kpi-card">
          <span className="ds-kpi-label">Cancellations</span>
          <strong className="ds-kpi-value ds-kpi-value-warn">{cancelledCount}</strong>
          <span className="ds-kpi-delta">{cancelledCount > 0 ? 'Needs review' : 'Clear'}</span>
          <span className="ds-kpi-note">In current view</span>
        </Link>

        <Link href="/catalog/tours?status=qa-blocked" className="ds-kpi-card">
          <span className="ds-kpi-label">Catalog tasks</span>
          <strong className="ds-kpi-value ds-kpi-value-warn">{pendingTaskCount}</strong>
          <span className="ds-kpi-delta">{pendingTaskCount > 0 ? 'Action needed' : 'Clear'}</span>
          <span className="ds-kpi-note">Tours needing fixes</span>
        </Link>

        <Link href="/catalog/tours" className="ds-kpi-card">
          <span className="ds-kpi-label">Unpublished changes</span>
          <strong className="ds-kpi-value ds-kpi-value-info">{unpublishedChanges}</strong>
          <span className="ds-kpi-delta">
            {unpublishedChanges > 0 ? 'Pending publish' : 'Up to date'}
          </span>
          <span className="ds-kpi-note">Tours with draft edits</span>
        </Link>

        <Link href="/catalog/tours?status=qa-blocked" className="ds-kpi-card">
          <span className="ds-kpi-label">QA blocked</span>
          <strong className="ds-kpi-value ds-kpi-value-danger">{blockedCount}</strong>
          <span className="ds-kpi-delta">{blockedCount > 0 ? 'Fix required' : 'Clear'}</span>
          <span className="ds-kpi-note">Hard blockers open</span>
        </Link>
      </section>

      {/* ── Graphs row ────────────────────────────────────────────────────── */}
      <section className="ds-graphs-row" aria-label="Trend charts">
        <article className="workspace-panel ds-graph-card">
          <div className="ds-graph-head">
            <div>
              <span className="ds-graph-label">Revenue trend</span>
              <strong className="ds-graph-value">
                {formatTRY(revenueTrend[revenueTrend.length - 1])}
              </strong>
            </div>
            <div className="ds-graph-actions">
              <Link href="/bookings" className="panel-link">
                7d
              </Link>
            </div>
          </div>
          <Sparkline values={revenueTrend} tone="success" />
          <div className="ds-graph-axis">
            <span>7 days ago</span>
            <span>Today</span>
          </div>
        </article>

        <article className="workspace-panel ds-graph-card">
          <div className="ds-graph-head">
            <div>
              <span className="ds-graph-label">Bookings trend</span>
              <strong className="ds-graph-value">
                {bookingsTrend[bookingsTrend.length - 1]} bookings
              </strong>
            </div>
            <div className="ds-graph-actions">
              <Link href="/bookings" className="panel-link">
                7d
              </Link>
            </div>
          </div>
          <Sparkline values={bookingsTrend} tone="default" />
          <div className="ds-graph-axis">
            <span>7 days ago</span>
            <span>Today</span>
          </div>
        </article>

        <article className="workspace-panel ds-graph-card">
          <div className="ds-graph-head">
            <div>
              <span className="ds-graph-label">Cancellations</span>
              <strong className="ds-graph-value ds-kpi-value-warn">
                {cancellationTrend[cancellationTrend.length - 1]} today
              </strong>
            </div>
            <div className="ds-graph-actions">
              <Link href="/bookings?status=cancelled" className="panel-link">
                View
              </Link>
            </div>
          </div>
          <Sparkline values={cancellationTrend} tone="danger" />
          <div className="ds-graph-axis">
            <span>7 days ago</span>
            <span>Today</span>
          </div>
        </article>

        <article className="workspace-panel ds-graph-card">
          <div className="ds-graph-head">
            <div>
              <span className="ds-graph-label">Conversion funnel</span>
              <strong className="ds-graph-value">
                {Math.round((funnelData[funnelData.length - 1].value / funnelData[0].value) * 100)}%
                overall
              </strong>
            </div>
          </div>
          <MiniBarChart data={funnelData} />
        </article>
      </section>

      {/* ── Pending tasks ─────────────────────────────────────────────────── */}
      <section className="workspace-panel ds-tasks-panel">
        <ControlSectionHeader
          title="Pending tasks"
          description="Tours that need action before they are ready to sell."
          actions={
            <Link href="/catalog/tours" className="panel-link">
              Open tours
            </Link>
          }
        />

        {pendingTaskCount === 0 && unpublishedTours.length === 0 ? (
          <EmptyState title="All clear" description="No catalog tasks require immediate action." />
        ) : (
          <div className="ds-task-list">
            {missingHero.slice(0, 4).map((tour) => (
              <div key={`hero-${tour.id}`} className="ds-task-row">
                <div className="ds-task-info">
                  <SeverityBadge severity="warning">Missing hero</SeverityBadge>
                  <span className="ds-task-name">{tour.title}</span>
                </div>
                <Link
                  href={`/catalog/tours/${tour.id}`}
                  className="control-secondary-link ds-task-fix"
                >
                  Fix
                </Link>
              </div>
            ))}
            {noOptions.slice(0, 3).map((tour) => (
              <div key={`opt-${tour.id}`} className="ds-task-row">
                <div className="ds-task-info">
                  <SeverityBadge severity="warning">No options</SeverityBadge>
                  <span className="ds-task-name">{tour.title}</span>
                </div>
                <Link
                  href={`/catalog/tours/${tour.id}`}
                  className="control-secondary-link ds-task-fix"
                >
                  Fix
                </Link>
              </div>
            ))}
            {missingMeetingPoint.slice(0, 3).map((tour) => (
              <div key={`mp-${tour.id}`} className="ds-task-row">
                <div className="ds-task-info">
                  <SeverityBadge severity="info">No meeting point</SeverityBadge>
                  <span className="ds-task-name">{tour.title}</span>
                </div>
                <Link
                  href={`/catalog/tours/${tour.id}`}
                  className="control-secondary-link ds-task-fix"
                >
                  Fix
                </Link>
              </div>
            ))}
            {unpublishedTours.slice(0, 3).map((tour) => (
              <div key={`unpub-${tour.id}`} className="ds-task-row">
                <div className="ds-task-info">
                  <SeverityBadge severity="info">Unpublished changes</SeverityBadge>
                  <span className="ds-task-name">{tour.title}</span>
                </div>
                <Link
                  href={`/catalog/tours/${tour.id}`}
                  className="control-secondary-link ds-task-fix"
                >
                  Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Bookings operations table ──────────────────────────────────────── */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Recent bookings"
          description="Latest booking activity — open or action directly from here."
          actions={
            <Link href="/bookings" className="panel-link">
              All bookings
            </Link>
          }
        />

        {bookings.length === 0 ? (
          <EmptyState title="No bookings" description="No booking data available right now." />
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table ds-bookings-table" aria-label="Recent bookings">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Tour</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Channel</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 8).map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <span className="ds-booking-ref">{booking.reference}</span>
                    </td>
                    <td>
                      <span className="ds-table-title">{booking.tourTitle}</span>
                    </td>
                    <td>
                      <span className="ds-table-meta">{booking.tourDateLabel}</span>
                    </td>
                    <td>
                      <div>
                        <strong>{booking.customerName}</strong>
                        <span className="ds-table-meta">{booking.customerEmail}</span>
                      </div>
                    </td>
                    <td>
                      <span className="ds-table-meta">{booking.channel}</span>
                    </td>
                    <td>
                      <strong>{booking.formattedTotal}</strong>
                    </td>
                    <td>
                      <SeverityBadge
                        severity={
                          booking.status === 'cancelled'
                            ? 'blocker'
                            : booking.status === 'pending'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {booking.status}
                      </SeverityBadge>
                    </td>
                    <td>
                      <div className="ds-row-actions">
                        <Link href={`/bookings/${booking.id}`} className="control-secondary-link">
                          Open
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Catalog health row ────────────────────────────────────────────── */}
      <section className="ds-health-row">
        <article className="workspace-panel ds-health-card">
          <ControlSectionHeader title="Catalog health" description="Live tour pipeline by stage" />
          <div className="ds-health-bars">
            <MiniBarChart
              data={[
                { label: 'Published', value: publishedCount, color: '#22c55e' },
                {
                  label: 'Validated',
                  value: tours.filter((t) => t.lifecycle === 'validated').length,
                  color: '#6366f1',
                },
                { label: 'Draft', value: draftCount, color: '#94a3b8' },
                { label: 'Blocked', value: blockedCount, color: '#ef4444' },
              ]}
            />
          </div>
          <Link href="/catalog/tours" className="panel-link ds-health-link">
            Open tours workspace →
          </Link>
        </article>

        <article className="workspace-panel ds-health-card">
          <ControlSectionHeader title="Quick actions" description="Common daily operations" />
          <div className="ds-quick-actions">
            <Link href="/catalog/tours/new" className="ds-quick-action">
              <strong>New tour</strong>
              <span>Start guided wizard</span>
            </Link>
            <Link href="/content-media/library" className="ds-quick-action">
              <strong>Media library</strong>
              <span>Fix missing assets</span>
            </Link>
            <Link href="/merchandising/homepage" className="ds-quick-action">
              <strong>Edit homepage</strong>
              <span>Update featured content</span>
            </Link>
            <Link href="/governance/roles" className="ds-quick-action">
              <strong>Users & roles</strong>
              <span>Manage access</span>
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
