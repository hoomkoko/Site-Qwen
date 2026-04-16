'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';

import {
  updateTourInlineFieldAction,
  updateTourReleaseAction,
} from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';
import type { TourLifecycleState, TourVisibility } from '@/lib/super-admin-data';
import type { SuperAdminTourStudio, TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { OptionStudioEditorForm } from './option-studio-editor-form';
import { TourStudioEditorForm } from './tour-studio-editor-form';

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

type DrawerState = 'closed' | 'list' | string; // 'closed' | 'list' | optionId

interface SectionCardDef {
  id: FormSection;
  overviewId: string;
  label: string;
  kicker: string;
  getSummary: (studio: SuperAdminTourStudio) => string;
  getWarnings: (studio: SuperAdminTourStudio) => string[];
  getCompletionState: (studio: SuperAdminTourStudio) => 'ready' | 'watch' | 'blocked';
}

// ─── Section card definitions ─────────────────────────────────────────────────

const SECTION_CARDS: SectionCardDef[] = [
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
      if (s.gallery.length < 3) w.push('Gallery needs at least 3 images');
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
      if (s.includes.length < 2) w.push('Add at least 2 inclusions');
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
    getWarnings: (s) => (!s.itineraryStops.length ? ['Itinerary not configured'] : []),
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
    getWarnings: (s) => (s.meetingPointsCount === 0 ? ['Meeting point not configured'] : []),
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
      if (s.bookingQuestionsCount > 0) parts.push(`${s.bookingQuestionsCount} booking Q`);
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
      const defaultOpt = s.options.find((o) => o.isDefault);
      const parts = [`${s.options.length} option${s.options.length !== 1 ? 's' : ''}`];
      if (defaultOpt) parts.push(`Default: ${defaultOpt.title}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.options.length) w.push('No sellable options — tour cannot be booked');
      else if (!s.options.some((o) => o.isDefault)) w.push('No default option assigned');
      return w;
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
        : 'Ready to preview — manual refresh',
    getWarnings: (s) => s.warnings.slice(0, 3),
    getCompletionState: (s) => (s.warnings.length > 0 ? 'watch' : 'ready'),
  },
];

// ─── Workspace header ─────────────────────────────────────────────────────────

function WorkspaceHeader({
  studio,
  onOpenSection,
  onOpenOptions,
}: {
  studio: SuperAdminTourStudio;
  onOpenSection: (section: FormSection) => void;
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
    startTransition(() => {
      void updateTourInlineFieldAction(data);
    });
  }

  function handleVisibilityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as TourVisibility;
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
          onClick={() => onOpenSection('preview')}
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
              <button
                type="button"
                role="menuitem"
                className="ts-more-item"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenOptions();
                }}
              >
                Options studio (drawer)
              </button>
              <Link
                href={`/catalog/options?tour=${studio.tour.id}`}
                role="menuitem"
                className="ts-more-item ts-more-link"
                onClick={() => setMoreOpen(false)}
              >
                Full Options studio ↗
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

function SectionCardBlock({
  card,
  studio,
  onEdit,
  onOpenOptions,
}: {
  card: SectionCardDef;
  studio: SuperAdminTourStudio;
  onEdit: () => void;
  onOpenOptions: () => void;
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
          <button type="button" className="ts-section-action-link" onClick={onOpenOptions}>
            + Add option
          </button>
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
  onOpenSection: (section: FormSection) => void;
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

  const annotated = allWarnings.map((w) => {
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
          <Link
            href={`/catalog/tours/${studio.tour.id}/preview`}
            className="control-secondary-link"
          >
            Full preview page
          </Link>
          <Link href={`/catalog/options?tour=${studio.tour.id}`} className="control-secondary-link">
            Options studio
          </Link>
          <Link href="/content-media/library" className="control-secondary-link">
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
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      aria-label={`Edit ${sectionLabels[section]}`}
    >
      <div className="ts-dialog-inner" onClick={(e) => e.stopPropagation()}>
        <div className="ts-dialog-header">
          <div>
            <span className="ts-dialog-kicker">Tour Studio</span>
            <h2 className="ts-dialog-title">{sectionLabels[section]}</h2>
          </div>
          <button type="button" className="ts-dialog-close" onClick={onClose} aria-label="Close">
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

// ─── Preview dialog ───────────────────────────────────────────────────────────

type PreviewSurface = 'pdp' | 'cart' | 'checkout';

function PreviewDialog({ studio, onClose }: { studio: SuperAdminTourStudio; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [surface, setSurface] = useState<PreviewSurface>('pdp');
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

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

  function handleRefresh() {
    setRefreshing(true);
    if (iframeRef.current) {
      const src = iframeRef.current.src;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) iframeRef.current.src = src;
        setLastRefreshed(new Date());
        setRefreshing(false);
      }, 80);
    } else {
      setLastRefreshed(new Date());
      setRefreshing(false);
    }
  }

  const previewUrl = `/catalog/tours/${studio.tour.id}/preview?surface=${surface}`;
  const refreshLabel = lastRefreshed
    ? `Refreshed ${lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Not refreshed — manual only';

  const SURFACES: { id: PreviewSurface; label: string }[] = [
    { id: 'pdp', label: 'PDP' },
    { id: 'cart', label: 'Cart summary' },
    { id: 'checkout', label: 'Checkout' },
  ];

  return (
    <dialog
      ref={(el) => {
        (dialogRef as React.MutableRefObject<HTMLDialogElement | null>).current = el;
        open(el);
      }}
      className="ts-section-dialog ts-preview-dialog"
      onClick={handleBackdropClick}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      aria-label="Storefront preview"
    >
      <div className="ts-dialog-inner" onClick={(e) => e.stopPropagation()}>
        <div className="ts-dialog-header ts-preview-header">
          <div className="ts-preview-header-left">
            <div>
              <span className="ts-dialog-kicker">Tour Studio</span>
              <h2 className="ts-dialog-title">Preview</h2>
            </div>
            <div className="ts-preview-tabs" role="tablist" aria-label="Preview surface">
              {SURFACES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={surface === s.id}
                  className="ts-preview-tab"
                  data-active={surface === s.id ? 'true' : undefined}
                  onClick={() => setSurface(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="ts-preview-header-right">
            <span className="ts-preview-stale-label">{refreshLabel}</span>
            <button
              type="button"
              className="control-secondary-link ts-header-btn"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? 'Loading…' : '↻ Refresh'}
            </button>
            <Link
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="control-secondary-link ts-header-btn"
            >
              Open ↗
            </Link>
            <button
              type="button"
              className="ts-dialog-close"
              onClick={onClose}
              aria-label="Close preview"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="ts-preview-body">
          {lastRefreshed ? (
            <iframe
              ref={iframeRef}
              src={previewUrl}
              className="ts-preview-iframe"
              title={`Preview — ${studio.tour.title} — ${surface}`}
            />
          ) : (
            <div className="ts-preview-empty">
              <span className="ts-preview-empty-icon" aria-hidden>
                □
              </span>
              <strong>Preview not loaded</strong>
              <p>
                Click <strong>↻ Refresh</strong> to load the current draft. Preview uses manual
                refresh only and does not update automatically.
              </p>
              <button type="button" className="control-primary-link" onClick={handleRefresh}>
                ↻ Load preview
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

// ─── Option Studio drawer ─────────────────────────────────────────────────────

function OptionDrawerRow({ option, onEdit }: { option: TourStudioOptionCard; onEdit: () => void }) {
  return (
    <article className="ts-option-row" data-state={option.state}>
      <div className="ts-option-row-head">
        <div className="ts-option-row-identity">
          <strong className="ts-option-row-title">{option.title}</strong>
          <span className="ts-option-row-price">{option.priceLabel}</span>
        </div>
        <div className="ts-option-row-badges">
          {option.isDefault && (
            <span className="ts-option-badge ts-option-badge-default">Default</span>
          )}
          {option.isPopular && (
            <span className="ts-option-badge ts-option-badge-popular">Popular</span>
          )}
          <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
        </div>
      </div>
      <div className="ts-option-row-facts">
        <span>{option.scheduleSummary}</span>
        <span>{option.languageSummary}</span>
      </div>
      <div className="ts-option-row-actions">
        <button type="button" className="ts-section-edit-btn ts-option-edit-btn" onClick={onEdit}>
          Edit option
        </button>
        <Link
          href={`/catalog/options/${option.id}?tour=current`}
          className="ts-section-action-link"
        >
          Full editor ↗
        </Link>
      </div>
    </article>
  );
}

function OptionStudioDrawer({
  studio,
  initialOptionId,
  onClose,
}: {
  studio: SuperAdminTourStudio;
  initialOptionId: string | null;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(initialOptionId);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const first = drawerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    first?.focus();
  }, [selectedId]);

  const selectedOption = studio.options.find((o) => o.id === selectedId) ?? null;

  return (
    <>
      <div className="ts-drawer-backdrop" aria-hidden onClick={onClose} />

      <aside
        ref={drawerRef}
        className="ts-option-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={selectedOption ? `Edit option: ${selectedOption.title}` : 'Options'}
      >
        <div className="ts-drawer-header">
          <div className="ts-drawer-header-left">
            {selectedOption ? (
              <>
                <button
                  type="button"
                  className="ts-drawer-back-btn"
                  onClick={() => setSelectedId(null)}
                >
                  ← Options
                </button>
                <div>
                  <span className="ts-dialog-kicker">Editing option</span>
                  <h2 className="ts-dialog-title">{selectedOption.title}</h2>
                </div>
              </>
            ) : (
              <div>
                <span className="ts-dialog-kicker">Tour Studio</span>
                <h2 className="ts-dialog-title">
                  Options <span className="ts-drawer-count">({studio.options.length})</span>
                </h2>
              </div>
            )}
          </div>
          <button
            type="button"
            className="ts-dialog-close"
            onClick={onClose}
            aria-label="Close options"
          >
            ✕
          </button>
        </div>

        <div className="ts-drawer-body">
          {selectedOption ? (
            <OptionStudioEditorForm
              tourId={studio.tour.id}
              option={selectedOption}
              drawerMode
              onSaveSuccess={() => setSelectedId(null)}
            />
          ) : (
            <div className="ts-drawer-option-list">
              {studio.options.length === 0 ? (
                <div className="ts-drawer-empty">
                  <strong>No options yet</strong>
                  <p>Create the first sellable option so this tour can be booked.</p>
                  <Link
                    href={`/catalog/options?tour=${studio.tour.id}&create=1`}
                    className="control-primary-link"
                  >
                    Create first option
                  </Link>
                </div>
              ) : (
                <>
                  <div className="ts-drawer-option-actions">
                    <Link
                      href={`/catalog/options?tour=${studio.tour.id}&create=1`}
                      className="control-secondary-link"
                    >
                      + New option
                    </Link>
                    <Link
                      href={`/catalog/options?tour=${studio.tour.id}`}
                      className="control-ghost-button"
                    >
                      Full studio ↗
                    </Link>
                  </div>
                  {studio.options.map((option) => (
                    <OptionDrawerRow
                      key={option.id}
                      option={option}
                      onEdit={() => setSelectedId(option.id)}
                    />
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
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
  const [drawerState, setDrawerState] = useState<DrawerState>('closed');

  const handleOpenSection = useCallback((section: FormSection) => {
    setOpenSection(section);
  }, []);

  const handleCloseSection = useCallback(() => {
    setOpenSection(null);
  }, []);

  const handleOpenOptions = useCallback(() => {
    setDrawerState('list');
  }, []);

  const handleOpenOption = useCallback((optionId: string) => {
    setDrawerState(optionId);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerState('closed');
  }, []);

  const isPreviewOpen = openSection === 'preview';
  const isEditorOpen = openSection !== null && !isPreviewOpen;
  const drawerOpen = drawerState !== 'closed';
  const drawerInitialOptionId = drawerState === 'list' ? null : drawerState;

  return (
    <div className="ts-workspace">
      <WorkspaceHeader
        studio={studio}
        onOpenSection={handleOpenSection}
        onOpenOptions={handleOpenOptions}
      />

      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus} ts-release-alert`}>
          {releaseFeedbackMessage}
        </p>
      )}

      <div className="ts-body">
        <main className="ts-overview">
          <div className="ts-overview-grid">
            {SECTION_CARDS.map((card) => (
              <SectionCardBlock
                key={card.overviewId}
                card={card}
                studio={studio}
                onEdit={() =>
                  card.overviewId === 'options' ? handleOpenOptions() : handleOpenSection(card.id)
                }
                onOpenOptions={handleOpenOptions}
              />
            ))}
          </div>

          {studio.options.length > 0 && (
            <section className="ts-options-inline">
              <div className="ts-options-inline-head">
                <span className="ts-section-card-kicker">Options</span>
                <h3>Sellable options ({studio.options.length})</h3>
                <button
                  type="button"
                  className="ts-section-action-link"
                  onClick={handleOpenOptions}
                >
                  + Add option
                </button>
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
                    </div>
                    <button
                      type="button"
                      className="control-secondary-link option-edit-link"
                      onClick={() => handleOpenOption(option.id)}
                    >
                      Edit option
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>

        <RightRail studio={studio} onOpenSection={handleOpenSection} />
      </div>

      {isEditorOpen && (
        <SectionDialog
          studio={studio}
          section={openSection!}
          mediaAssets={mediaAssets}
          onClose={handleCloseSection}
        />
      )}

      {isPreviewOpen && <PreviewDialog studio={studio} onClose={handleCloseSection} />}

      {drawerOpen && (
        <OptionStudioDrawer
          studio={studio}
          initialOptionId={drawerInitialOptionId}
          onClose={handleCloseDrawer}
        />
      )}
    </div>
  );
}
