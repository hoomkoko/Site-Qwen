import { SeverityBadge } from '@/components/workspace/control-plane-primitives';

type Tone = 'success' | 'danger' | 'warning' | 'default';

function formatDelta(delta: number): string {
  return `${delta > 0 ? '+' : ''}${delta}%`;
}

export interface TrendMetric {
  id: string;
  label: string;
  value: string;
  delta?: number | null;
  deltaLabel?: string;
  tone?: Tone;
  series?: number[];
}

function MiniSparkline({ data, tone = 'default' }: { data: number[]; tone?: Tone }) {
  if (data.length < 2) return null;

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const w = 120;
  const h = 32;
  const step = w / (data.length - 1);
  const stroke =
    tone === 'success'
      ? '#1e7a57'
      : tone === 'danger'
        ? '#a13f33'
        : tone === 'warning'
          ? '#926712'
          : '#2e5b8a';

  const points = data.map((v, i) => `${i * step},${h - ((v - min) / span) * h}`).join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="ds-sparkline">
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DashboardTrendStrip({ metrics }: { metrics: TrendMetric[] }) {
  return (
    <section className="ds-trend-strip" aria-label="This week trends">
      <div className="ds-trend-strip-header">
        <h2>This week</h2>
      </div>
      <div className="ds-trend-strip-grid">
        {metrics.map((metric) => (
          <article key={metric.id} className="ds-trend-card" data-tone={metric.tone ?? 'default'}>
            <div className="ds-trend-card-head">
              <span className="ds-trend-card-label">{metric.label}</span>
              {metric.delta != null && (
                <span
                  className="ds-trend-card-delta"
                  data-direction={metric.delta > 0 ? 'up' : metric.delta < 0 ? 'down' : 'flat'}
                >
                  {formatDelta(metric.delta)}
                </span>
              )}
            </div>
            <strong className="ds-trend-card-value">{metric.value}</strong>
            {metric.deltaLabel && (
              <span className="ds-trend-card-delta-label">{metric.deltaLabel}</span>
            )}
            {metric.series && metric.series.length > 1 && (
              <MiniSparkline data={metric.series} tone={metric.tone} />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
