import { redirect } from 'next/navigation';
import type { AdminReviewsResponse } from '@sealand/admin-sdk';
import Link from 'next/link';

import { normalizeRole, type StaffRole } from '@/components/shell/super-admin-route-inventory';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { DashboardDateRange } from '@/components/workspace/dashboard-date-range';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import {
  bookingNetAmount,
  buildStorefrontFunnelStages,
  calculateNetRevenueAfterCancellation,
  inferStorefrontFunnelCounts,
} from '@/lib/super-admin-analytics';
import { listBookings, type BookingIssue } from '@/lib/super-admin-bookings-data';
import { listSuperAdminTours } from '@/lib/super-admin-data';
import {
  buildDailyRateSeries,
  buildDailySeries,
  buildDayLabels,
  calculatePercentDelta,
  filterBookingsByDateWindow,
  resolveDashboardDateWindow,
  sortTasksByPriorityAndAge,
  type DashboardTaskOrderInput,
} from '@/lib/super-admin-dashboard-logic';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import { getHomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';

type Tone = 'success' | 'danger' | 'warning' | 'default';
type Sev = 'blocker' | 'warning' | 'info';

interface TaskRow extends DashboardTaskOrderInput {
  title: string;
  category: string;
  status: string;
  owner: string;
  context: string;
  ageLabel: string;
  href: string;
  severity: Sev;
}

interface DashboardPageProps {
  searchParams: Promise<{ range?: string; compare?: string; from?: string; to?: string }>;
}

function formatTRY(value: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value);
}

function ageLabel(iso?: string | null) {
  if (!iso) return '-';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '-';
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 60) return `${Math.max(0, mins)}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function deltaLabel(compare: boolean, current: number, previous: number) {
  if (!compare) return 'Compare off';
  const delta = calculatePercentDelta(current, previous);
  return `${delta > 0 ? '+' : ''}${delta}% vs previous period`;
}

function toDashboardSeverity(issue: BookingIssue): Sev {
  if (issue.severity === 'issue') return 'blocker';
  return issue.severity;
}

function summary(values: number[]) {
  const total = values.reduce((a, b) => a + b, 0);
  const avg = Math.round((total / Math.max(values.length, 1)) * 10) / 10;
  let best = 0;
  let weak = 0;
  values.forEach((value, idx) => {
    if (value > values[best]) best = idx;
    if (value < values[weak]) weak = idx;
  });
  return { total, avg, best, weak, bestValue: values[best] ?? 0, weakValue: values[weak] ?? 0 };
}

function MiniLineChart({
  labels,
  data,
  compareData,
  tone = 'default',
  formatValue,
}: {
  labels: string[];
  data: number[];
  compareData?: number[] | null;
  tone?: Tone;
  formatValue?: (value: number) => string;
}) {
  if (data.length < 2) return null;
  const all = [...data, ...(compareData ?? [])];
  const max = Math.max(...all, 1);
  const min = Math.min(...all, 0);
  const span = max - min || 1;
  const w = 520;
  const h = 126;
  const p = { t: 12, r: 12, b: 22, l: 12 };
  const pw = w - p.l - p.r;
  const ph = h - p.t - p.b;
  const step = pw / (data.length - 1);
  const stroke =
    tone === 'success'
      ? '#1e7a57'
      : tone === 'danger'
        ? '#a13f33'
        : tone === 'warning'
          ? '#926712'
          : '#2e5b8a';
  const toPoints = (arr: number[]) =>
    arr.map((v, i) => `${p.l + i * step},${p.t + ph - ((v - min) / span) * ph}`).join(' ');

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="ds-line-chart" aria-hidden="true">
      {[0, 0.5, 1].map((f) => (
        <line
          key={f}
          x1={p.l}
          y1={p.t + ph * (1 - f)}
          x2={w - p.r}
          y2={p.t + ph * (1 - f)}
          stroke="rgba(16,32,48,0.08)"
          strokeWidth="1"
        />
      ))}
      {compareData?.length ? (
        <polyline
          points={toPoints(compareData)}
          fill="none"
          stroke="rgba(16,32,48,0.35)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
      ) : null}
      <polyline
        points={toPoints(data)}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <text x={p.l} y={h - 4} fontSize="9" fill="rgba(16,32,48,0.5)">
        {labels[0]}
      </text>
      <text x={w - p.r} y={h - 4} fontSize="9" fill="rgba(16,32,48,0.5)" textAnchor="end">
        {labels[labels.length - 1]}
      </text>
      {formatValue ? (
        <text x={p.l} y={p.t + 8} fontSize="9" fill="rgba(16,32,48,0.5)">
          {formatValue(max)}
        </text>
      ) : null}
    </svg>
  );
}

function Funnel({ stages }: { stages: ReturnType<typeof buildStorefrontFunnelStages> }) {
  const max = Math.max(...stages.map((s) => s.count), 1);
  const first = stages[0]?.count ?? 0;

  return (
    <div className="ds-funnel" role="list" aria-label="Storefront funnel">
      {stages.map((s, i) => {
        const fromFirst = first ? Math.round((s.count / first) * 100) : 0;
        return (
          <div key={s.key} className="ds-funnel-row" role="listitem">
            <div className="ds-funnel-row-head">
              <span className="ds-funnel-step">{i + 1}</span>
              <span className="ds-funnel-label">{s.label}</span>
              <div className="ds-funnel-metrics">
                <span className="ds-funnel-count">{s.count.toLocaleString()}</span>
                {i > 0 ? (
                  <>
                    <span className="ds-funnel-badge ds-funnel-badge-conv">
                      {s.conversionPctFromPrevious ?? 0}% conv
                    </span>
                    <span className="ds-funnel-badge ds-funnel-badge-drop">
                      −{s.dropOffPctFromPrevious ?? 0}% drop
                    </span>
                  </>
                ) : (
                  <span className="ds-funnel-badge ds-funnel-badge-entry">Entry</span>
                )}
              </div>
            </div>
            <div className="ds-funnel-bar-row">
              <div className="ds-funnel-bar-wrap">
                <div
                  className="ds-funnel-bar"
                  style={{ width: `${Math.max(4, Math.round((s.count / max) * 100))}%` }}
                />
              </div>
              {i > 0 && (
                <div className="ds-funnel-hover-detail" role="tooltip">
                  <span>
                    Drop-off: <strong>{s.dropOffFromPrevious ?? 0}</strong> (
                    {s.dropOffPctFromPrevious ?? 0}%)
                  </span>
                  <span>
                    Conversion from prev: <strong>{s.conversionPctFromPrevious ?? 0}%</strong>
                  </span>
                  <span>
                    From start: <strong>{fromFirst}%</strong>
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const EMPHASIS: Record<StaffRole, readonly string[]> = {
  super_admin: ['pending', 'issues', 'reviews', 'recent'],
  catalog_manager: ['tours', 'pending', 'reviews'],
  media_manager: ['tours', 'pending'],
  booking_operations: ['issues', 'recent', 'pending'],
  finance_reporting: ['revenue', 'bookings', 'cancellation', 'funnel'],
  support_content: ['reviews', 'pending', 'recent'],
};

const ACTIONS: Array<{
  key: string;
  href: string;
  label: string;
  helper: string;
  roles: readonly StaffRole[];
}> = [
  {
    key: 'tour',
    href: '/tours/new',
    label: 'Create new tour',
    helper: 'Start guided setup',
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'home',
    href: '/homepage',
    label: 'Open homepage editor',
    helper: 'Edit homepage draft',
    roles: ['super_admin', 'catalog_manager'],
  },
  {
    key: 'bookings',
    href: '/bookings?status=pending',
    label: 'Open bookings needing action',
    helper: 'Review issue queue',
    roles: ['super_admin', 'booking_operations', 'finance_reporting', 'support_content'],
  },
  {
    key: 'reviews',
    href: '/reviews',
    label: 'Moderate reviews',
    helper: 'Approve or reject',
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'media',
    href: '/media?tab=review',
    label: 'Open media issues',
    helper: 'Repair broken assets',
    roles: ['super_admin', 'media_manager', 'catalog_manager'],
  },
];

export async function DashboardPageContent({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const window = resolveDashboardDateWindow(params);

  const [sessionRes, toursRes, bookingsRes, reviewsRes, homepageRes] = await Promise.allSettled([
    getSuperAdminSession(),
    listSuperAdminTours(),
    listBookings({ page: 1, limit: 240, status: '', query: '', channel: '' }),
    fetchAdminGateway<AdminReviewsResponse>('/api/admin/reviews?status=pending&limit=40&page=1'),
    getHomepageMerchandisingWorkspace(),
  ]);

  if (bookingsRes.status === 'rejected') {
    if (bookingsRes.reason instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Dashboard"
            title="Dashboard"
            description="Live gateway data is currently unavailable."
          />
          <ErrorState
            title="Bookings gateway unavailable"
            description={bookingsRes.reason.message}
            actions={
              <Link href="/bookings" className="control-secondary-link">
                Open bookings
              </Link>
            }
          />
        </div>
      );
    }
    throw bookingsRes.reason;
  }

  const role =
    sessionRes.status === 'fulfilled'
      ? normalizeRole(sessionRes.value?.role ?? 'super_admin')
      : ('super_admin' as StaffRole);
  const emphasis = new Set(EMPHASIS[role] ?? EMPHASIS.super_admin);
  const quickActions = ACTIONS.filter((action) => action.roles.includes(role));

  const tours = toursRes.status === 'fulfilled' ? toursRes.value : [];
  const bookings = bookingsRes.value.bookings;
  const reviews = reviewsRes.status === 'fulfilled' ? reviewsRes.value : null;
  const homepage = homepageRes.status === 'fulfilled' ? homepageRes.value : null;

  const toursError = toursRes.status === 'rejected';
  const reviewsError = reviewsRes.status === 'rejected';
  const homepageError = homepageRes.status === 'rejected';

  const currentBookings = filterBookingsByDateWindow(bookings, window.from, window.to);
  const previousBookings =
    window.compareEnabled && window.compareFrom && window.compareTo
      ? filterBookingsByDateWindow(bookings, window.compareFrom, window.compareTo)
      : [];
  const labels = buildDayLabels(window.from, window.totalDays);

  const netRevenue = calculateNetRevenueAfterCancellation(currentBookings);
  const netRevenuePrev = calculateNetRevenueAfterCancellation(previousBookings);
  const bookingCount = currentBookings.length;
  const bookingPrev = previousBookings.length;
  const cancelled = currentBookings.filter((b) => b.status === 'cancelled').length;
  const cancelledPrev = previousBookings.filter((b) => b.status === 'cancelled').length;
  const cancellationRate = bookingCount ? Math.round((cancelled / bookingCount) * 1000) / 10 : 0;
  const cancellationRatePrev = bookingPrev
    ? Math.round((cancelledPrev / bookingPrev) * 1000) / 10
    : 0;

  const bookingIssues = bookings
    .map((booking) => {
      const issue = booking.topIssue;
      return issue ? { booking, ...issue } : null;
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const pendingReviews = (reviews?.reviews ?? []).filter(
    (review) =>
      review.moderationState === 'pending' || (review as { status?: string }).status === 'pending'
  );
  const pendingReviewMediaCount = pendingReviews.filter(
    (review) => (review.photoCount ?? 0) > 0
  ).length;

  const brokenMediaTours = tours.filter((tour) => tour.mediaHealth === 'issue');
  const unpublishedHomepageChanges = homepage?.pendingChanges ?? [];
  const draftTours = tours.filter((tour) => tour.lifecycle === 'draft');
  const lowReadinessTours = tours.filter((tour) => tour.readinessScore < 60);
  const staleThreshold = window.to.getTime() - 45 * 86400000;
  const staleTours = tours.filter((tour) => {
    if (!tour.updatedAt) return false;
    const ts = new Date(tour.updatedAt).getTime();
    return Number.isFinite(ts) && ts < staleThreshold;
  });

  const pendingTaskSeed = [
    ...bookingIssues.slice(0, 12).map((item) => ({
      id: `bk-${item.booking.id}`,
      priority: 1,
      createdAt: item.booking.createdAt,
      title: `Booking issue - ${item.booking.reference}`,
      category: 'Booking issues',
      status: item.title,
      owner: 'Booking Operations',
      context: `${item.booking.customerName} - ${item.booking.channel}`,
      ageLabel: ageLabel(item.booking.createdAt),
      href: `/bookings/${item.booking.id}`,
      severity: toDashboardSeverity(item),
    })),
    ...pendingReviews.slice(0, 12).map((review) => ({
      id: `rv-${review.id}`,
      priority: 2,
      createdAt: review.createdAt,
      title: `Review moderation - ${(review.user?.name ?? 'Guest').trim() || 'Guest review'}`,
      category: 'Reviews pending approval',
      status: (review.photoCount ?? 0) > 0 ? 'Media moderation pending' : 'Pending moderation',
      owner: 'Support / Content Assistant',
      context: review.tour?.title ?? 'Storefront review',
      ageLabel: ageLabel(review.createdAt),
      href: '/reviews',
      severity: (review.photoCount ?? 0) > 0 ? 'warning' : 'info',
    })),
    ...brokenMediaTours.slice(0, 8).map((tour) => ({
      id: `md-${tour.id}`,
      priority: 3,
      createdAt: tour.updatedAt,
      title: `Broken media - ${tour.title}`,
      category: 'Broken media',
      status: 'Asset repair needed',
      owner: 'Media Manager',
      context: tour.mediaHealthHint,
      ageLabel: ageLabel(tour.updatedAt),
      href: `/tours/${tour.id}?section=media`,
      severity: 'warning' as const,
    })),
    ...unpublishedHomepageChanges.slice(0, 8).map((change, idx) => ({
      id: `hp-${idx}`,
      priority: 4,
      title: `Homepage draft - ${change}`,
      category: 'Unpublished homepage changes',
      status: 'Draft not published',
      owner: 'Catalog Manager',
      context: 'Homepage merchandising workspace',
      ageLabel: '-',
      href: '/homepage',
      severity: 'info' as const,
    })),
    ...draftTours.slice(0, 8).map((tour) => ({
      id: `dr-${tour.id}`,
      priority: 5,
      createdAt: tour.updatedAt,
      title: `Draft tour - ${tour.title}`,
      category: 'Draft tours needing completion',
      status: `${tour.readinessScore}% readiness`,
      owner: tour.ownerLabel,
      context: `${tour.optionsCount} options`,
      ageLabel: ageLabel(tour.updatedAt),
      href: `/tours/${tour.id}`,
      severity: 'info' as const,
    })),
    ...lowReadinessTours.slice(0, 8).map((tour) => ({
      id: `lr-${tour.id}`,
      priority: 6,
      createdAt: tour.updatedAt,
      title: `Low readiness - ${tour.title}`,
      category: 'Low-readiness tours',
      status: `${tour.readinessScore}% readiness`,
      owner: tour.ownerLabel,
      context: tour.missingIndicators.slice(0, 2).join(', ') || 'Quality issue',
      ageLabel: ageLabel(tour.updatedAt),
      href: `/tours/${tour.id}`,
      severity: 'warning' as const,
    })),
    ...staleTours.slice(0, 8).map((tour) => ({
      id: `st-${tour.id}`,
      priority: 7,
      createdAt: tour.updatedAt,
      title: `Stale content - ${tour.title}`,
      category: 'Stale content warnings',
      status: 'Needs fresh review',
      owner: tour.ownerLabel,
      context: tour.updatedLabel,
      ageLabel: ageLabel(tour.updatedAt),
      href: `/tours/${tour.id}`,
      severity: 'info' as const,
    })),
  ] as TaskRow[];
  const pendingTasks = sortTasksByPriorityAndAge(pendingTaskSeed);

  const prevIssues = previousBookings.filter((booking) => booking.issues.length > 0).length;
  const prevReviewPending =
    window.compareEnabled && window.compareFrom && window.compareTo
      ? pendingReviews.filter((r) => {
          const ts = new Date(r.createdAt).getTime();
          return (
            Number.isFinite(ts) &&
            ts >= window.compareFrom!.getTime() &&
            ts <= window.compareTo!.getTime()
          );
        }).length
      : 0;
  const prevPendingCount =
    prevIssues + prevReviewPending + brokenMediaTours.length + unpublishedHomepageChanges.length;

  const netSeries = buildDailySeries(
    currentBookings,
    window.from,
    window.totalDays,
    bookingNetAmount
  );
  const bookingSeries = buildDailySeries(currentBookings, window.from, window.totalDays, () => 1);
  const cancellationSeries = buildDailyRateSeries(
    currentBookings,
    window.from,
    window.totalDays,
    (b) => b.status === 'cancelled'
  );
  const compareNetSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailySeries(previousBookings, window.compareFrom, window.totalDays, bookingNetAmount)
      : null;
  const compareBookingSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailySeries(previousBookings, window.compareFrom, window.totalDays, () => 1)
      : null;
  const compareCancellationSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailyRateSeries(
          previousBookings,
          window.compareFrom,
          window.totalDays,
          (b) => b.status === 'cancelled'
        )
      : null;

  const revenueStats = summary(netSeries);
  const bookingStats = summary(bookingSeries);
  const cancellationStats = summary(cancellationSeries);
  const funnelCounts = inferStorefrontFunnelCounts(currentBookings);
  const funnelStages = buildStorefrontFunnelStages(funnelCounts);
  const funnelOverall = funnelCounts.homepageVisit
    ? Math.round((funnelCounts.paidBooking / funnelCounts.homepageVisit) * 100)
    : 0;

  const toursAttention = tours
    .filter(
      (tour) =>
        tour.mediaHealth !== 'healthy' ||
        tour.readinessScore < 80 ||
        tour.missingIndicators.length > 0 ||
        tour.priceBandMode === 'incomplete'
    )
    .sort((a, b) => a.readinessScore - b.readinessScore)
    .slice(0, 12);

  return (
    <div className="workspace-page ds-page">
      <div className="ds-page-header-block">
        <ControlPageHeader
          eyebrow="SeaLand"
          title="Dashboard"
          description="Operational overview for SeaLand storefront"
          meta={`Range: ${window.label}${window.compareEnabled ? ` (${window.compareLabel})` : ''} - ${bookingsRes.value.pagination.total.toLocaleString()} bookings indexed`}
          actions={
            <Link href="/bookings?status=pending" className="control-secondary-link">
              Booking issues
            </Link>
          }
        />
        <div className="s2d-header-controls">
          <DashboardDateRange
            current={window.key}
            compareEnabled={window.compareEnabled}
            customFrom={window.fromInput}
            customTo={window.toInput}
          />
          <details className="s2d-quick-menu">
            <summary>Quick actions</summary>
            <div className="s2d-quick-menu-list" role="menu" aria-label="Quick actions menu">
              {quickActions.map((a) => (
                <Link key={a.key} href={a.href} role="menuitem" className="s2d-quick-menu-item">
                  <strong>{a.label}</strong>
                  <span>{a.helper}</span>
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
      <section className="metric-strip cp-metric-strip s2d-kpi-strip" aria-label="Dashboard KPIs">
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Net revenue</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(window.compareEnabled, netRevenue, netRevenuePrev)}
            </span>
          </div>
          <strong>{formatTRY(netRevenue)}</strong>
          <small>Net revenue after cancellation</small>
        </article>
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Bookings</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(window.compareEnabled, bookingCount, bookingPrev)}
            </span>
          </div>
          <strong>{bookingCount.toLocaleString()}</strong>
          <small>Bookings in selected range</small>
        </article>
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Cancellation rate</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(
                window.compareEnabled,
                Math.round(cancellationRate),
                Math.round(cancellationRatePrev)
              )}
            </span>
          </div>
          <strong>{cancellationRate.toFixed(1)}%</strong>
          <small>
            <SeverityBadge
              severity={
                cancellationRate >= 20 ? 'blocker' : cancellationRate >= 12 ? 'warning' : 'info'
              }
            >
              {cancelled} cancellations
            </SeverityBadge>
          </small>
        </article>
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Pending tasks</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(window.compareEnabled, pendingTasks.length, prevPendingCount)}
            </span>
          </div>
          <strong>{pendingTasks.length.toLocaleString()}</strong>
          <small>Operational queue items</small>
        </article>
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Review approvals pending</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(window.compareEnabled, pendingReviews.length, prevReviewPending)}
            </span>
          </div>
          <strong>{pendingReviews.length.toLocaleString()}</strong>
          <small>{pendingReviewMediaCount} include media moderation</small>
        </article>
        <article className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>Booking issues</span>
            <span className="s2d-kpi-delta">
              {deltaLabel(window.compareEnabled, bookingIssues.length, prevIssues)}
            </span>
          </div>
          <strong>{bookingIssues.length.toLocaleString()}</strong>
          <small>Records requiring operator action</small>
        </article>
      </section>

      <section className="s2d-chart-grid" aria-label="Trend charts">
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('revenue') ? 'high' : 'normal'}
        >
          <div className="s2d-panel-head">
            <div>
              <span className="s2d-panel-kicker">Revenue trend</span>
              <strong className="s2d-panel-value">{formatTRY(netRevenue)}</strong>
            </div>
          </div>
          <div className="ds-chart-summary">
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Current total</span>
              <strong className="ds-chart-stat-value">{formatTRY(revenueStats.total)}</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Average / day</span>
              <strong className="ds-chart-stat-value">{formatTRY(revenueStats.avg)}</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Best day</span>
              <strong className="ds-chart-stat-value">
                {labels[revenueStats.best] ?? '-'} ({formatTRY(revenueStats.bestValue)})
              </strong>
            </div>
          </div>
          <MiniLineChart
            labels={labels}
            data={netSeries}
            compareData={compareNetSeries}
            tone="success"
            formatValue={formatTRY}
          />
        </article>
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('bookings') ? 'high' : 'normal'}
        >
          <div className="s2d-panel-head">
            <div>
              <span className="s2d-panel-kicker">Bookings trend</span>
              <strong className="s2d-panel-value">{bookingCount.toLocaleString()}</strong>
            </div>
          </div>
          <div className="ds-chart-summary">
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Current total</span>
              <strong className="ds-chart-stat-value">{bookingStats.total.toLocaleString()}</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Average / day</span>
              <strong className="ds-chart-stat-value">{bookingStats.avg.toLocaleString()}</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Strongest day</span>
              <strong className="ds-chart-stat-value">
                {labels[bookingStats.best] ?? '-'} ({bookingStats.bestValue.toLocaleString()})
              </strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Weakest day</span>
              <strong className="ds-chart-stat-value">
                {labels[bookingStats.weak] ?? '-'} ({bookingStats.weakValue.toLocaleString()})
              </strong>
            </div>
          </div>
          <MiniLineChart labels={labels} data={bookingSeries} compareData={compareBookingSeries} />
        </article>
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('cancellation') ? 'high' : 'normal'}
        >
          <div className="s2d-panel-head">
            <div>
              <span className="s2d-panel-kicker">Cancellation trend</span>
              <strong className="s2d-panel-value">{cancellationRate.toFixed(1)}%</strong>
            </div>
          </div>
          <div className="ds-chart-summary">
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Cancellation count</span>
              <strong className="ds-chart-stat-value">{cancelled.toLocaleString()}</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Average rate / day</span>
              <strong className="ds-chart-stat-value">{cancellationStats.avg.toFixed(1)}%</strong>
            </div>
            <div className="ds-chart-stat">
              <span className="ds-chart-stat-label">Highest day</span>
              <strong className="ds-chart-stat-value">
                {labels[cancellationStats.best] ?? '-'} ({cancellationStats.bestValue.toFixed(1)}%)
              </strong>
            </div>
          </div>
          <MiniLineChart
            labels={labels}
            data={cancellationSeries}
            compareData={compareCancellationSeries}
            tone="danger"
            formatValue={(v) => `${v.toFixed(1)}%`}
          />
        </article>
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('funnel') ? 'high' : 'normal'}
        >
          <div className="s2d-panel-head">
            <div>
              <span className="s2d-panel-kicker">Storefront conversion funnel</span>
              <strong className="s2d-panel-value">{funnelOverall}% overall conversion</strong>
            </div>
          </div>
          <Funnel stages={funnelStages} />
        </article>
      </section>

      <section className="s2d-ops-grid">
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('pending') ? 'high' : 'normal'}
        >
          <ControlSectionHeader
            title={`Pending tasks (${pendingTasks.length})`}
            description="Priority order: booking issues, reviews, broken media, homepage drafts, draft tours, low readiness, stale content."
            actions={
              <Link href="/bookings" className="panel-link">
                Open bookings queue
              </Link>
            }
          />
          {pendingTasks.length === 0 ? (
            <EmptyState title="No pending tasks" description="Operational queue is clear." />
          ) : (
            <div className="data-table-wrapper">
              <table
                className="data-table s2d-table-medium s2d-tasks-table"
                aria-label="Pending tasks queue"
              >
                <colgroup>
                  <col style={{ width: '40px' }} />
                  <col style={{ width: '130px' }} />
                  <col />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '56px' }} />
                  <col style={{ width: '60px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>P</th>
                    <th>Type</th>
                    <th>Item</th>
                    <th>Status</th>
                    <th>Owner</th>
                    <th>Age</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingTasks.slice(0, 25).map((task) => (
                    <tr key={task.id}>
                      <td>
                        <span className="ds-table-meta">P{task.priority}</span>
                      </td>
                      <td>
                        <span className="ds-table-title">{task.category}</span>
                      </td>
                      <td>
                        <div>
                          <strong>{task.title}</strong>
                          <span className="ds-table-meta">{task.context}</span>
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={task.severity}>{task.status}</SeverityBadge>
                      </td>
                      <td>
                        <span className="ds-table-meta">{task.owner}</span>
                      </td>
                      <td>
                        <span className="ds-table-meta">{task.ageLabel}</span>
                      </td>
                      <td>
                        <Link href={task.href} className="control-secondary-link">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
        <article className="workspace-panel s2d-panel s2d-quick-actions-panel">
          <ControlSectionHeader
            title="Quick actions"
            description="Start high-value tasks in one click."
          />
          <div className="s2d-quick-actions-list">
            {quickActions.map((a) => (
              <Link key={a.key} href={a.href} className="s2d-quick-action-link">
                <strong>{a.label}</strong>
                <span>{a.helper}</span>
              </Link>
            ))}
          </div>
        </article>
      </section>

      <section className="s2d-two-column-grid">
        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('issues') ? 'high' : 'normal'}
        >
          <ControlSectionHeader
            title={`Booking issues${bookingIssues.length ? ` (${bookingIssues.length})` : ''}`}
            description="Failed transitions, payment mismatches, cancellation mismatches, and support-sensitive anomalies."
            actions={
              <Link href="/bookings" className="panel-link">
                Open booking operations
              </Link>
            }
          />
          {bookingIssues.length === 0 ? (
            <EmptyState
              title="No booking issues"
              description="Booking operations are currently healthy."
            />
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table s2d-table-medium" aria-label="Booking issues">
                <colgroup>
                  <col style={{ width: '90px' }} />
                  <col />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '80px' }} />
                  <col style={{ width: '56px' }} />
                  <col style={{ width: '150px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Booking ref</th>
                    <th>Customer</th>
                    <th>Issue type</th>
                    <th>Status</th>
                    <th>Assigned</th>
                    <th>Age</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookingIssues.slice(0, 10).map((entry) => (
                    <tr key={entry.booking.id}>
                      <td>
                        <span className="ds-booking-ref">{entry.booking.reference}</span>
                      </td>
                      <td>
                        <div>
                          <strong>{entry.booking.customerName}</strong>
                          <span className="ds-table-meta">{entry.booking.customerEmail}</span>
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={toDashboardSeverity(entry)}>
                          {entry.title}
                        </SeverityBadge>
                      </td>
                      <td>
                        <span className="ds-table-meta">{entry.detail}</span>
                      </td>
                      <td>
                        <span className="ds-table-meta">Unassigned</span>
                      </td>
                      <td>
                        <span className="ds-table-meta">{ageLabel(entry.booking.createdAt)}</span>
                      </td>
                      <td>
                        <div className="s2d-inline-actions">
                          <Link
                            href={`/bookings/${entry.booking.id}`}
                            className="control-secondary-link"
                          >
                            Open booking
                          </Link>
                          <Link
                            href={`/bookings/${entry.booking.id}?mark=reviewed`}
                            className="control-secondary-link"
                          >
                            Mark reviewed
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article
          className="workspace-panel s2d-panel"
          data-emphasis={emphasis.has('reviews') ? 'high' : 'normal'}
        >
          <ControlSectionHeader
            title={`Reviews pending approval${pendingReviews.length ? ` (${pendingReviews.length})` : ''}`}
            description="Moderation queue for new customer reviews and review media."
            actions={
              <Link href="/reviews" className="panel-link">
                Open moderation queue
              </Link>
            }
          />
          {reviewsError ? (
            <ErrorState
              title="Review moderation unavailable"
              description="Review queue could not be loaded."
              actions={
                <Link href="/dashboard?range=7d" className="control-secondary-link">
                  Retry
                </Link>
              }
            />
          ) : pendingReviews.length === 0 ? (
            <EmptyState
              title="No reviews pending"
              description="Review moderation queue is clear."
            />
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table s2d-table-medium" aria-label="Pending review approvals">
                <colgroup>
                  <col style={{ width: '120px' }} />
                  <col />
                  <col style={{ width: '80px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '150px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Reviewer</th>
                    <th>Tour</th>
                    <th>Media</th>
                    <th>Age</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingReviews.slice(0, 10).map((review) => (
                    <tr key={review.id}>
                      <td>
                        <strong>{(review.user?.name ?? 'Guest').trim() || 'Guest'}</strong>
                      </td>
                      <td>
                        <span className="ds-table-title">
                          {review.tour?.title ?? 'Storefront review'}
                        </span>
                      </td>
                      <td>
                        <span className="ds-table-meta">
                          {(review.photoCount ?? 0) > 0 ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td>
                        <span className="ds-table-meta">{ageLabel(review.createdAt)}</span>
                      </td>
                      <td>
                        <SeverityBadge severity={(review.photoCount ?? 0) > 0 ? 'warning' : 'info'}>
                          {(review.photoCount ?? 0) > 0 ? 'Media pending' : 'Pending approval'}
                        </SeverityBadge>
                      </td>
                      <td>
                        <div className="s2d-inline-actions">
                          <Link
                            href={`/reviews?approve=${review.id}`}
                            className="control-secondary-link"
                          >
                            Approve
                          </Link>
                          <Link
                            href={`/reviews?reject=${review.id}`}
                            className="control-secondary-link"
                          >
                            Reject
                          </Link>
                          <Link href="/reviews" className="control-secondary-link">
                            Moderate
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      <article
        className="workspace-panel s2d-panel"
        data-emphasis={emphasis.has('recent') ? 'high' : 'normal'}
      >
        <ControlSectionHeader
          title="Recent bookings"
          description="Latest booking flow with fast operational access."
          actions={
            <Link href="/bookings" className="panel-link">
              All bookings
            </Link>
          }
        />
        <div className="data-table-wrapper">
          <table className="data-table s2d-table-recent-bookings" aria-label="Recent bookings">
            <colgroup>
              <col style={{ width: '88px' }} />
              <col style={{ width: '160px' }} />
              <col style={{ width: '160px' }} />
              <col style={{ width: '90px' }} />
              <col style={{ width: '80px' }} />
              <col style={{ width: '88px' }} />
              <col style={{ width: '88px' }} />
              <col style={{ width: '96px' }} />
              <col style={{ width: '80px' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Ref</th>
                <th>Customer</th>
                <th>Tour</th>
                <th>Option</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {currentBookings.slice(0, 12).map((b) => (
                <tr key={b.id}>
                  <td>
                    <span className="ds-booking-ref">{b.reference}</span>
                  </td>
                  <td>
                    <div>
                      <strong>{b.customerName}</strong>
                      <span className="ds-table-meta">{b.customerEmail}</span>
                    </div>
                  </td>
                  <td>
                    <span className="ds-table-title">{b.tourTitle}</span>
                  </td>
                  <td>
                    <span className="ds-table-meta">{b.optionLabel}</span>
                  </td>
                  <td>
                    <strong>{formatTRY(bookingNetAmount(b))}</strong>
                  </td>
                  <td>
                    <span className="ds-table-meta">{b.paymentStatus}</span>
                  </td>
                  <td>
                    <span className="ds-table-meta">{b.status}</span>
                  </td>
                  <td>
                    <span className="ds-table-meta">{b.createdAtLabel}</span>
                  </td>
                  <td>
                    <Link href={`/bookings/${b.id}`} className="control-secondary-link">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article
        className="workspace-panel s2d-panel"
        data-emphasis={emphasis.has('tours') ? 'high' : 'normal'}
      >
        <ControlSectionHeader
          title="Tours needing attention"
          description="Tours with readiness, pricing, media, or publishing posture issues."
          actions={
            <Link href="/tours" className="panel-link">
              Open tours table
            </Link>
          }
        />
        {toursError ? (
          <ErrorState
            title="Tours unavailable"
            description="Tour health data could not be loaded."
            actions={
              <Link href="/dashboard?range=7d" className="control-secondary-link">
                Retry
              </Link>
            }
          />
        ) : toursAttention.length === 0 ? (
          <EmptyState title="No tours need attention" description="Catalog readiness is healthy." />
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table s2d-table-attention" aria-label="Tours needing attention">
              <colgroup>
                <col />
                <col style={{ width: '68px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '96px' }} />
                <col style={{ width: '96px' }} />
                <col style={{ width: '120px' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Readiness</th>
                  <th>Media health</th>
                  <th>Edited by</th>
                  <th>Published</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {toursAttention.map((tour) => (
                  <tr key={tour.id}>
                    <td>
                      <div>
                        <strong>{tour.title}</strong>
                        {tour.missingIndicators.length > 0 && (
                          <span className="ds-table-meta">
                            Missing: {tour.missingIndicators.slice(0, 2).join(', ')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="ds-table-meta">{tour.statusLabel}</span>
                    </td>
                    <td>
                      <span
                        className={`ds-readiness-score${tour.readinessScore < 60 ? 'ds-readiness-low' : tour.readinessScore < 80 ? 'ds-readiness-mid' : 'ds-readiness-ok'}`}
                      >
                        {tour.readinessScore}%
                      </span>
                    </td>
                    <td>
                      <span
                        className={`ds-media-pill${tour.mediaHealth === 'issue' ? 'ds-media-pill-issue' : tour.mediaHealth === 'warning' ? 'ds-media-pill-warn' : 'ds-media-pill-ok'}`}
                      >
                        {tour.mediaHealthHint}
                      </span>
                    </td>
                    <td>
                      <span className="ds-table-meta">{tour.ownerLabel}</span>
                    </td>
                    <td>
                      <span className="ds-table-meta">
                        {tour.lastPublishedLabel ?? 'Not published'}
                      </span>
                    </td>
                    <td>
                      <div className="s2d-inline-actions s2d-inline-actions-start">
                        <Link href={`/tours/${tour.id}`} className="control-secondary-link">
                          Studio
                        </Link>
                        <Link
                          href={`/tours/${tour.id}?preview=1`}
                          className="control-secondary-link"
                        >
                          Preview
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {homepageError ? (
        <section className="workspace-panel s2d-panel s2d-inline-error">
          <ErrorState
            title="Homepage draft status unavailable"
            description="Homepage draft data failed to load; publish warnings may be incomplete."
            actions={
              <Link href="/homepage" className="control-secondary-link">
                Open homepage editor
              </Link>
            }
          />
        </section>
      ) : null}
    </div>
  );
}

export default function ProtectedIndexRedirect() {
  redirect('/dashboard');
}
