'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { SectionCardDef } from './tour-studio-section-cards';

export function SectionCardBlock({
  card,
  studio,
  onEdit,
  onOpenPreview,
  onOpenOptions,
  isExpanded,
  onToggle,
}: {
  card: SectionCardDef;
  studio: SuperAdminTourStudio;
  onEdit: () => void;
  onOpenPreview: () => void;
  onOpenOptions: () => void;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const summary = card.getSummary(studio);
  const warnings = card.getWarnings(studio);
  const state = card.getCompletionState(studio);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isExpanded && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isExpanded]);

  return (
    <article
      ref={cardRef}
      className="ts-section-card"
      data-state={state}
      id={`overview-${card.overviewId}`}
    >
      <div
        className="ts-section-card-head"
        onClick={onToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        style={{ cursor: 'pointer' }}
      >
        <div>
          <span className="ts-section-card-kicker">{card.kicker}</span>
          <h3 className="ts-section-card-title">{card.label}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <StatusBadge tone={state}>{state}</StatusBadge>
          <span className="ts-section-card-chevron" data-expanded={isExpanded ? 'true' : 'false'}>
            ▸
          </span>
        </div>
      </div>
      {isExpanded && (
        <>
          <p className="ts-section-card-summary">{summary}</p>
          {warnings.length > 0 && (
            <ul className="ts-section-card-warnings">
              {warnings.map((w) => (
                <li key={w}>
                  <SeverityBadge severity="warning">!</SeverityBadge>
                  {w}
                </li>
              ))}
            </ul>
          )}
          <div className="ts-section-card-actions">
            <button type="button" className="ts-section-edit-btn" onClick={onEdit}>
              Edit {card.label}
            </button>
            {card.overviewId === 'options' && (
              <button type="button" className="ts-section-action-link" onClick={onOpenOptions}>
                + Add option
              </button>
            )}
            {card.overviewId === 'preview' && (
              <button type="button" className="ts-section-action-link" onClick={onOpenPreview}>
                Open preview
              </button>
            )}
            {card.overviewId === 'media' && (
              <Link href="/media" className="ts-section-action-link">
                Media library ↗
              </Link>
            )}
          </div>
        </>
      )}
    </article>
  );
}
