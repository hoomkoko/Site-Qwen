import Link from 'next/link';

import { SeverityBadge } from '@/components/ui/control-plane-primitives';

export interface NeedsAttentionItem {
  id: string;
  label: string;
  count: number;
  severity: 'blocker' | 'warning' | 'info';
  href: string;
  detail?: string;
}

function severityLabel(severity: NeedsAttentionItem['severity']) {
  if (severity === 'blocker') return 'Immediate';
  if (severity === 'warning') return 'Watch';
  return 'Queued';
}

export function DashboardNeedsAttention({ items }: { items: NeedsAttentionItem[] }) {
  const activeItems = items.filter((item) => item.count > 0);
  const total = activeItems.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <section
        className="ds-needs-attention ds-needs-attention--clear"
        aria-label="Needs attention"
      >
        <div className="ds-needs-attention-header">
          <div>
            <h2>Needs attention</h2>
            <p className="ds-section-subtle">All operational queues are currently clear.</p>
          </div>
          <span className="ds-needs-attention-count">0 items</span>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-needs-attention" aria-label="Needs attention">
      <div className="ds-needs-attention-header">
        <div>
          <h2>Needs attention</h2>
          <p className="ds-section-subtle">
            The highest-friction queues for the current operating window.
          </p>
        </div>
        <span className="ds-needs-attention-count">
          {total} item{total !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="ds-needs-attention-grid">
        {activeItems.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="ds-attention-card"
            data-severity={item.severity}
          >
            <div className="ds-attention-card-top">
              <span className="ds-attention-card-title">{item.label}</span>
              <strong className="ds-attention-card-count">{item.count}</strong>
            </div>
            <p className="ds-attention-card-detail">{item.detail ?? 'Requires operator review.'}</p>
            <div className="ds-attention-card-footer">
              <SeverityBadge severity={item.severity}>{severityLabel(item.severity)}</SeverityBadge>
              <span className="ds-attention-card-link">Open queue</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
