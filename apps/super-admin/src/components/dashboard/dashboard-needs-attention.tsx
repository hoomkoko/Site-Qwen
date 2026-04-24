'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, Home, ImageOff, MessageSquareWarning } from 'lucide-react';
import { motion } from 'motion/react';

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

function AttentionIcon({ id }: { id: string }) {
  if (id.includes('media')) return <ImageOff size={18} aria-hidden="true" />;
  if (id.includes('homepage')) return <Home size={18} aria-hidden="true" />;
  if (id.includes('review')) return <MessageSquareWarning size={18} aria-hidden="true" />;
  return <AlertTriangle size={18} aria-hidden="true" />;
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

      <motion.div
        className="ds-needs-attention-grid"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.045 } },
        }}
      >
        {activeItems.map((item) => (
          <motion.div
            key={item.id}
            variants={{
              hidden: { opacity: 0, y: 8 },
              show: { opacity: 1, y: 0 },
            }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.996 }}
          >
            <Link href={item.href} className="ds-attention-card" data-severity={item.severity}>
              <div className="ds-attention-card-top">
                <span className="ds-attention-card-icon">
                  <AttentionIcon id={item.id} />
                </span>
                <strong className="ds-attention-card-count">{item.count}</strong>
              </div>
              <span className="ds-attention-card-title">{item.label}</span>
              <p className="ds-attention-card-detail">
                {item.detail ?? 'Requires operator review.'}
              </p>
              <div className="ds-attention-card-footer">
                <SeverityBadge severity={item.severity}>
                  {severityLabel(item.severity)}
                </SeverityBadge>
                <span className="ds-attention-card-link">
                  Open queue
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
