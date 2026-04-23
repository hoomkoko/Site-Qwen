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
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const FUNNEL_COLORS = ['#2563eb', '#14b8a6', '#7c3aed', '#ca8a04', '#dc2626'];
const CHART_AXIS = '#6f8194';
const CHART_GRID = 'rgba(36, 52, 71, 0.08)';
const REVENUE = '#15803d';
const BOOKINGS = '#2563eb';
const CANCELLATION = '#dc2626';
const COMPARE = '#94a3b8';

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
        {point.compareBookings !== null ? (
          <>
            <span>Prev bookings</span>
            <span>{point.compareBookings.toLocaleString()}</span>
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

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="ds-analytics-stat">
      <span>{label}</span>
      <strong>{value}</strong>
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
        className="ds-analytics-panel"
        data-emphasis={emphasis.has('revenue') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Revenue trend</span>
            <h2>{formatTRY(data.netRevenue)}</h2>
            <p>Net revenue after cancellations.</p>
          </div>
          <div className="ds-analytics-stat-row">
            <Stat label="Avg / day" value={formatTRY(Math.round(revenueStats.avg))} />
            <Stat
              label="Best day"
              value={`${data.labels[revenueStats.bestIndex] ?? '-'} - ${formatTRY(
                revenueStats.bestValue
              )}`}
            />
          </div>
        </div>
        <div className="ds-analytics-legend" aria-hidden="true">
          <span className="ds-analytics-legend-item">
            <i className="ds-analytics-legend-swatch ds-analytics-legend-swatch-revenue" />
            Current
          </span>
          {data.compareNetSeries ? (
            <span className="ds-analytics-legend-item">
              <i className="ds-analytics-legend-swatch ds-analytics-legend-swatch-compare" />
              Previous
            </span>
          ) : null}
        </div>
        <div className="ds-analytics-chart-shell">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            {({ width, height }) => (
              <ComposedChart
                width={width}
                height={height}
                data={trendData}
                margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="dsRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={REVENUE} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={REVENUE} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART_GRID} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={(value: number | string) => compactNumber(Number(value))}
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip content={<TrendTooltip />} cursor={{ stroke: CHART_GRID }} />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  stroke={REVENUE}
                  strokeWidth={2}
                  fill="url(#dsRevenueFill)"
                  dot={false}
                />
                {data.compareNetSeries ? (
                  <Line
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="compareRevenue"
                    stroke={COMPARE}
                    strokeWidth={1.4}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                ) : null}
              </ComposedChart>
            )}
          </SafeResponsiveChart>
        </div>
      </article>

      <article
        className="ds-analytics-panel"
        data-emphasis={emphasis.has('bookings') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Bookings trend</span>
            <h2>{data.bookingCount.toLocaleString()}</h2>
            <p>Daily booking intake in the selected range.</p>
          </div>
          <div className="ds-analytics-stat-row">
            <Stat label="Avg / day" value={Math.round(bookingStats.avg).toLocaleString()} />
            <Stat
              label="Peak day"
              value={`${data.labels[bookingStats.bestIndex] ?? '-'} - ${bookingStats.bestValue.toLocaleString()}`}
            />
          </div>
        </div>
        <div className="ds-analytics-chart-shell">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            {({ width, height }) => (
              <ComposedChart
                width={width}
                height={height}
                data={trendData}
                margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke={CHART_GRID} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(value: number | string) => compactNumber(Number(value))}
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                />
                <Tooltip content={<TrendTooltip />} cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }} />
                <Bar dataKey="bookings" fill={BOOKINGS} radius={[5, 5, 0, 0]} maxBarSize={18} />
                {data.compareBookingSeries ? (
                  <Line
                    type="monotone"
                    dataKey="compareBookings"
                    stroke={COMPARE}
                    strokeWidth={1.4}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                ) : null}
              </ComposedChart>
            )}
          </SafeResponsiveChart>
        </div>
      </article>

      <article
        className="ds-analytics-panel"
        data-emphasis={emphasis.has('cancellation') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Cancellation trend</span>
            <h2>{formatPercent(data.cancellationRate)}</h2>
            <p>Daily cancellation rate and spikes.</p>
          </div>
          <div className="ds-analytics-stat-row">
            <Stat label="Cancelled" value={data.cancelled.toLocaleString()} />
            <Stat
              label="Highest day"
              value={`${data.labels[cancellationStats.bestIndex] ?? '-'} - ${formatPercent(
                cancellationStats.bestValue
              )}`}
            />
          </div>
        </div>
        <div className="ds-analytics-chart-shell">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            {({ width, height }) => (
              <ComposedChart
                width={width}
                height={height}
                data={trendData}
                margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="dsCancellationFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CANCELLATION} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={CANCELLATION} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART_GRID} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(value: number | string) => `${Number(value).toFixed(0)}%`}
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                />
                <Tooltip content={<TrendTooltip />} cursor={{ fill: 'rgba(220, 38, 38, 0.05)' }} />
                <Area
                  type="monotone"
                  dataKey="cancellation"
                  stroke={CANCELLATION}
                  strokeWidth={2}
                  fill="url(#dsCancellationFill)"
                  dot={false}
                />
                {data.compareCancellationSeries ? (
                  <Line
                    type="monotone"
                    dataKey="compareCancellation"
                    stroke={COMPARE}
                    strokeWidth={1.4}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                ) : null}
              </ComposedChart>
            )}
          </SafeResponsiveChart>
        </div>
      </article>

      <article
        className="ds-analytics-panel"
        data-emphasis={emphasis.has('funnel') ? 'high' : 'normal'}
      >
        <div className="ds-analytics-panel-head">
          <div className="ds-analytics-title-block">
            <span className="ds-analytics-kicker">Conversion funnel</span>
            <h2>{data.funnelOverall}%</h2>
            <p>From homepage traffic to paid booking.</p>
          </div>
          <div className="ds-analytics-stat-row">
            <Stat
              label="Largest drop"
              value={
                largestDropStage
                  ? `${largestDropStage.label} - ${largestDropStage.dropOffPctFromPrevious ?? 0}%`
                  : 'No drop-off'
              }
            />
          </div>
        </div>
        <div className="ds-analytics-chart-shell">
          <SafeResponsiveChart className="ds-analytics-chart-frame">
            {({ width, height }) => (
              <BarChart
                width={width}
                height={height}
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
              >
                <CartesianGrid stroke={CHART_GRID} horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="label"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  width={88}
                  tick={{ fill: CHART_AXIS, fontSize: 10 }}
                />
                <Tooltip content={<FunnelTooltip />} cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }} />
                <Bar dataKey="count" radius={[0, 5, 5, 0]} barSize={14}>
                  {funnelData.map((entry, index) => (
                    <Cell
                      key={`${entry.label}-${index}`}
                      fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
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
