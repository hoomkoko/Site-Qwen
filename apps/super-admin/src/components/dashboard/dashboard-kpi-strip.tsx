import { SeverityBadge } from '@/components/workspace/control-plane-primitives';

export interface KpiCardData {
  key: string;
  label: string;
  value: string;
  delta?: string;
  detail?: string;
  severity?: 'blocker' | 'warning' | 'info';
  severityLabel?: string;
}

export function DashboardKpiStrip({ cards }: { cards: KpiCardData[] }) {
  return (
    <section className="metric-strip cp-metric-strip s2d-kpi-strip" aria-label="Dashboard KPIs">
      {cards.map((card) => (
        <article key={card.key} className="metric-tile s2d-kpi-card">
          <div className="s2d-kpi-row">
            <span>{card.label}</span>
            {card.delta && <span className="s2d-kpi-delta">{card.delta}</span>}
          </div>
          <strong>{card.value}</strong>
          {card.severity && card.severityLabel ? (
            <small>
              <SeverityBadge severity={card.severity}>{card.severityLabel}</SeverityBadge>
            </small>
          ) : card.detail ? (
            <small>{card.detail}</small>
          ) : null}
        </article>
      ))}
    </section>
  );
}
