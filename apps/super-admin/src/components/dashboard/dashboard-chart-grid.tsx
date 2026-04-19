import type { StorefrontFunnelStage } from '@/lib/super-admin-analytics';

type Tone = 'success' | 'danger' | 'warning' | 'default';

function formatTRY(value: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value);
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
      ? 'var(--success)'
      : tone === 'danger'
        ? 'var(--danger)'
        : tone === 'warning'
          ? 'var(--warning)'
          : 'var(--info)';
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

function Funnel({ stages }: { stages: StorefrontFunnelStage[] }) {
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
  emphasis: Set<string>;
}

export function DashboardChartGrid({ data }: { data: ChartPanelData }) {
  const revenueStats = summary(data.netSeries);
  const bookingStats = summary(data.bookingSeries);
  const cancellationStats = summary(data.cancellationSeries);

  return (
    <section className="s2d-chart-grid" aria-label="Trend charts">
      <article
        className="workspace-panel s2d-panel"
        data-emphasis={data.emphasis.has('revenue') ? 'high' : 'normal'}
      >
        <div className="s2d-panel-head">
          <div>
            <span className="s2d-panel-kicker">Revenue trend</span>
            <strong className="s2d-panel-value">{formatTRY(data.netRevenue)}</strong>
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
              {data.labels[revenueStats.best] ?? '-'} ({formatTRY(revenueStats.bestValue)})
            </strong>
          </div>
        </div>
        <MiniLineChart
          labels={data.labels}
          data={data.netSeries}
          compareData={data.compareNetSeries}
          tone="success"
          formatValue={formatTRY}
        />
      </article>
      <article
        className="workspace-panel s2d-panel"
        data-emphasis={data.emphasis.has('bookings') ? 'high' : 'normal'}
      >
        <div className="s2d-panel-head">
          <div>
            <span className="s2d-panel-kicker">Bookings trend</span>
            <strong className="s2d-panel-value">{data.bookingCount.toLocaleString()}</strong>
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
              {data.labels[bookingStats.best] ?? '-'} ({bookingStats.bestValue.toLocaleString()})
            </strong>
          </div>
          <div className="ds-chart-stat">
            <span className="ds-chart-stat-label">Weakest day</span>
            <strong className="ds-chart-stat-value">
              {data.labels[bookingStats.weak] ?? '-'} ({bookingStats.weakValue.toLocaleString()})
            </strong>
          </div>
        </div>
        <MiniLineChart
          labels={data.labels}
          data={data.bookingSeries}
          compareData={data.compareBookingSeries}
        />
      </article>
      <article
        className="workspace-panel s2d-panel"
        data-emphasis={data.emphasis.has('cancellation') ? 'high' : 'normal'}
      >
        <div className="s2d-panel-head">
          <div>
            <span className="s2d-panel-kicker">Cancellation trend</span>
            <strong className="s2d-panel-value">{data.cancellationRate.toFixed(1)}%</strong>
          </div>
        </div>
        <div className="ds-chart-summary">
          <div className="ds-chart-stat">
            <span className="ds-chart-stat-label">Cancellation count</span>
            <strong className="ds-chart-stat-value">{data.cancelled.toLocaleString()}</strong>
          </div>
          <div className="ds-chart-stat">
            <span className="ds-chart-stat-label">Average rate / day</span>
            <strong className="ds-chart-stat-value">{cancellationStats.avg.toFixed(1)}%</strong>
          </div>
          <div className="ds-chart-stat">
            <span className="ds-chart-stat-label">Highest day</span>
            <strong className="ds-chart-stat-value">
              {data.labels[cancellationStats.best] ?? '-'} ({cancellationStats.bestValue.toFixed(1)}
              %)
            </strong>
          </div>
        </div>
        <MiniLineChart
          labels={data.labels}
          data={data.cancellationSeries}
          compareData={data.compareCancellationSeries}
          tone="danger"
          formatValue={(v) => `${v.toFixed(1)}%`}
        />
      </article>
      <article
        className="workspace-panel s2d-panel"
        data-emphasis={data.emphasis.has('funnel') ? 'high' : 'normal'}
      >
        <div className="s2d-panel-head">
          <div>
            <span className="s2d-panel-kicker">Storefront conversion funnel</span>
            <strong className="s2d-panel-value">{data.funnelOverall}% overall conversion</strong>
          </div>
        </div>
        <Funnel stages={data.funnelStages} />
      </article>
    </section>
  );
}
