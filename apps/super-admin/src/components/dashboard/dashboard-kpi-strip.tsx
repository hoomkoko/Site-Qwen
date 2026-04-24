'use client';

import Link from 'next/link';
import { ArrowUpRight, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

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
  sparkline?: number[];
}

function getDeltaTone(delta?: string) {
  if (!delta || delta === 'Compare off') return 'muted';
  if (delta.startsWith('+')) return 'up';
  if (delta.startsWith('-')) return 'down';
  return 'muted';
}

function DeltaIcon({ tone }: { tone: string }) {
  if (tone === 'up') return <TrendingUp size={13} aria-hidden="true" />;
  if (tone === 'down') return <TrendingDown size={13} aria-hidden="true" />;
  return <Minus size={13} aria-hidden="true" />;
}

function normalizeSparkline(values: number[]) {
  if (values.length < 2) return '';
  const max = Math.max(...values);
  const min = Math.min(...values);
  const spread = Math.max(1, max - min);

  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * 100;
      const y = 28 - ((value - min) / spread) * 24;
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

export function DashboardKpiStrip({ cards }: { cards: KpiCardData[] }) {
  return (
    <motion.section
      className="ds-kpi-strip"
      aria-label="Dashboard KPIs"
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.055,
          },
        },
      }}
    >
      {cards.map((card, index) => {
        const deltaTone = getDeltaTone(card.delta);
        const path = normalizeSparkline(card.sparkline ?? []);
        const content = (
          <>
            <div className="ds-kpi-card-head">
              <span className="ds-kpi-label">{card.label}</span>
              {card.delta ? (
                <span className="ds-kpi-delta" data-tone={deltaTone}>
                  <DeltaIcon tone={deltaTone} />
                  {card.delta}
                </span>
              ) : null}
            </div>
            <div className="ds-kpi-card-main">
              <strong className="ds-kpi-value">{card.value}</strong>
              {path ? (
                <svg
                  className="ds-kpi-sparkline"
                  viewBox="0 0 100 32"
                  role="img"
                  aria-label={`${card.label} micro trend`}
                  focusable="false"
                >
                  <path className="ds-kpi-sparkline-bg" d={path} />
                  <path className="ds-kpi-sparkline-line" d={path} />
                </svg>
              ) : null}
            </div>
            <p className="ds-kpi-note">
              <span>{card.severityLabel ?? card.detail ?? ' '}</span>
              {card.href ? <ArrowUpRight size={14} aria-hidden="true" /> : null}
            </p>
          </>
        );

        return (
          <motion.div
            key={card.key}
            className="ds-kpi-motion"
            variants={{
              hidden: { opacity: 0, y: 10 },
              show: { opacity: 1, y: 0 },
            }}
            transition={{ duration: 0.28, delay: index * 0.015 }}
            whileHover={{ y: -2 }}
            whileTap={card.href ? { scale: 0.995 } : undefined}
          >
            {card.href ? (
              <Link href={card.href} className="ds-kpi-card" data-tone={card.tone ?? 'neutral'}>
                {content}
              </Link>
            ) : (
              <article className="ds-kpi-card" data-tone={card.tone ?? 'neutral'}>
                {content}
              </article>
            )}
          </motion.div>
        );
      })}
    </motion.section>
  );
}
