'use client';

import Link from 'next/link';
import { useCallback, useRef, useState, useTransition } from 'react';

import {
  updateTourInlineFieldAction,
  updateTourReleaseAction,
} from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { TourLifecycleState, TourVisibility } from '@/lib/super-admin-data';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm } from './tour-studio-editor-form';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';

// ─── Types ────────────────────────────────────────────────────────────────────

type FormSection =
  | 'basics'
  | 'taxonomy'
  | 'media'
  | 'commercials'
  | 'logistics'
  | 'content'
  | 'quality'
  | 'preview'
  | 'seo'
  | 'publish';

interface SectionCard {
  id: FormSection;
  overviewId: string;
  label: string;
  kicker: string;
  getSummary: (studio: SuperAdminTourStudio) => string;
  getWarnings: (studio: SuperAdminTourStudio) => string[];
  getCompletionState: (studio: SuperAdminTourStudio) => 'ready' | 'watch' | 'blocked';
}

// ─── Section card definitions ─────────────────────────────────────────────────

const SECTION_CARDS: SectionCard[] = [
  {
    id: 'basics',
    overviewId: 'basics',
    label: 'Basics',
    kicker: 'Identity & status',
    getSummary: (s) =>
      [s.tour.title, s.subtitle ?? null, s.tour.category, s.tour.city].filter(Boolean).join(' · '),
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.subtitle) w.push('No subtitle — add storefront copy');
      if (!s.slug) w.push('Slug not set');
      return w;
    },
    getCompletionState: (s) => (!s.tour.title || !s.status ? 'blocked' : 'ready'),
  },
  {
    id: 'media',
    overviewId: 'media',
    label: 'Media',
    kicker: 'Hero & gallery',
    getSummary: (s) => {
      const parts: string[] = [];
      if (s.heroImage) parts.push('Hero set');
      else parts.push('No hero image');
      if (s.gallery.length > 0) parts.push(`${s.gallery.length} gallery images`);
      else parts.push('No gallery');
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.heroImage) w.push('Missing hero image');
      if (s.gallery.length < 3) w.push('Gallery needs more images');
      return w;
    },
    getCompletionState: (s) =>
      !s.heroImage ? 'blocked' : s.gallery.length < 3 ? 'watch' : 'ready',
  },
  {
    id: 'content',
    overviewId: 'experience',
    label: 'Experience Content',
    kicker: 'Description & highlights',
    getSummary: (s) => {
      const parts: string[] = [];
      if (s.description) parts.push('Description set');
      else parts.push('No description');
      parts.push(`${s.highlights.length} highlight${s.highlights.length !== 1 ? 's' : ''}`);
      if (s.includes.length > 0) parts.push(`${s.includes.length} inclusions`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.description) w.push('Description missing');
      if (s.highlights.length < 3) w.push('Add at least 3 highlights');
      return w;
    },
    getCompletionState: (s) =>
      !s.description ? 'blocked' : s.highlights.length < 3 ? 'watch' : 'ready',
  },
  {
    id: 'content',
    overviewId: 'itinerary',
    label: 'Itinerary',
    kicker: 'Stops & route',
    getSummary: (s) => {
      if (!s.itineraryStops.length) return 'No itinerary stops configured';
      return `${s.itineraryStops.length} stop${s.itineraryStops.length !== 1 ? 's' : ''} defined`;
    },
    getWarnings: (s) => {
      if (!s.itineraryStops.length) return ['Itinerary not configured'];
      return [];
    },
    getCompletionState: (s) => (!s.itineraryStops.length ? 'watch' : 'ready'),
  },
  {
    id: 'logistics',
    overviewId: 'logistics',
    label: 'Meeting & Logistics',
    kicker: 'Location & pickup',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(
        s.meetingPointsCount > 0
          ? `${s.meetingPointsCount} meeting point${s.meetingPointsCount !== 1 ? 's' : ''}`
          : 'No meeting points'
      );
      if (s.pickupSummary) parts.push(s.pickupSummary);
      if (s.guideLanguages.length > 0) parts.push(s.guideLanguages.slice(0, 2).join(', '));
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (s.meetingPointsCount === 0) w.push('Meeting point not configured');
      return w;
    },
    getCompletionState: (s) => (s.meetingPointsCount === 0 ? 'watch' : 'ready'),
  },
  {
    id: 'commercials',
    overviewId: 'pricing',
    label: 'Pricing & Availability',
    kicker: 'Commercial posture',
    getSummary: (s) => {
      const parts: string[] = [s.tour.priceBand];
      parts.push(`${s.options.length} option${s.options.length !== 1 ? 's' : ''}`);
      if (s.bookingQuestionsCount > 0) parts.push(`${s.bookingQuestionsCount} booking questions`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (s.options.length === 0) w.push('No sellable options');
      if (s.price === 0) w.push('Base price is zero');
      return w;
    },
    getCompletionState: (s) =>
      s.price === 0 && s.options.length === 0
        ? 'blocked'
        : s.options.length === 0
          ? 'watch'
          : 'ready',
  },
  {
    id: 'commercials',
    overviewId: 'options',
    label: 'Options',
    kicker: 'Sellable option architecture',
    getSummary: (s) => {
      if (!s.options.length) return 'No options configured';
      const defaultOption = s.options.find((o) => o.priceLabel);
      const parts = [`${s.options.length} option${s.options.length !== 1 ? 's' : ''}`];
      if (defaultOption) parts.push(defaultOption.title);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      if (!s.options.length) return ['No sellable options — tour cannot be booked'];
      return [];
    },
    getCompletionState: (s) => (!s.options.length ? 'blocked' : 'ready'),
  },
  {
    id: 'preview',
    overviewId: 'preview',
    label: 'Preview',
    kicker: 'Storefront preview',
    getSummary: (s) =>
      s.warnings.length > 0
        ? `${s.warnings.length} content warning${s.warnings.length !== 1 ? 's' : ''}`
        : 'Ready to preview',
    getWarnings: (s) => s.warnings.slice(0, 3),
    getCompletionState: (s) => (s.warnings.length > 0 ? 'watch' : 'ready'),
  },
];

// ─── Workspace header ─────────────────────────────────────────────────────────

function WorkspaceHeader({
  studio,
  onOpenSection,
}: {
  studio: SuperAdminTourStudio;
  onOpenSection: (section: FormSection) => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [, startTransition] = useTransition();

  function handleStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourLifecycleState;
    const data = new FormData();
    data.append('tourId', studio.tour.id);
    data.append('field', 'status');
    data.append('value', next);
    startTransition(() => {
      void updateTourInlineFieldAction(data);
    });
  }

  function handleVisibilityChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourVisibility;
    const data = new FormData();
    data.append('tourId', studio.tour.id);
    data.append('field', 'visibility');
    data.append('value', next);
    startTransition(() => {
      void updateTourInlineFieldAction(data);
    });
  }

  return (
    <header className="ts-header">
      <div className="ts-header-left">
        <Link href="/catalog/tours" className="ts-back-link">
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
        {/* Save draft */}
        <form action={updateTourReleaseAction} className="ts-header-form">
          <input type="hidden" name="tourId" value={studio.tour.id} />
          <input type="hidden" name="action" value="submit" />
          <button type="submit" className="control-secondary-link ts-header-btn">
            Save draft
          </button>
        </form>

        {/* Publish */}
        <form action={updateTourReleaseAction} className="ts-header-form">
          <input type="hidden" name="tourId" value={studio.tour.id} />
          <input type="hidden" name="action" value="publish" />
          <button type="submit" className="control-primary-link ts-header-btn">
            Publish
          </button>
        </form>

        {/* Preview */}
        <Link
          href={`/catalog/tours/${studio.tour.id}/preview`}
          className="control-secondary-link ts-header-btn"
        >
          Preview
        </Link>

        {/* More actions */}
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
                  onOpenSection('seo');
                }}
              >
                SEO & Metadata
              </button>
              <button
                type="button"
                role="menuitem"
                className="ts-more-item"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenSection('quality');
                }}
              >
                Quality & Governance
              </button>
              <Link
                href={`/catalog/options?tour=${studio.tour.id}`}
                role="menuitem"
                className="ts-more-item ts-more-link"
                onClick={() => setMoreOpen(false)}
              >
                Options studio ↗
              </Link>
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

// ─── Section card ─────────────────────────────────────────────────────────────

function SectionCard({
  card,
  studio,
  onEdit,
}: {
  card: SectionCard;
  studio: SuperAdminTourStudio;
  onEdit: () => void;
}) {
  const summary = card.getSummary(studio);
  const warnings = card.getWarnings(studio);
  const state = card.getCompletionState(studio);

  return (
    <article className="ts-section-card" data-state={state}>
      <div className="ts-section-card-head">
        <div>
          <span className="ts-section-card-kicker">{card.kicker}</span>
          <h3 className="ts-section-card-title">{card.label}</h3>
        </div>
        <StatusBadge tone={state}>{state}</StatusBadge>
      </div>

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
          <Link
            href={`/catalog/options?tour=${studio.tour.id}&create=1`}
            className="ts-section-action-link"
          >
            + Add option
          </Link>
        )}
        {card.overviewId === 'media' && (
          <Link href="/content-media/library" className="ts-section-action-link">
            Media library ↗
          </Link>
        )}
      </div>
    </article>
  );
}

// ─── Right rail ───────────────────────────────────────────────────────────────

function RightRail({
  studio,
  onOpenSection,
}: {
  studio: SuperAdminTourStudio;
  onOpenSection: (section: FormSection, overviewId?: string) => void;
}) {
  const allWarnings = [
    ...studio.blockers.map((b) => ({
      text: b,
      severity: 'blocked' as const,
      section: 'quality' as FormSection,
    })),
    ...studio.warnings.map((w) => ({
      text: w,
      severity: 'warning' as const,
      section: 'quality' as FormSection,
    })),
  ];

  // Annotate warnings with their most likely section
  const annotatedWarnings = allWarnings.map((w) => {
    let section: FormSection = 'quality';
    if (/hero|media|image|gallery|photo/i.test(w.text)) section = 'media';
    else if (/subtitle|description|highlight|content/i.test(w.text)) section = 'content';
    else if (/option|pricing|price/i.test(w.text)) section = 'commercials';
    else if (/meeting|pickup|location/i.test(w.text)) section = 'logistics';
    else if (/itinerary|stop/i.test(w.text)) section = 'content';
    return { ...w, section };
  });

  return (
    <aside className="ts-right-rail">
      {/* Readiness summary */}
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

      {/* Soft warnings */}
      {annotatedWarnings.length > 0 && (
        <div className="ts-rail-block">
          <span className="ts-rail-label">
            {studio.blockers.length > 0 &&
              `${studio.blockers.length} blocker${studio.blockers.length > 1 ? 's' : ''}`}
            {studio.blockers.length > 0 && studio.warnings.length > 0 && ' · '}
            {studio.warnings.length > 0 &&
              `${studio.warnings.length} warning${studio.warnings.length > 1 ? 's' : ''}`}
          </span>
          <ul className="ts-warnings-list">
            {annotatedWarnings.map((w, index) => (
              <li key={index} className="ts-warning-item" data-severity={w.severity}>
                <button
                  type="button"
                  className="ts-warning-btn"
                  onClick={() => onOpenSection(w.section)}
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

      {/* Meta */}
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

      {/* Quick actions */}
      <div className="ts-rail-block">
        <span className="ts-rail-label">Quick actions</span>
        <div className="ts-rail-actions">
          <Link
            href={`/catalog/tours/${studio.tour.id}/preview`}
            className="control-secondary-link"
          >
            Preview
          </Link>
          <Link href={`/catalog/options?tour=${studio.tour.id}`} className="control-secondary-link">
            Options studio
          </Link>
          <Link href="/content-media/library" className="control-secondary-link">
            Media library
          </Link>
        </div>
      </div>

      {/* Next action */}
      <div className="ts-rail-block">
        <span className="ts-rail-label">Next action</span>
        <p className="ts-rail-next-action">{studio.tour.nextAction}</p>
      </div>
    </aside>
  );
}

// ─── Section dialog ───────────────────────────────────────────────────────────

function SectionDialog({
  studio,
  section,
  mediaAssets,
  onClose,
}: {
  studio: SuperAdminTourStudio;
  section: FormSection;
  mediaAssets?: MediaPickerAsset[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open/close the native dialog
  const open = useCallback((el: HTMLDialogElement | null) => {
    if (el && !el.open) el.showModal();
  }, []);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      onClose();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key === 'Escape') onClose();
  }

  const sectionLabels: Record<FormSection, string> = {
    basics: 'Basics',
    taxonomy: 'Taxonomy',
    media: 'Media',
    commercials: 'Pricing & Availability',
    logistics: 'Meeting & Logistics',
    content: 'Experience Content',
    quality: 'Quality & Governance',
    preview: 'Preview',
    seo: 'SEO & Metadata',
    publish: 'Publish',
  };

  return (
    <dialog
      ref={(el) => {
        (dialogRef as React.MutableRefObject<HTMLDialogElement | null>).current = el;
        open(el);
      }}
      className="ts-section-dialog"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      aria-label={`Edit ${sectionLabels[section]}`}
    >
      <div className="ts-dialog-inner" onClick={(e) => e.stopPropagation()}>
        <div className="ts-dialog-header">
          <div>
            <span className="ts-dialog-kicker">Tour Studio</span>
            <h2 className="ts-dialog-title">{sectionLabels[section]}</h2>
          </div>
          <button
            type="button"
            className="ts-dialog-close"
            onClick={onClose}
            aria-label="Close editor"
          >
            ✕
          </button>
        </div>

        <div className="ts-dialog-body">
          <TourStudioEditorForm
            studio={studio}
            mediaAssets={mediaAssets}
            initialSection={section}
            dialogMode
            onSaveSuccess={onClose}
          />
        </div>
      </div>
    </dialog>
  );
}

// ─── Main workspace ───────────────────────────────────────────────────────────

export function TourStudioWorkspace({
  studio,
  mediaAssets,
  releaseFeedbackStatus,
  releaseFeedbackMessage,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  releaseFeedbackStatus: 'success' | 'error' | null;
  releaseFeedbackMessage: string | null;
}) {
  const [openSection, setOpenSection] = useState<FormSection | null>(null);

  const handleOpenSection = useCallback((section: FormSection) => {
    setOpenSection(section);
  }, []);

  const handleCloseSection = useCallback(() => {
    setOpenSection(null);
  }, []);

  return (
    <div className="ts-workspace">
      {/* Workspace header */}
      <WorkspaceHeader studio={studio} onOpenSection={handleOpenSection} />

      {/* Release feedback */}
      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus} ts-release-alert`}>
          {releaseFeedbackMessage}
        </p>
      )}

      {/* Main body */}
      <div className="ts-body">
        {/* Section overview grid */}
        <main className="ts-overview">
          <div className="ts-overview-grid">
            {SECTION_CARDS.map((card) => (
              <SectionCard
                key={card.overviewId}
                card={card}
                studio={studio}
                onEdit={() => handleOpenSection(card.id)}
              />
            ))}
          </div>

          {/* Options inline block */}
          {studio.options.length > 0 && (
            <section className="ts-options-inline">
              <div className="ts-options-inline-head">
                <span className="ts-section-card-kicker">Options</span>
                <h3>Sellable options ({studio.options.length})</h3>
                <Link
                  href={`/catalog/options?tour=${studio.tour.id}&create=1`}
                  className="ts-section-action-link"
                >
                  + Add option
                </Link>
              </div>
              <div className="studio-card-grid">
                {studio.options.map((option) => (
                  <article key={option.id} className="option-summary-card">
                    <div className="option-summary-head">
                      <div>
                        <strong>{option.title}</strong>
                        <span>{option.priceLabel}</span>
                      </div>
                      <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
                    </div>
                    <div className="option-summary-facts">
                      <span>{option.scheduleSummary}</span>
                      <span>{option.languageSummary}</span>
                      <span>{option.meetingSummary}</span>
                    </div>
                    <Link
                      href={`/catalog/options?tour=${studio.tour.id}&option=${option.id}`}
                      className="control-secondary-link option-edit-link"
                    >
                      Edit option
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>

        {/* Right rail */}
        <RightRail studio={studio} onOpenSection={handleOpenSection} />
      </div>

      {/* Section dialog */}
      {openSection && (
        <SectionDialog
          studio={studio}
          section={openSection}
          mediaAssets={mediaAssets}
          onClose={handleCloseSection}
        />
      )}
    </div>
  );
}
