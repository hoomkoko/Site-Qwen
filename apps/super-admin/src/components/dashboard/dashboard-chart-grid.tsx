'use client';

import type { StorefrontFunnelStage } from '@/lib/super-admin-analytics';
import { SafeResponsiveChart } from '@/components/data/safe-responsive-chart';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const FUNNEL_COLORS = ['#5eead4', '#60a5fa', '#a78bfa', '#f59e0b', '#fb7185'];

function formatTRY(value: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value);
}

function compactNumber(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: value >= 1000 ? 1 : 0,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function summary(values: number[]) {
  const total = values.reduce((sum, value) => sum + value, 0);
  const avg = total / Math.max(values.length, 1);
  let bestIndex = 0;

  values.forEach((value, index) => {
    if (value > values[bestIndex]) bestIndex = index;
  });

  return {
    total,
    avg,
    bestIndex,
    bestValue: values[bestIndex] ?? 0,
  };
}

type TrendPoint = {
  label: string;
  revenue: number;
  bookings: number;
  cancellation: number;
  compareRevenue: number | null;
  compareBookings: number | null;
  compareCancellation: number | null;
};

type FunnelPoint = {
  label: string;
  count: number;
  conversionPctFromPrevious: number | null;
  dropOffPctFromPrevious: number | null;
};

type TooltipPayloadItem = {
  color?: string;
  dataKey?: string;
  name?: string;
  payload?: Record<string, unknown>;
  value?: number | string;
};

function TrendTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as TrendPoint | undefined;
  if (!point) return null;

  return (
    <div className="ds-chart-tooltip" role="status" aria-live="polite">
      <strong>{label}</strong>
      <div className="ds-chart-tooltip-grid">
        <span>Revenue</span>
        <span>{formatTRY(point.revenue)}</span>
        <span>Bookings</span>
        <span>{point.bookings.toLocaleString()}</span>
        <span>Cancellation</span>
        <span>{formatPercent(point.cancellation)}</span>
        {point.compareRevenue !== null ? (
          <>
            <span>Prev revenue</span>
            <span>{formatTRY(point.compareRevenue)}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}

function FunnelTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayloadItem[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as FunnelPoint | undefined;
  if (!point) return null;

  return (
    <div className="ds-chart-tooltip" role="status" aria-live="polite">
      <strong>{point.label}</strong>
      <div className="ds-chart-tooltip-grid">
        <span>Count</span>
        <span>{point.count.toLocaleString()}</span>
        {point.conversionPctFromPrevious !== null ? (
          <>
            <span>Conversion</span>
            <span>{point.conversionPctFromPrevious}%</span>
            <span>Drop-off</span>
            <span>{point.dropOffPctFromPrevious ?? 0}%</span>
          </>
        ) : null}
      </div>
    </div>
  );
}

export interface ChartPanelData {
  labels: string[];
  netSeries: number[];
  bookingSeries: number[];
  cancellationSeries: number[];
  compareNetSeries: number[] | null;
  compareBookingSeries: number[] | null;
  compareCancellationSeries: number[] | null;
  funnelStages: StorefrontFunnelStage[];
  netRevenue: number;
  bookingCount: number;
  cancellationRate: number;
  cancelled: number;
  funnelOverall: number;
  emphasis: string[];
}

export function DashboardChartGrid({ data }: { data: ChartPanelData }) {
  const emphasis = new Set(data.emphasis);
  const trendData: TrendPoint[] = data.labels.map((label, index) => ({
    label,
    revenue: data.netSeries[index] ?? 0,
    bookings: data.bookingSeries[index] ?? 0,
    cancellation: data.cancellationSeries[index] ?? 0,
    compareRevenue: data.compareNetSeries?.[index] ?? null,
    compareBookings: data.compareBookingSeries?.[index] ?? null,
    compareCancellation: data.compareCancellationSeries?.[index] ?? null,
  }));
  const funnelData: FunnelPoint[] = data.funnelStages.map((stage) => ({
    label: stage.label,
    count: stage.count,
    conversionPctFromPrevious: stage.conversionPctFromPrevious,
    dropOffPctFromPrevious: stage.dropOffPctFromPrevious,
  }));

  const revenueStats = summary(data.netSeries);
  const bookingStats = summary(data.bookingSeries);
  const cancellationStats = summary(data.cancellationSeries);
  const largestDropStage =
    data.funnelStages
      .slice(1)
      .sort(
        (left, right) => (right.dropOffPctFromPrevious ?? 0) - (left.dropOffPctFromPrevious ?? 0)
      )[0] ?? null;

  return (
    <section className="ds-analytics-grid" aria-label="Analytics workspace">
      <article
        className="ds-analytics-panel ds-analytics-panel-main"
        data-emphasis={emphasis.has('revenue') || emphasis.has('bookings') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Performance board</span>
            <h2>Revenue and bookings</h2>
            <p>
              Revenue stays primary, with booking intake layered in so operators can correlate
              commercial movement against daily volume.
            </p>
          </div>
          <div className="ds-analytics-stat-grid">
            <div className="ds-analytics-stat">
              <span>Revenue total</span>
              <strong>{formatTRY(data.netRevenue)}</strong>
            </div>
            <div className="ds-analytics-stat">
              <span>Average / day</span>
              <strong>{formatTRY(Math.round(revenueStats.avg))}</strong>
            </div>
            <div className="ds-analytics-stat">
              <span>Best revenue day</span>
              <strong>
                {data.labels[revenueStats.bestIndex] ?? '-'} · {formatTRY(revenueStats.bestValue)}
              </strong>
            </div>
            <div className="ds-analytics-stat">
              <span>Peak booking day</span>
              <strong>
                {data.labels[bookingStats.bestIndex] ?? '-'} ·{' '}
                {bookingStats.bestValue.toLocaleString()}
              </strong>
            </div>
          </div>
        </div>

        <div className="ds-analytics-legend" aria-hidden="true">
          <span className="ds-analytics-legend-item">
            <i className="ds-analytics-legend-swatch ds-analytics-legend-swatch-revenue" />
            Revenue
          </span>
          <span className="ds-analytics-legend-item">
            <i className="ds-analytics-legend-swatch ds-analytics-legend-swatch-bookings" />
            Bookings
          </span>
          {data.compareNetSeries ? (
            <span className="ds-analytics-legend-item">
              <i className="ds-analytics-legend-swatch ds-analytics-legend-swatch-compare" />
              Previous period
            </span>
          ) : null}
        </div>

        <div className="ds-analytics-chart-shell ds-analytics-chart-shell-main">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dsRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.36} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={(value: number | string) => compactNumber(Number(value))}
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <YAxis
                  yAxisId="bookings"
                  orientation="right"
                  tickFormatter={(value: number | string) => compactNumber(Number(value))}
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip content={<TrendTooltip />} cursor={{ fill: 'rgba(96, 165, 250, 0.08)' }} />
                <Bar
                  yAxisId="bookings"
                  dataKey="bookings"
                  fill="#60a5fa"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={18}
                />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#34d399"
                  strokeWidth={2.4}
                  fill="url(#dsRevenueFill)"
                />
                {data.compareNetSeries ? (
                  <Line
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="compareRevenue"
                    stroke="#cbd5e1"
                    strokeWidth={1.5}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                ) : null}
              </ComposedChart>
            </ResponsiveContainer>
          </SafeResponsiveChart>
        </div>
      </article>

      <article
        className="ds-analytics-panel ds-analytics-panel-cancel"
        data-emphasis={emphasis.has('cancellation') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Cancellation pulse</span>
            <h2>Cancellation rate</h2>
            <p>Track rate spikes before they turn into sustained operational leakage.</p>
          </div>
          <div className="ds-analytics-stat-stack">
            <div className="ds-analytics-stat">
              <span>Current rate</span>
              <strong>{formatPercent(data.cancellationRate)}</strong>
            </div>
            <div className="ds-analytics-stat">
              <span>Highest day</span>
              <strong>
                {data.labels[cancellationStats.bestIndex] ?? '-'} ·{' '}
                {formatPercent(cancellationStats.bestValue)}
              </strong>
            </div>
          </div>
        </div>

        <div className="ds-analytics-chart-shell ds-analytics-chart-shell-compact">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dsCancellationFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#fb7185" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(value: number | string) => `${Number(value).toFixed(0)}%`}
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  content={<TrendTooltip />}
                  cursor={{ fill: 'rgba(248, 113, 113, 0.08)' }}
                />
                <Area
                  type="monotone"
                  dataKey="cancellation"
                  stroke="#fb7185"
                  strokeWidth={2.4}
                  fill="url(#dsCancellationFill)"
                />
                {data.compareCancellationSeries ? (
                  <Line
                    type="monotone"
                    dataKey="compareCancellation"
                    stroke="#f8fafc"
                    strokeWidth={1.3}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                ) : null}
              </ComposedChart>
            </ResponsiveContainer>
          </SafeResponsiveChart>
        </div>

        <div className="ds-analytics-note-row">
          <span>{data.cancelled.toLocaleString()} cancelled bookings</span>
          <span>{formatPercent(cancellationStats.avg)} average day rate</span>
        </div>
      </article>

      <article
        className="ds-analytics-panel ds-analytics-panel-funnel"
        data-emphasis={emphasis.has('funnel') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Storefront funnel</span>
            <h2>Conversion path</h2>
            <p>Follow the drop from homepage traffic through paid booking completion.</p>
          </div>
          <div className="ds-analytics-stat-stack">
            <div className="ds-analytics-stat">
              <span>Overall conversion</span>
              <strong>{data.funnelOverall}%</strong>
            </div>
            <div className="ds-analytics-stat">
              <span>Largest drop</span>
              <strong>
                {largestDropStage
                  ? `${largestDropStage.label} · ${largestDropStage.dropOffPctFromPrevious ?? 0}%`
                  : 'No drop-off'}
              </strong>
            </div>
          </div>
        </div>

        <div className="ds-analytics-chart-shell ds-analytics-chart-shell-funnel">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
              >
                <CartesianGrid stroke="rgba(148, 163, 184, 0.14)" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="label"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  width={92}
                  tick={{ fill: 'rgba(226, 232, 240, 0.72)', fontSize: 11 }}
                />
                <Tooltip
                  content={<FunnelTooltip />}
                  cursor={{ fill: 'rgba(96, 165, 250, 0.08)' }}
                />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={18}>
                  {funnelData.map((entry, index) => (
                    <Cell
                      key={`${entry.label}-${index}`}
                      fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </SafeResponsiveChart>
        </div>

        <div className="ds-funnel-stage-list">
          {data.funnelStages.map((stage, index) => (
            <div key={stage.key} className="ds-funnel-stage-row">
              <div className="ds-funnel-stage-copy">
                <i
                  className="ds-funnel-stage-dot"
                  style={{ backgroundColor: FUNNEL_COLORS[index % FUNNEL_COLORS.length] }}
                />
                <span>{stage.label}</span>
              </div>
              <strong>{compactNumber(stage.count)}</strong>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
