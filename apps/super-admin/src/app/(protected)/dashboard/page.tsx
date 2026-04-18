import Link from 'next/link';
import type { AdminReviewsResponse } from '@sealand/admin-sdk';

import { normalizeRole, type StaffRole } from '@/components/shell/super-admin-route-inventory';
import {
  DashboardNeedsAttention,
  DashboardTodayPanel,
  DashboardQuickLaunch,
  DashboardKpiStrip,
  DashboardChartGrid,
  DashboardPendingTasks,
  DashboardBookingIssues,
  DashboardReviewsPending,
  DashboardRecentBookings,
  DashboardToursAttention,
  type NeedsAttentionItem,
  type TodayItem,
  type PendingTaskRow,
  type PendingReviewRow,
  type KpiCardData,
} from '@/components/dashboard';
import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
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
} from '@/lib/super-admin-dashboard-logic';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import { getHomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';

type Sev = 'blocker' | 'warning' | 'info';

const EMPHASIS: Record<StaffRole, readonly string[]> = {
  super_admin: ['pending', 'issues', 'reviews', 'recent'],
  catalog_manager: ['tours', 'pending', 'reviews'],
  media_manager: ['tours', 'pending'],
  booking_operations: ['issues', 'recent', 'pending'],
  finance_reporting: ['revenue', 'bookings', 'cancellation', 'funnel'],
  support_content: ['reviews', 'pending', 'recent'],
};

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

interface DashboardPageProps {
  searchParams: Promise<{ range?: string; compare?: string; from?: string; to?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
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

  const tours = toursRes.status === 'fulfilled' ? toursRes.value : [];
  const bookings = bookingsRes.value.bookings;
  const reviews = reviewsRes.status === 'fulfilled' ? reviewsRes.value : null;
  const homepage = homepageRes.status === 'fulfilled' ? homepageRes.value : null;

  const toursError = toursRes.status === 'rejected';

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

  /* ── Needs-attention items ── */
  const needsAttention: NeedsAttentionItem[] = [
    {
      id: 'booking-issues',
      label: 'Booking issues',
      count: bookingIssues.length,
      severity:
        bookingIssues.length > 5 ? 'blocker' : bookingIssues.length > 0 ? 'warning' : 'info',
      href: '/bookings?issueState=actionable',
      detail: 'Records requiring operator action',
    },
    {
      id: 'pending-reviews',
      label: 'Reviews pending',
      count: pendingReviews.length,
      severity: pendingReviewMediaCount > 0 ? 'warning' : 'info',
      href: '/reviews',
      detail: pendingReviewMediaCount > 0 ? `${pendingReviewMediaCount} include media` : undefined,
    },
    {
      id: 'broken-media',
      label: 'Broken media',
      count: brokenMediaTours.length,
      severity: brokenMediaTours.length > 0 ? 'warning' : 'info',
      href: '/tours?media=issue',
      detail: 'Tours with broken or missing assets',
    },
    {
      id: 'homepage-drafts',
      label: 'Unpublished homepage',
      count: unpublishedHomepageChanges.length,
      severity: 'info',
      href: '/homepage',
      detail: 'Draft changes not yet published',
    },
  ];

  /* ── Today items ── */
  const todayBookings = filterBookingsByDateWindow(
    bookings,
    new Date(new Date().setHours(0, 0, 0, 0)),
    new Date()
  );
  const todayItems: TodayItem[] = [
    {
      id: 'today-bookings',
      label: 'Bookings today',
      value: todayBookings.length,
      href: '/bookings?range=today',
    },
    {
      id: 'today-revenue',
      label: 'Revenue today',
      value: formatTRY(calculateNetRevenueAfterCancellation(todayBookings)),
    },
    {
      id: 'today-issues',
      label: 'Open issues',
      value: bookingIssues.length,
      severity:
        bookingIssues.length > 5 ? 'blocker' : bookingIssues.length > 0 ? 'warning' : 'info',
      href: '/bookings?issueState=actionable',
    },
    {
      id: 'today-reviews',
      label: 'Reviews pending',
      value: pendingReviews.length,
      severity: pendingReviews.length > 10 ? 'warning' : 'info',
      href: '/reviews',
    },
  ];

  /* ── Pending tasks ── */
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
      severity: ((review.photoCount ?? 0) > 0 ? 'warning' : 'info') as Sev,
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
  ] as PendingTaskRow[];
  const pendingTasks = sortTasksByPriorityAndAge(pendingTaskSeed);

  /* ── KPI strip ── */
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

  const kpiCards: KpiCardData[] = [
    {
      key: 'revenue',
      label: 'Net revenue',
      value: formatTRY(netRevenue),
      delta: deltaLabel(window.compareEnabled, netRevenue, netRevenuePrev),
      detail: 'Net revenue after cancellation',
    },
    {
      key: 'bookings',
      label: 'Bookings',
      value: bookingCount.toLocaleString(),
      delta: deltaLabel(window.compareEnabled, bookingCount, bookingPrev),
      detail: 'Bookings in selected range',
    },
    {
      key: 'cancellation',
      label: 'Cancellation rate',
      value: `${cancellationRate.toFixed(1)}%`,
      delta: deltaLabel(
        window.compareEnabled,
        Math.round(cancellationRate),
        Math.round(cancellationRatePrev)
      ),
      severity: cancellationRate >= 20 ? 'blocker' : cancellationRate >= 12 ? 'warning' : 'info',
      severityLabel: `${cancelled} cancellations`,
    },
    {
      key: 'pending',
      label: 'Pending tasks',
      value: pendingTasks.length.toLocaleString(),
      delta: deltaLabel(
        window.compareEnabled,
        pendingTasks.length,
        prevIssues + prevReviewPending + brokenMediaTours.length + unpublishedHomepageChanges.length
      ),
      detail: 'Operational queue items',
    },
    {
      key: 'reviews',
      label: 'Review approvals pending',
      value: pendingReviews.length.toLocaleString(),
      delta: deltaLabel(window.compareEnabled, pendingReviews.length, prevReviewPending),
      detail: `${pendingReviewMediaCount} include media moderation`,
    },
    {
      key: 'issues',
      label: 'Booking issues',
      value: bookingIssues.length.toLocaleString(),
      delta: deltaLabel(window.compareEnabled, bookingIssues.length, prevIssues),
      detail: 'Records requiring operator action',
    },
  ];

  /* ── Charts ── */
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
  const funnelCounts = inferStorefrontFunnelCounts(currentBookings);
  const funnelStages = buildStorefrontFunnelStages(funnelCounts);
  const funnelOverall = funnelCounts.homepageVisit
    ? Math.round((funnelCounts.paidBooking / funnelCounts.homepageVisit) * 100)
    : 0;

  /* ── Reviews table rows ── */
  const reviewRows: PendingReviewRow[] = pendingReviews.slice(0, 10).map((review) => ({
    id: review.id,
    reviewerName: (review.user?.name ?? 'Guest').trim() || 'Guest',
    tourTitle: review.tour?.title ?? 'Storefront review',
    hasMedia: (review.photoCount ?? 0) > 0,
    ageLabel: ageLabel(review.createdAt),
  }));

  /* ── Tours attention ── */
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
      {/* ── Header ── */}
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
        </div>
      </div>

      {/* ── Needs attention ── */}
      <DashboardNeedsAttention items={needsAttention} />

      {/* ── Today ── */}
      <DashboardTodayPanel items={todayItems} />

      {/* ── KPIs ── */}
      <DashboardKpiStrip cards={kpiCards} />

      {/* ── Trend charts ── */}
      <DashboardChartGrid
        data={{
          labels,
          netSeries,
          bookingSeries,
          cancellationSeries,
          compareNetSeries,
          compareBookingSeries,
          compareCancellationSeries,
          funnelStages,
          netRevenue,
          bookingCount,
          cancellationRate,
          cancelled,
          funnelOverall,
          emphasis,
        }}
      />

      {/* ── Ops grid: pending tasks + quick launch ── */}
      <div className="s2d-ops-grid">
        <DashboardPendingTasks tasks={pendingTasks} maxRows={25} />
        <DashboardQuickLaunch role={role} />
      </div>

      {/* ── Two column: booking issues + reviews ── */}
      <div className="s2d-two-column-grid">
        <DashboardBookingIssues issues={bookingIssues} />
        <DashboardReviewsPending reviews={reviewRows} />
      </div>

      {/* ── Recent bookings ── */}
      <DashboardRecentBookings bookings={currentBookings} />

      {/* ── Tours attention ── */}
      <DashboardToursAttention tours={toursAttention} error={toursError} />
    </div>
  );
}
