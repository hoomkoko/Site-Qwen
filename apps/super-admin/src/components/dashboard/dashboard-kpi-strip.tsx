import Link from 'next/link';

export interface KpiCardData {
  key: string;
  label: string;
  value: string;
  delta?: string;
  detail?: string;
  severity?: 'blocker' | 'warning' | 'info';
  severityLabel?: string;
  href?: string;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}

function getDeltaTone(delta?: string) {
  if (!delta || delta === 'Compare off') return 'muted';
  if (delta.startsWith('+')) return 'up';
  if (delta.startsWith('-')) return 'down';
  return 'muted';
}

export function DashboardKpiStrip({ cards }: { cards: KpiCardData[] }) {
  return (
    <section className="ds-kpi-strip" aria-label="Dashboard KPIs">
      {cards.map((card) => {
        const content = (
          <>
            <div className="ds-kpi-card-head">
              <span className="ds-kpi-label">{card.label}</span>
              {card.delta ? (
                <span className="ds-kpi-delta" data-tone={getDeltaTone(card.delta)}>
                  {card.delta}
                </span>
              ) : null}
            </div>
            <strong className="ds-kpi-value">{card.value}</strong>
            <p className="ds-kpi-note">{card.severityLabel ?? card.detail ?? ' '}</p>
          </>
        );

        return card.href ? (
          <Link
            key={card.key}
            href={card.href}
            className="ds-kpi-card"
            data-tone={card.tone ?? 'neutral'}
          >
            {content}
          </Link>
        ) : (
          <article key={card.key} className="ds-kpi-card" data-tone={card.tone ?? 'neutral'}>
            {content}
          </article>
        );
      })}
    </section>
  );
}
