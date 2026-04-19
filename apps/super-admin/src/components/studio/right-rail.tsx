'use client';

import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { FormSection } from './tour-studio-section-cards';

export function RightRail({
  studio,
  onFocusSection,
  onOpenPreview,
  onOpenOptions,
}: {
  studio: SuperAdminTourStudio;
  onFocusSection: (section: FormSection) => void;
  onOpenPreview: () => void;
  onOpenOptions: () => void;
}) {
  const allWarnings = [
    ...studio.blockers.map((b) => ({
      text: b,
      severity: 'blocked' as const,
      section: 'options' as FormSection,
    })),
    ...studio.warnings.map((w) => ({
      text: w,
      severity: 'warning' as const,
      section: 'preview' as FormSection,
    })),
  ];

  const annotated = allWarnings.map((w) => {
    let section: FormSection = 'preview';
    if (/hero|media|image|gallery|photo/i.test(w.text)) section = 'media';
    else if (/subtitle|description|highlight|content/i.test(w.text)) section = 'itinerary';
    else if (/option/i.test(w.text)) section = 'options';
    else if (/pricing|price/i.test(w.text)) section = 'pricing-availability';
    else if (/meeting|pickup|location/i.test(w.text)) section = 'meeting-point';
    else if (/itinerary|stop/i.test(w.text)) section = 'itinerary';
    return { ...w, section };
  });

  return (
    <aside className="ts-right-rail">
      <div className="ts-rail-block">
        <span className="ts-rail-label">Readiness</span>
        <div className="ts-readiness-full">
          <div className="ts-readiness-score">
            <span className="ts-readiness-num">{studio.tour.readinessScore}%</span>
            <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
          </div>
          <div className="ts-readiness-checklist">
            {studio.tour.readiness.map((item) => (
              <div key={item.label} className="ts-readiness-row" data-state={item.state}>
                <span>{item.label}</span>
                <strong>{item.state}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {annotated.length > 0 && (
        <div className="ts-rail-block">
          <span className="ts-rail-label">
            {studio.blockers.length > 0 &&
              `${studio.blockers.length} blocker${studio.blockers.length > 1 ? 's' : ''}`}
            {studio.blockers.length > 0 && studio.warnings.length > 0 && ' · '}
            {studio.warnings.length > 0 &&
              `${studio.warnings.length} warning${studio.warnings.length > 1 ? 's' : ''}`}
          </span>
          <ul className="ts-warnings-list">
            {annotated.map((w, i) => (
              <li key={i} className="ts-warning-item" data-severity={w.severity}>
                <button
                  type="button"
                  className="ts-warning-btn"
                  onClick={() => onFocusSection(w.section)}
                  title={`Open ${w.section} editor`}
                >
                  {w.text}
                  <span className="ts-warning-arrow">→</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="ts-rail-block">
        <span className="ts-rail-label">Last edited</span>
        <span className="ts-rail-value">{studio.tour.updatedLabel}</span>
        {studio.tour.lastPublishedLabel && (
          <>
            <span className="ts-rail-label" style={{ marginTop: '8px' }}>
              Last published
            </span>
            <span className="ts-rail-value">{studio.tour.lastPublishedLabel}</span>
          </>
        )}
      </div>

      <div className="ts-rail-block">
        <span className="ts-rail-label">Quick actions</span>
        <div className="ts-rail-actions">
          <button type="button" className="control-secondary-link" onClick={onOpenPreview}>
            Open preview panel
          </button>
          <button type="button" className="control-secondary-link" onClick={onOpenOptions}>
            Open options drawer
          </button>
          <Link href="/media" className="control-secondary-link">
            Media library
          </Link>
        </div>
      </div>

      <div className="ts-rail-block">
        <span className="ts-rail-label">Next action</span>
        <p className="ts-rail-next-action">{studio.tour.nextAction}</p>
      </div>
    </aside>
  );
}
