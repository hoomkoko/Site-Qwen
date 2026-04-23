import Link from 'next/link';

import { SeverityBadge } from '@/components/ui/control-plane-primitives';

export interface TodayItem {
  id: string;
  label: string;
  value: string | number;
  severity?: 'blocker' | 'warning' | 'info';
  href?: string;
  detail?: string;
}

export function DashboardTodayPanel({ items }: { items: TodayItem[] }) {
  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (items.length === 0) {
    return (
      <section className="ds-today-panel" aria-label="Today">
        <div className="ds-today-header">
          <div>
            <h2>Live today</h2>
            <p className="ds-section-subtle">No scheduled activity for today.</p>
          </div>
          <span className="ds-today-date">{todayLabel}</span>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-today-panel" aria-label="Today">
      <div className="ds-today-header">
        <div>
          <h2>Live today</h2>
          <p className="ds-section-subtle">Current-day pace and commercial intake.</p>
        </div>
        <span className="ds-today-date">{todayLabel}</span>
      </div>

      <div className="ds-today-grid">
        {items.map((item) => {
          const content = (
            <div className="ds-today-card" data-severity={item.severity ?? 'info'}>
              <span className="ds-today-card-label">{item.label}</span>
              <strong className="ds-today-card-value">{item.value}</strong>
              {item.detail ? <span className="ds-today-card-detail">{item.detail}</span> : null}
              {item.severity ? (
                <div className="ds-today-card-badge">
                  <SeverityBadge severity={item.severity}>{item.severity}</SeverityBadge>
                </div>
              ) : null}
            </div>
          );

          return item.href ? (
            <Link key={item.id} href={item.href} className="ds-today-card-link">
              {content}
            </Link>
          ) : (
            <div key={item.id}>{content}</div>
          );
        })}
      </div>
    </section>
  );
}
