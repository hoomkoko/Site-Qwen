import Link from 'next/link';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';

export interface NeedsAttentionItem {
  id: string;
  label: string;
  count: number;
  severity: 'blocker' | 'warning' | 'info';
  href: string;
  detail?: string;
}

export function DashboardNeedsAttention({ items }: { items: NeedsAttentionItem[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <section
        className="ds-needs-attention ds-needs-attention--clear"
        aria-label="Needs attention"
      >
        <div className="ds-needs-attention-header">
          <h2>Needs attention</h2>
          <span className="ds-needs-attention-count">0 items</span>
        </div>
        <p className="ds-needs-attention-empty">
          All operational queues are clear. No items need immediate attention.
        </p>
      </section>
    );
  }

  return (
    <section className="ds-needs-attention" aria-label="Needs attention">
      <div className="ds-needs-attention-header">
        <h2>Needs attention</h2>
        <span className="ds-needs-attention-count">
          {total} item{total !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="ds-needs-attention-grid">
        {items
          .filter((item) => item.count > 0)
          .map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="ds-attention-card"
              data-severity={item.severity}
            >
              <div className="ds-attention-card-top">
                <SeverityBadge severity={item.severity}>{item.label}</SeverityBadge>
                <strong className="ds-attention-card-count">{item.count}</strong>
              </div>
              {item.detail && <p className="ds-attention-card-detail">{item.detail}</p>}
            </Link>
          ))}
      </div>
    </section>
  );
}
