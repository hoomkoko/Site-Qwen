'use client';

import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { analyzePreviewQa } from './preview-qa-engine';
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
  const qa = analyzePreviewQa(studio);
  const qaIssues = qa.issues;
  const annotated = qaIssues.map((issue) => ({
    text: issue.text,
    severity: issue.severity === 'blocker' ? 'blocked' : 'warning',
    section:
      issue.action.type === 'focus-section' ? issue.action.section : ('options' as FormSection),
  }));

  const blockerCount = annotated.filter((item) => item.severity === 'blocked').length;
  const warningCount = annotated.length - blockerCount;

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
        <div className="ts-rail-content-score">
          <span className="ts-rail-label">Content score</span>
          <span className="ts-rail-value">
            {qa.contentScore.ratio}% ({qa.contentScore.band})
          </span>
          {qa.contradictions.length > 0 && (
            <span className="ts-rail-value">
              {qa.contradictions.length} contradiction{qa.contradictions.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {annotated.length > 0 && (
        <div className="ts-rail-block">
          <span className="ts-rail-label">
            {blockerCount > 0 ? `${blockerCount} blocker${blockerCount > 1 ? 's' : ''}` : null}
            {blockerCount > 0 && warningCount > 0 ? ' | ' : null}
            {warningCount > 0 ? `${warningCount} warning${warningCount > 1 ? 's' : ''}` : null}
          </span>
          <ul className="ts-warnings-list">
            {annotated.map((item, index) => (
              <li
                key={`${item.text}-${index}`}
                className="ts-warning-item"
                data-severity={item.severity}
              >
                <button
                  type="button"
                  className="ts-warning-btn"
                  onClick={() => onFocusSection(item.section)}
                  title={`Open ${item.section} editor`}
                >
                  {item.text}
                  <span className="ts-warning-arrow">-&gt;</span>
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
