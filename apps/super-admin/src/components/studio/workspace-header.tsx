'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';

import {
  updateTourInlineFieldAction,
  updateTourReleaseAction,
} from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import type { TourLifecycleState, TourVisibility } from '@/lib/super-admin-data';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { FormSection } from './tour-studio-section-cards';

export function WorkspaceHeader({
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
  const [moreOpen, setMoreOpen] = useState(false);
  const [, startTransition] = useTransition();

  function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as TourLifecycleState;
    const data = new FormData();
    data.append('tourId', studio.tour.id);
    data.append('field', 'status');
    data.append('value', next);
    startTransition(() => void updateTourInlineFieldAction(data));
  }

  function handleVisibilityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as TourVisibility;
    const data = new FormData();
    data.append('tourId', studio.tour.id);
    data.append('field', 'visibility');
    data.append('value', next);
    startTransition(() => void updateTourInlineFieldAction(data));
  }

  return (
    <header className="ts-header">
      <div className="ts-header-left">
        <Link href="/tours" className="ts-back-link">
          ← Tours
        </Link>
        <div className="ts-header-identity">
          <h1 className="ts-header-title">{studio.tour.title}</h1>
          {studio.subtitle && <span className="ts-header-subtitle">{studio.subtitle}</span>}
        </div>
        <div className="ts-header-badges">
          <select
            className="ts-status-select"
            defaultValue={studio.tour.lifecycle}
            onChange={handleStatusChange}
            aria-label="Tour status"
          >
            <option value="draft">Draft</option>
            <option value="validated">Validated</option>
            <option value="published">Published</option>
            <option value="qa-blocked">QA blocked</option>
          </select>
          <select
            className="ts-status-select ts-visibility-select"
            defaultValue={studio.tour.visibility}
            onChange={handleVisibilityChange}
            aria-label="Tour visibility"
          >
            <option value="visible">Visible</option>
            <option value="limited">Limited</option>
            <option value="hidden">Hidden</option>
          </select>
          <div className="ts-readiness-signal" title={`${studio.tour.readinessScore}% readiness`}>
            <meter
              min={0}
              max={100}
              value={studio.tour.readinessScore}
              className="ts-readiness-meter"
            />
            <span className="ts-readiness-label">{studio.tour.readinessScore}%</span>
          </div>
        </div>
      </div>

      <div className="ts-header-actions">
        <form action={updateTourReleaseAction} className="ts-header-form">
          <input type="hidden" name="tourId" value={studio.tour.id} />
          <input type="hidden" name="action" value="submit" />
          <button type="submit" className="control-secondary-link ts-header-btn">
            Save draft
          </button>
        </form>
        <form action={updateTourReleaseAction} className="ts-header-form">
          <input type="hidden" name="tourId" value={studio.tour.id} />
          <input type="hidden" name="action" value="publish" />
          <button type="submit" className="control-primary-link ts-header-btn">
            Publish
          </button>
        </form>
        <button
          type="button"
          className="control-secondary-link ts-header-btn"
          onClick={onOpenPreview}
        >
          Preview
        </button>

        <div className="ts-more-menu">
          <button
            type="button"
            className="control-ghost-button ts-more-trigger"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
          >
            •••
          </button>
          {moreOpen && (
            <div className="ts-more-popover" role="menu" onMouseLeave={() => setMoreOpen(false)}>
              <button
                type="button"
                role="menuitem"
                className="ts-more-item"
                onClick={() => {
                  setMoreOpen(false);
                  onFocusSection('homepage-merchandising');
                }}
              >
                Homepage & Merchandising
              </button>
              <button
                type="button"
                role="menuitem"
                className="ts-more-item"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenOptions();
                }}
              >
                Options (drawer)
              </button>
              <div className="ts-more-sep" />
              <form action={updateTourReleaseAction}>
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="archive" />
                <button type="submit" role="menuitem" className="ts-more-item ts-more-item-danger">
                  Archive tour
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
