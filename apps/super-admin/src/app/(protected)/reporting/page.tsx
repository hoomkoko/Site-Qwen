import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { DashboardDateRange } from '@/components/workspace/dashboard-date-range';
import { normalizeRole } from '@/components/shell/super-admin-route-inventory';
import { AdminGatewayError } from '@/lib/admin-gateway';
import {
  bookingNetAmount,
  buildStorefrontFunnelStages,
  calculateNetRevenueAfterCancellation,
  inferStorefrontFunnelCounts,
} from '@/lib/super-admin-analytics';
import { listBookings } from '@/lib/super-admin-bookings-data';
import {
  buildDailyRateSeries,
  buildDailySeries,
  buildDayLabels,
  calculatePercentDelta,
  filterBookingsByDateWindow,
  resolveDashboardDateWindow,
} from '@/lib/super-admin-dashboard-logic';
import {
  buildChannelPerformanceRows,
  buildTourPerformanceRows,
} from '@/lib/super-admin-reporting-data';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';

export const metadata = {
  title: 'Reporting - SeaLand Admin',
};

function formatTRY(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

function ageLabel(iso?: string | null) {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function deltaLabel(current: number, previous: number, suffix = '') {
  const delta = calculatePercentDelta(current, previous);
  return `${delta > 0 ? '+' : ''}${delta}% vs previous period${suffix}`;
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
  tone?: 'default' | 'success' | 'danger' | 'warning';
  formatValue?: (value: number) => string;
}) {
  if (data.length < 2) return null;

  const all = [...data, ...(compareData ?? [])];
  const max = Math.max(...all, 1);
  const min = Math.min(...all, 0);
  const span = max - min || 1;
  const width = 520;
  const height = 126;
  const padding = { t: 12, r: 12, b: 22, l: 12 };
  const plotWidth = width - padding.l - padding.r;
  const plotHeight = height - padding.t - padding.b;
  const step = plotWidth / (data.length - 1);
  const stroke =
    tone === 'success'
      ? '#1e7a57'
      : tone === 'danger'
        ? '#a13f33'
        : tone === 'warning'
          ? '#926712'
          : '#2e5b8a';
  const toPoints = (values: number[]) =>
    values
      .map(
        (value, index) =>
          `${padding.l + index * step},${padding.t + plotHeight - ((value - min) / span) * plotHeight}`
      )
      .join(' ');

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${width} ${height}`}
      className="ds-line-chart"
      aria-hidden="true"
    >
      {[0, 0.5, 1].map((fraction) => (
        <line
          key={fraction}
          x1={padding.l}
          y1={padding.t + plotHeight * (1 - fraction)}
          x2={width - padding.r}
          y2={padding.t + plotHeight * (1 - fraction)}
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
      <text x={padding.l} y={height - 4} fontSize="9" fill="rgba(16,32,48,0.5)">
        {labels[0]}
      </text>
      <text
        x={width - padding.r}
        y={height - 4}
        fontSize="9"
        fill="rgba(16,32,48,0.5)"
        textAnchor="end"
      >
        {labels[labels.length - 1]}
      </text>
      {formatValue ? (
        <text x={padding.l} y={padding.t + 8} fontSize="9" fill="rgba(16,32,48,0.5)">
          {formatValue(max)}
        </text>
      ) : null}
    </svg>
  );
}

function Funnel({ stages }: { stages: ReturnType<typeof buildStorefrontFunnelStages> }) {
  const max = Math.max(...stages.map((stage) => stage.count), 1);
  const first = stages[0]?.count ?? 0;

  return (
    <div className="ds-funnel" role="list" aria-label="Storefront funnel">
      {stages.map((stage, index) => (
        <div key={stage.key} className="ds-funnel-row" role="listitem">
          <span className="ds-funnel-step">{index + 1}</span>
          <div className="ds-funnel-bar-wrap">
            <div
              className="ds-funnel-bar"
              style={{ width: `${Math.max(4, Math.round((stage.count / max) * 100))}%` }}
            />
          </div>
          <div className="ds-funnel-info">
            <span className="ds-funnel-label">{stage.label}</span>
            <span className="ds-funnel-count">{stage.count.toLocaleString()}</span>
            {index > 0 ? (
              <span className="ds-funnel-conv">
                Drop-off {stage.dropOffFromPrevious ?? 0} ({stage.dropOffPctFromPrevious ?? 0}%) ·
                Conversion {stage.conversionPctFromPrevious ?? 0}% · From first{' '}
                {first ? Math.round((stage.count / first) * 100) : 0}%
              </span>
            ) : (
              <span className="ds-funnel-conv ds-funnel-entry">Entry stage</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function ReportingPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    compare?: string;
    from?: string;
    to?: string;
    channel?: string;
  }>;
}) {
  const session = await requireSuperAdminSession();
  const role = normalizeRole(session.role);
  if (role !== 'super_admin' && role !== 'finance_reporting') {
    redirect('/dashboard');
  }

  const params = await searchParams;
  const window = resolveDashboardDateWindow(params);
  const channel = params.channel ?? '';
  const queryStart = window.compareEnabled && window.compareFrom ? window.compareFrom : window.from;

  let bookingsResult;
  try {
    bookingsResult = await listBookings({
      page: 1,
      limit: 500,
      status: '',
      issueState: '',
      query: '',
      channel,
      dateFrom: queryStart.toISOString().slice(0, 10),
      dateTo: window.to.toISOString().slice(0, 10),
    });
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Reporting"
            title="Operating review"
            description="Reporting data is currently unavailable."
          />
          <ErrorState title="Data unavailable" description={error.message} />
        </div>
      );
    }
    throw error;
  }

  const allBookings = bookingsResult.bookings;
  const currentBookings = filterBookingsByDateWindow(allBookings, window.from, window.to);
  const previousBookings =
    window.compareEnabled && window.compareFrom && window.compareTo
      ? filterBookingsByDateWindow(allBookings, window.compareFrom, window.compareTo)
      : [];

  const labels = buildDayLabels(window.from, window.totalDays);
  const channelOptions = [
    'all',
    ...new Set(allBookings.map((booking) => booking.channel || 'direct')),
  ];
  const netRevenue = calculateNetRevenueAfterCancellation(currentBookings);
  const previousNetRevenue = calculateNetRevenueAfterCancellation(previousBookings);
  const bookingCount = currentBookings.length;
  const previousBookingCount = previousBookings.length;
  const cancelledBookings = currentBookings.filter(
    (booking) => booking.status === 'cancelled' || booking.status === 'refunded'
  ).length;
  const previousCancelledBookings = previousBookings.filter(
    (booking) => booking.status === 'cancelled' || booking.status === 'refunded'
  ).length;
  const cancellationRate = bookingCount
    ? Math.round((cancelledBookings / bookingCount) * 1000) / 10
    : 0;
  const previousCancellationRate = previousBookingCount
    ? Math.round((previousCancelledBookings / previousBookingCount) * 1000) / 10
    : 0;
  const paidBookings = currentBookings.filter((booking) => bookingNetAmount(booking) > 0).length;
  const previousPaidBookings = previousBookings.filter(
    (booking) => bookingNetAmount(booking) > 0
  ).length;
  const averageBookingValue = paidBookings ? Math.round(netRevenue / paidBookings) : 0;
  const previousAverageBookingValue = previousPaidBookings
    ? Math.round(previousNetRevenue / previousPaidBookings)
    : 0;

  const funnelCounts = inferStorefrontFunnelCounts(currentBookings);
  const funnelStages = buildStorefrontFunnelStages(funnelCounts);
  const overallConversion = funnelCounts.homepageVisit
    ? Math.round((funnelCounts.paidBooking / funnelCounts.homepageVisit) * 100)
    : 0;
  const revenueSeries = buildDailySeries(
    currentBookings,
    window.from,
    window.totalDays,
    bookingNetAmount
  );
  const previousRevenueSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailySeries(previousBookings, window.compareFrom, window.totalDays, bookingNetAmount)
      : null;
  const bookingsSeries = buildDailySeries(currentBookings, window.from, window.totalDays, () => 1);
  const previousBookingsSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailySeries(previousBookings, window.compareFrom, window.totalDays, () => 1)
      : null;
  const cancellationSeries = buildDailyRateSeries(
    currentBookings,
    window.from,
    window.totalDays,
    (booking) => booking.status === 'cancelled' || booking.status === 'refunded'
  );
  const previousCancellationSeries =
    window.compareEnabled && window.compareFrom
      ? buildDailyRateSeries(
          previousBookings,
          window.compareFrom,
          window.totalDays,
          (booking) => booking.status === 'cancelled' || booking.status === 'refunded'
        )
      : null;

  const channelRows = buildChannelPerformanceRows(currentBookings);
  const tourRows = buildTourPerformanceRows(currentBookings).slice(0, 20);
  const supportIssueRows = [
    {
      label: 'Refund follow-up',
      count: currentBookings.filter((booking) =>
        booking.issues.some((issue) => issue.code === 'refund-follow-up')
      ).length,
      note: 'Bookings still waiting on refund or finance review.',
    },
    {
      label: 'Support follow-up',
      count: currentBookings.filter((booking) =>
        booking.issues.some((issue) => issue.code === 'support-follow-up')
      ).length,
      note: 'Cases explicitly flagged for manual operations review.',
    },
    {
      label: 'Payment failed',
      count: currentBookings.filter((booking) =>
        booking.issues.some((issue) => issue.code === 'payment-failed')
      ).length,
      note: 'Revenue at risk because payment recovery is still open.',
    },
    {
      label: 'Pending confirmation',
      count: currentBookings.filter((booking) =>
        booking.issues.some((issue) => issue.code === 'pending-confirmation')
      ).length,
      note: 'Bookings not yet confirmed for the guest.',
    },
  ];

  function buildUrl(overrides: Record<string, string | undefined>) {
    const qs = new URLSearchParams();
    if (overrides.range ?? params.range) qs.set('range', overrides.range ?? params.range ?? '');
    if (overrides.compare ?? params.compare)
      qs.set('compare', overrides.compare ?? params.compare ?? '');
    if (overrides.from ?? params.from) qs.set('from', overrides.from ?? params.from ?? '');
    if (overrides.to ?? params.to) qs.set('to', overrides.to ?? params.to ?? '');
    if (overrides.channel ?? channel) {
      const nextChannel = overrides.channel ?? channel;
      if (nextChannel && nextChannel !== 'all') qs.set('channel', nextChannel);
    }
    return `/reporting?${qs.toString()}`;
  }

  function buildExportHref(mode: 'bookings' | 'tours') {
    const qs = new URLSearchParams();
    qs.set('mode', mode);
    qs.set('range', window.key);
    if (window.compareEnabled) qs.set('compare', 'prev');
    if (window.key === 'custom') {
      qs.set('from', window.fromInput);
      qs.set('to', window.toInput);
    }
    if (channel) qs.set('channel', channel);
    return `/api/reporting/export?${qs.toString()}`;
  }

  return (
    <div className="workspace-page rp-page">
      <ControlPageHeader
        eyebrow="Reporting"
        title="Operating review"
        description="Revenue, bookings, conversion, refunds, and support load in one weekly review workspace."
        meta={`${currentBookings.length.toLocaleString()} bookings in current window${channel ? ` · channel: ${channel}` : ''}`}
        actions={
          <>
            <a href={buildExportHref('bookings')} className="control-secondary-link">
              Export bookings CSV
            </a>
            <a href={buildExportHref('tours')} className="control-secondary-link">
              Export tour performance CSV
            </a>
          </>
        }
      />

      <section className="rp-toolbar workspace-panel">
        <DashboardDateRange
          current={window.key}
          compareEnabled={window.compareEnabled}
          customFrom={window.fromInput}
          customTo={window.toInput}
        />
        <div className="filter-row">
          {channelOptions.map((option) => {
            const value = option === 'all' ? '' : option;
            return (
              <Link
                key={option}
                href={buildUrl({ channel: value })}
                className="filter-chip"
                data-active={(channel || 'all') === option ? 'true' : 'false'}
              >
                {option === 'all' ? 'All channels' : option}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="metric-strip cp-metric-strip rp-metric-strip" aria-label="Reporting KPIs">
        <MetricBlock
          label="Net revenue"
          value={formatTRY(netRevenue)}
          support={
            window.compareEnabled
              ? deltaLabel(netRevenue, previousNetRevenue)
              : 'Primary metric: net revenue after cancellation'
          }
          tone="success"
        />
        <MetricBlock
          label="Bookings"
          value={bookingCount.toLocaleString()}
          support={
            window.compareEnabled
              ? deltaLabel(bookingCount, previousBookingCount)
              : 'All bookings in current window'
          }
          tone="info"
        />
        <MetricBlock
          label="Cancellation rate"
          value={`${cancellationRate.toFixed(1)}%`}
          support={
            window.compareEnabled
              ? deltaLabel(cancellationRate, previousCancellationRate, ' rate')
              : `${cancelledBookings} cancelled or refunded`
          }
          tone={cancellationRate > 15 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Average booking value"
          value={formatTRY(averageBookingValue)}
          support={
            window.compareEnabled
              ? deltaLabel(averageBookingValue, previousAverageBookingValue)
              : `${paidBookings} paid bookings`
          }
          tone="default"
        />
      </section>

      <section className="rp-review-section">
        <div className="rp-review-section-head">
          <div>
            <span className="panel-kicker">Operating review</span>
            <h2>Revenue</h2>
            <p>Primary financial performance for the selected window and comparison period.</p>
          </div>
          <a href={buildExportHref('bookings')} className="panel-link">
            Export revenue base
          </a>
        </div>
        <div className="rp-chart-grid">
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Revenue trend"
              description="Primary financial metric using net revenue after cancellation."
            />
            <MiniLineChart
              labels={labels}
              data={revenueSeries}
              compareData={previousRevenueSeries}
              tone="success"
              formatValue={formatTRY}
            />
          </article>
          <article className="workspace-panel">
            <ControlSectionHeader
              title="Channel contribution"
              description="Channel-level share of booking volume and net revenue."
              actions={
                <a href={buildExportHref('bookings')} className="panel-link">
                  Export
                </a>
              }
            />
            {channelRows.length === 0 ? (
              <EmptyState
                title="No channel rows"
                description="Current filters produced no channel contribution data."
              />
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table" aria-label="Channel contribution">
                  <caption className="sr-only">Channel contribution table</caption>
                  <thead>
                    <tr>
                      <th scope="col">Channel</th>
                      <th scope="col">Net revenue</th>
                      <th scope="col">Bookings</th>
                      <th scope="col">Paid</th>
                      <th scope="col">Cancelled</th>
                      <th scope="col">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {channelRows.map((row) => (
                      <tr key={row.channel}>
                        <td>
                          <span className="ds-table-title">{row.channel}</span>
                        </td>
                        <td>
                          <strong>{formatTRY(row.netRevenue)}</strong>
                        </td>
                        <td>{row.bookingCount}</td>
                        <td>{row.paidBookings}</td>
                        <td>{row.cancelledBookings}</td>
                        <td>
                          <span className="ds-table-meta">
                            {netRevenue !== 0
                              ? `${Math.round((row.netRevenue / Math.max(Math.abs(netRevenue), 1)) * 100)}%`
                              : '-'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="rp-review-section">
        <div className="rp-review-section-head">
          <div>
            <span className="panel-kicker">Operating review</span>
            <h2>Bookings</h2>
            <p>Volume, pacing, and top tour performance for the current review window.</p>
          </div>
          <a href={buildExportHref('tours')} className="panel-link">
            Export booking mix
          </a>
        </div>
        <div className="rp-chart-grid">
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Bookings trend"
              description="Booking volume over the selected window."
            />
            <MiniLineChart
              labels={labels}
              data={bookingsSeries}
              compareData={previousBookingsSeries}
            />
          </article>
          <article className="workspace-panel">
            <ControlSectionHeader
              title="Tour performance"
              description="Top tours ranked by net revenue, with booking volume and cancellation posture."
              actions={
                <a href={buildExportHref('tours')} className="panel-link">
                  Export
                </a>
              }
            />
            {tourRows.length === 0 ? (
              <EmptyState
                title="No tour performance data"
                description="Bookings in this window have not generated tour performance rows yet."
              />
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table" aria-label="Tour performance">
                  <caption className="sr-only">Tour performance table</caption>
                  <thead>
                    <tr>
                      <th scope="col">Tour</th>
                      <th scope="col">Net revenue</th>
                      <th scope="col">Bookings</th>
                      <th scope="col">Paid</th>
                      <th scope="col">Cancelled</th>
                      <th scope="col">Avg booking</th>
                      <th scope="col">Last booked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tourRows.map((row) => (
                      <tr key={row.tourId}>
                        <td>
                          <div>
                            <strong>{row.tourTitle}</strong>
                            <span className="ds-table-meta">
                              {row.channels.join(' · ') || 'direct'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <strong>{formatTRY(row.netRevenue)}</strong>
                        </td>
                        <td>{row.bookingCount}</td>
                        <td>{row.paidBookings}</td>
                        <td>
                          <span className="ds-table-meta">
                            {row.cancelledBookings} ({row.cancellationRate.toFixed(1)}%)
                          </span>
                        </td>
                        <td>{formatTRY(row.averageBookingValue)}</td>
                        <td>{ageLabel(row.lastBookedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="rp-review-section">
        <div className="rp-review-section-head">
          <div>
            <span className="panel-kicker">Operating review</span>
            <h2>Conversion</h2>
            <p>Storefront funnel quality from visit through paid booking.</p>
          </div>
          <a href={buildExportHref('bookings')} className="panel-link">
            Export conversion inputs
          </a>
        </div>
        <div className="rp-chart-grid">
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Storefront conversion funnel"
              description={`Homepage visit to paid booking. Overall conversion ${overallConversion}%`}
            />
            <Funnel stages={funnelStages} />
          </article>
        </div>
      </section>

      <section className="rp-review-section">
        <div className="rp-review-section-head">
          <div>
            <span className="panel-kicker">Operating review</span>
            <h2>Refunds</h2>
            <p>Cancellation posture, refund pressure, and follow-up risk.</p>
          </div>
          <a href={buildExportHref('bookings')} className="panel-link">
            Export refund cases
          </a>
        </div>
        <div className="rp-chart-grid">
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Cancellation trend"
              description="Daily cancellation and refund rate as a percentage of bookings."
            />
            <MiniLineChart
              labels={labels}
              data={cancellationSeries}
              compareData={previousCancellationSeries}
              tone="danger"
              formatValue={(value) => `${value.toFixed(1)}%`}
            />
          </article>
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Refund watchlist"
              description="Counts of bookings pushing finance or support follow-up."
            />
            <div className="rp-support-grid">
              <div className="rp-support-card">
                <span>Cancelled / refunded</span>
                <strong>{cancelledBookings}</strong>
              </div>
              <div className="rp-support-card">
                <span>Refund follow-up</span>
                <strong>{supportIssueRows[0]?.count ?? 0}</strong>
              </div>
              <div className="rp-support-card">
                <span>Cancellation rate</span>
                <strong>{cancellationRate.toFixed(1)}%</strong>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="rp-review-section">
        <div className="rp-review-section-head">
          <div>
            <span className="panel-kicker">Operating review</span>
            <h2>Support</h2>
            <p>Open operational load derived from booking issue signals in the same date window.</p>
          </div>
          <a href={buildExportHref('bookings')} className="panel-link">
            Export support cases
          </a>
        </div>
        <div className="rp-chart-grid">
          <article className="workspace-panel rp-chart-panel">
            <ControlSectionHeader
              title="Support load"
              description="Cases that still need operator attention before the review closes."
            />
            <div className="rp-support-grid">
              {supportIssueRows.map((row) => (
                <div key={row.label} className="rp-support-card">
                  <span>{row.label}</span>
                  <strong>{row.count}</strong>
                  <small>{row.note}</small>
                </div>
              ))}
            </div>
          </article>
          <article className="workspace-panel">
            <ControlSectionHeader
              title="Issue breakdown"
              description="Operator-facing issue buckets from the booking stream."
            />
            {supportIssueRows.every((row) => row.count === 0) ? (
              <EmptyState
                title="No support cases"
                description="The selected window produced no open issue buckets."
              />
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table" aria-label="Support issue breakdown">
                  <caption className="sr-only">Support issue breakdown table</caption>
                  <thead>
                    <tr>
                      <th scope="col">Bucket</th>
                      <th scope="col">Open cases</th>
                      <th scope="col">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supportIssueRows.map((row) => (
                      <tr key={row.label}>
                        <td>
                          <strong>{row.label}</strong>
                        </td>
                        <td>{row.count}</td>
                        <td>
                          <span className="ds-table-meta">{row.note}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="rp-lower-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Operating review notes"
            description="Suggested operator readout for the current date window."
          />
          <div className="stack-list">
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>Revenue</strong>
                <span>{formatTRY(netRevenue)} net revenue in the selected window.</span>
              </div>
            </div>
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>Bookings</strong>
                <span>
                  {bookingCount.toLocaleString()} bookings with {overallConversion}% overall funnel
                  conversion.
                </span>
              </div>
            </div>
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>Refund pressure</strong>
                <span>
                  {cancelledBookings} cancelled or refunded bookings and{' '}
                  {supportIssueRows[0]?.count ?? 0} refund follow-up case(s).
                </span>
              </div>
            </div>
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>Support load</strong>
                <span>
                  {supportIssueRows.reduce((sum, row) => sum + row.count, 0)} open operator-facing
                  issue(s) need review.
                </span>
              </div>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
