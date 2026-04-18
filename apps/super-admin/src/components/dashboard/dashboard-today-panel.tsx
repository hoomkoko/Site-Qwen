import Link from 'next/link';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';

export interface TodayItem {
  id: string;
  label: string;
  value: string | number;
  severity?: 'blocker' | 'warning' | 'info';
  href?: string;
  detail?: string;
}

export function DashboardTodayPanel({ items }: { items: TodayItem[] }) {
  if (items.length === 0) {
    return (
      <section className="ds-today-panel" aria-label="Today">
        <div className="ds-today-header">
          <h2>Today</h2>
          <span className="ds-today-date">
            {new Date().toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
        <p className="ds-today-empty">No scheduled activity for today.</p>
      </section>
    );
  }

  return (
    <section className="ds-today-panel" aria-label="Today">
      <div className="ds-today-header">
        <h2>Today</h2>
        <span className="ds-today-date">
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </div>
      <div className="ds-today-grid">
        {items.map((item) => {
          const inner = (
            <div className="ds-today-card" data-severity={item.severity ?? 'info'}>
              <span className="ds-today-card-label">{item.label}</span>
              <strong className="ds-today-card-value">{item.value}</strong>
              {item.detail && <span className="ds-today-card-detail">{item.detail}</span>}
              {item.severity && (
                <SeverityBadge severity={item.severity}>{item.severity}</SeverityBadge>
              )}
            </div>
          );

          return item.href ? (
            <Link key={item.id} href={item.href} className="ds-today-card-link">
              {inner}
            </Link>
          ) : (
            <div key={item.id}>{inner}</div>
          );
        })}
      </div>
    </section>
  );
}
