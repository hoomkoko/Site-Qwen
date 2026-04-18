'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import {
  archiveOptionAction,
  duplicateOptionAction,
  setOptionDefaultAction,
  updateTourInlineFieldAction,
  updateTourReleaseAction,
} from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';
import type { TourLifecycleState, TourVisibility } from '@/lib/super-admin-data';
import {
  createEmptyOptionCard,
  type SuperAdminTourStudio,
  type TourStudioOptionCard,
} from '@/lib/super-admin-studio-data';

import { OptionStudioEditorForm } from './option-studio-editor-form';
import { TourStudioEditorForm, type TourStudioSection } from './tour-studio-editor-form';
import { DEFAULT_TAB, TAB_OVERVIEW_IDS, type TourStudioTabId } from './tour-studio-tab-defs';
import { TourStudioTabNav } from './tour-studio-tab-nav';

// ─── Types ────────────────────────────────────────────────────────────────────

type FormSection = TourStudioSection;
type OnboardingStep = 'option' | 'media' | 'pricing' | 'studio';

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
    id: 'itinerary',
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
    id: 'itinerary',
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
    id: 'meeting-point',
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
    id: 'pricing-availability',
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
    id: 'options',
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
  {
    id: 'homepage-merchandising',
    overviewId: 'merchandising',
    label: 'Homepage & Merchandising',
    kicker: 'Feature eligibility',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(s.isFeatured ? 'Featured on homepage' : 'Not featured');
      if (s.badge) parts.push(`Badge: ${s.badge}`);
      if (s.customTag) parts.push(`Tag: ${s.customTag}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.isFeatured) w.push('Homepage feature eligibility not enabled');
      if (!s.badge && !s.customTag) w.push('No merchandising badge/tag set');
      return w;
    },
    getCompletionState: (s) => (s.isFeatured || s.badge || s.customTag ? 'ready' : 'watch'),
  },
];

const SECTION_TO_TAB: Record<FormSection, TourStudioTabId> = {
  basics: 'overview',
  media: 'media',
  itinerary: 'overview',
  'meeting-point': 'schedule',
  'pricing-availability': 'pricing',
  options: 'options',
  preview: 'publish',
  'homepage-merchandising': 'seo',
  taxonomy: 'overview',
  commercials: 'pricing',
  logistics: 'schedule',
  content: 'overview',
  quality: 'publish',
  seo: 'seo',
  publish: 'publish',
};

function resolveTabForSection(section: FormSection) {
  return SECTION_TO_TAB[section] ?? DEFAULT_TAB;
}

function getFirstSectionForTab(tabId: TourStudioTabId): FormSection {
  return (
    SECTION_CARDS.find((card) => TAB_OVERVIEW_IDS[tabId].includes(card.overviewId))?.id ?? 'basics'
  );
}

// ─── Workspace header ─────────────────────────────────────────────────────────

function WorkspaceHeader({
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

// ─── Section card ─────────────────────────────────────────────────────────────

function SectionCardBlock({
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

// ─── Right rail ───────────────────────────────────────────────────────────────

function RightRail({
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

// ─── Section dialog ───────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
    'meeting-point': 'Meeting Point',
    itinerary: 'Itinerary',
    taxonomy: 'Taxonomy',
    media: 'Media',
    options: 'Options',
    'pricing-availability': 'Pricing & Availability',
    'homepage-merchandising': 'Homepage & Merchandising',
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

function PreviewDialog({
  studio,
  stale = false,
  onFocusSection,
  onOpenOptions,
  onClose,
}: {
  studio: SuperAdminTourStudio;
  stale?: boolean;
  onFocusSection: (section: FormSection) => void;
  onOpenOptions: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [surface, setSurface] = useState<PreviewSurface>('pdp');
  const [loadedSurface, setLoadedSurface] = useState<PreviewSurface | null>(null);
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
    )
      onClose();
  }

  function handleRefresh() {
    setRefreshing(true);
    const nextSurface = surface;
    if (iframeRef.current) {
      const src = `/tours/${studio.tour.id}/preview?tab=${nextSurface}`;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) iframeRef.current.src = src;
        setLoadedSurface(nextSurface);
        setLastRefreshed(new Date());
        setRefreshing(false);
      }, 80);
    } else {
      setLoadedSurface(nextSurface);
      setLastRefreshed(new Date());
      setRefreshing(false);
    }
  }

  const previewUrl = `/tours/${studio.tour.id}/preview?tab=${surface}`;
  const loadedPreviewUrl = loadedSurface
    ? `/tours/${studio.tour.id}/preview?tab=${loadedSurface}`
    : null;
  const selectedSurfaceIsStale = loadedSurface !== null && loadedSurface !== surface;
  const previewIsStale = stale || selectedSurfaceIsStale;
  const refreshLabel = lastRefreshed
    ? `Refreshed ${lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Not refreshed — manual only';
  const previewWarnings = [
    ...(!studio.heroImage
      ? [
          {
            text: 'Add a hero image so the PDP and cart thumbnail do not fall back to a placeholder.',
            severity: 'warning' as const,
            actionLabel: 'Fix media',
            action: () => onFocusSection('media'),
          },
        ]
      : []),
    ...(!studio.subtitle
      ? [
          {
            text: 'Add a subtitle so homepage cards and the PDP header have supporting copy.',
            severity: 'warning' as const,
            actionLabel: 'Fix basics',
            action: () => onFocusSection('basics'),
          },
        ]
      : []),
    ...(studio.options.length === 0
      ? [
          {
            text: 'Create at least one sellable option before relying on cart or checkout previews.',
            severity: 'blocked' as const,
            actionLabel: 'Open options',
            action: () => onOpenOptions(),
          },
        ]
      : []),
    ...(!studio.options.some((option) => option.isDefault)
      ? [
          {
            text: 'Assign a default option so the selected booking posture is unambiguous in preview.',
            severity: 'warning' as const,
            actionLabel: 'Review options',
            action: () => onOpenOptions(),
          },
        ]
      : []),
    ...(studio.meetingPointsCount === 0
      ? [
          {
            text: 'Configure a meeting point so checkout summary does not show missing logistics.',
            severity: 'warning' as const,
            actionLabel: 'Fix logistics',
            action: () => onFocusSection('meeting-point'),
          },
        ]
      : []),
    ...(studio.itineraryStops.length === 0
      ? [
          {
            text: 'Add itinerary stops so the PDP experience section does not feel empty.',
            severity: 'info' as const,
            actionLabel: 'Fix content',
            action: () => onFocusSection('itinerary'),
          },
        ]
      : []),
  ];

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
            <span className="ts-preview-stale-label">
              {previewIsStale
                ? selectedSurfaceIsStale
                  ? `Selected ${surface} view is not loaded - refresh to update`
                  : 'Editor has unsaved changes - preview may be stale'
                : refreshLabel}
            </span>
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
          <div className="ts-preview-layout">
            <div className="ts-preview-canvas-shell">
              {lastRefreshed && loadedPreviewUrl ? (
                <iframe
                  ref={iframeRef}
                  src={loadedPreviewUrl}
                  className="ts-preview-iframe"
                  title={`Preview — ${studio.tour.title} — ${loadedSurface ?? surface}`}
                />
              ) : (
                <div className="ts-preview-empty">
                  <span className="ts-preview-empty-icon" aria-hidden>
                    □
                  </span>
                  <strong>Preview not loaded</strong>
                  <p>
                    Click <strong>↻ Refresh</strong> to load the current draft. Preview uses manual
                    refresh only.
                  </p>
                  <button type="button" className="control-primary-link" onClick={handleRefresh}>
                    ↻ Load preview
                  </button>
                </div>
              )}
            </div>

            <aside className="ts-preview-rail">
              <div className="ts-preview-rail-head">
                <span className="ts-dialog-kicker">Preview checks</span>
                <strong>
                  {previewWarnings.length ? `${previewWarnings.length} issue(s)` : 'All clear'}
                </strong>
              </div>

              {previewWarnings.length > 0 ? (
                <ul className="ts-preview-warning-list">
                  {previewWarnings.map((warning) => (
                    <li key={warning.text} className="ts-preview-warning-item">
                      <div className="ts-preview-warning-copy">
                        <SeverityBadge
                          severity={warning.severity === 'blocked' ? 'blocker' : warning.severity}
                        >
                          {warning.severity === 'blocked'
                            ? 'Issue'
                            : warning.severity === 'warning'
                              ? 'Warn'
                              : 'Info'}
                        </SeverityBadge>
                        <span>{warning.text}</span>
                      </div>
                      <button
                        type="button"
                        className="ts-section-action-link"
                        onClick={() => {
                          warning.action();
                          onClose();
                        }}
                      >
                        {warning.actionLabel}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ts-preview-rail-empty">
                  Preview checks are clear across PDP, cart, and checkout surfaces.
                </p>
              )}
            </aside>
          </div>
        </div>
      </div>
    </dialog>
  );
}

// ─── Option warnings helper ───────────────────────────────────────────────────

function deriveOptionWarnings(
  option: TourStudioOptionCard,
  allOptions: TourStudioOptionCard[]
): { text: string; severity: 'blocked' | 'warning' }[] {
  const warnings: { text: string; severity: 'blocked' | 'warning' }[] = [];

  if (!option.title.trim()) warnings.push({ text: 'Option title is missing', severity: 'blocked' });
  if (option.price <= 0) warnings.push({ text: 'Base price is not set', severity: 'blocked' });
  if (option.scheduleSummary === 'Schedule needed')
    warnings.push({ text: 'No schedule or availability set', severity: 'blocked' });
  if (!option.languages.length && !option.greetingLang)
    warnings.push({ text: 'No guide language configured', severity: 'warning' });
  if (!option.summaryBullets.length)
    warnings.push({
      text: 'No summary bullets — storefront option will look empty',
      severity: 'warning',
    });
  if (option.meetingSummary === 'Meeting override needed')
    warnings.push({ text: 'Meeting point not configured for this option', severity: 'warning' });

  // Duplicate title check
  const titleLower = option.title.trim().toLowerCase();
  if (titleLower) {
    const duplicates = allOptions.filter(
      (o) => o.id !== option.id && o.title.trim().toLowerCase() === titleLower
    );
    if (duplicates.length)
      warnings.push({ text: 'Title duplicates another option', severity: 'warning' });
  }

  // Differentiation check (non-default options)
  if (!option.isDefault && !option.summaryBullets.length && !option.differenceSummary.length) {
    warnings.push({ text: 'No differentiation from default option', severity: 'warning' });
  }

  return warnings;
}

// ─── Option preview hint ──────────────────────────────────────────────────────

function OptionPreviewHint({ option }: { option: TourStudioOptionCard }) {
  return (
    <div className="ts-option-preview-hint">
      <div className="ts-option-preview-hint-head">
        <span className="ts-rail-label">Storefront appearance</span>
        <div className="ts-option-preview-hint-badges">
          {option.isDefault && (
            <span className="ts-option-badge ts-option-badge-default">Default</span>
          )}
          {option.isPopular && (
            <span className="ts-option-badge ts-option-badge-popular">Popular</span>
          )}
          {option.reserveNowPay && (
            <span className="ts-option-badge ts-option-badge-rnpl">Reserve now</span>
          )}
        </div>
      </div>
      <div className="ts-option-preview-card">
        <div className="ts-option-preview-title">{option.title || <em>No title yet</em>}</div>
        <div className="ts-option-preview-price">{option.priceLabel}</div>
        {option.summaryBullets.length > 0 ? (
          <ul className="ts-option-preview-bullets">
            {option.summaryBullets.slice(0, 3).map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        ) : (
          <p className="ts-option-preview-empty-bullets">
            No summary bullets — add them in Commercial section
          </p>
        )}
        <div className="ts-option-preview-meta">
          <span>{option.scheduleSummary}</span>
          <span>{option.languageSummary}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Option Studio drawer ─────────────────────────────────────────────────────

type DrawerView = 'list' | 'edit' | 'create';
const NEW_OPTION_DRAFT_ID = '__new_option__';

function OptionStudioDrawer({
  studio,
  initialOptionId,
  onClose,
  onAfterSave,
}: {
  studio: SuperAdminTourStudio;
  initialOptionId: string | null;
  onClose: () => void;
  onAfterSave: () => void;
}) {
  const [view, setView] = useState<DrawerView>(initialOptionId ? 'edit' : 'list');
  const [selectedId, setSelectedId] = useState<string | null>(initialOptionId);
  const [editorDirty, setEditorDirty] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [actionPending, startActionTransition] = useTransition();
  const [actionFeedback, setActionFeedback] = useState<{ message: string; ok: boolean } | null>(
    null
  );
  const drawerRef = useRef<HTMLDivElement>(null);

  // Keyboard close
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if ((view === 'edit' || view === 'create') && editorDirty) {
          if (!window.confirm('You have unsaved changes. Close without saving?')) return;
        }
        if (view === 'edit' || view === 'create') {
          setView('list');
          setSelectedId(null);
        } else onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, view, editorDirty]);

  // Focus first element when view changes
  useEffect(() => {
    const first = drawerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    first?.focus();
  }, [view, selectedId]);

  // Clear feedback after 4s
  useEffect(() => {
    if (!actionFeedback) return;
    const t = setTimeout(() => setActionFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [actionFeedback]);

  const selectedOption = useMemo(() => {
    if (view === 'create') {
      return createEmptyOptionCard({
        isDefault: studio.options.length === 0,
        price: studio.price > 0 ? studio.price : 0,
      });
    }

    return studio.options.find((o) => o.id === selectedId) ?? null;
  }, [selectedId, studio.options, studio.price, view]);

  function handleCloseDrawer() {
    if ((view === 'edit' || view === 'create') && editorDirty) {
      if (!window.confirm('You have unsaved changes. Close without saving?')) return;
    }
    onClose();
  }

  function handleBackToList() {
    if (editorDirty) {
      if (!window.confirm('You have unsaved changes. Go back without saving?')) return;
    }
    setEditorDirty(false);
    setView('list');
    setSelectedId(null);
  }

  function handleEditOption(optionId: string) {
    setSelectedId(optionId);
    setEditorDirty(false);
    setView('edit');
  }

  function handleCreateOption() {
    setConfirmArchiveId(null);
    setSelectedId(NEW_OPTION_DRAFT_ID);
    setEditorDirty(false);
    setView('create');
  }

  function handleSaveSuccess(result?: { entityId?: string; message: string }) {
    setEditorDirty(false);
    onAfterSave();
    if (result?.entityId) {
      setSelectedId(result.entityId);
      setView('edit');
    }
    setActionFeedback({ message: result?.message ?? 'Option saved.', ok: true });
  }

  function handleDuplicate(optionId: string) {
    startActionTransition(async () => {
      const result = await duplicateOptionAction(studio.tour.id, optionId);
      if (result.success && result.newOptionId) {
        onAfterSave();
        setSelectedId(result.newOptionId);
        setView('edit');
        setEditorDirty(false);
        setActionFeedback({ message: result.message, ok: true });
      } else {
        setActionFeedback({ message: result.message, ok: false });
      }
    });
  }

  function handleSetDefault(optionId: string) {
    startActionTransition(async () => {
      const result = await setOptionDefaultAction(studio.tour.id, optionId);
      setActionFeedback({ message: result.message, ok: result.success });
      if (result.success) onAfterSave();
    });
  }

  function handleArchiveConfirm(optionId: string) {
    startActionTransition(async () => {
      const result = await archiveOptionAction(studio.tour.id, optionId);
      setConfirmArchiveId(null);
      setActionFeedback({ message: result.message, ok: result.success });
      if (result.success) {
        onAfterSave();
        if (view === 'edit' && selectedId === optionId) {
          setView('list');
          setSelectedId(null);
        }
      }
    });
  }

  const optionWarnings = selectedOption ? deriveOptionWarnings(selectedOption, studio.options) : [];

  return (
    <>
      {/* Backdrop */}
      <div className="ts-drawer-backdrop" aria-hidden onClick={handleCloseDrawer} />

      {/* Drawer panel */}
      <aside
        ref={drawerRef}
        className="ts-option-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={
          view === 'list'
            ? 'Options'
            : view === 'create'
              ? 'Create option'
              : selectedOption
                ? `Edit option: ${selectedOption.title}`
                : 'Create option'
        }
      >
        {/* ── Drawer header ── */}
        <div className="ts-drawer-header">
          <div className="ts-drawer-header-left">
            {view !== 'list' && selectedOption ? (
              <div className="ts-drawer-edit-header-content">
                <button type="button" className="ts-drawer-back-btn" onClick={handleBackToList}>
                  ← Options
                </button>
                <div className="ts-drawer-edit-identity">
                  <div className="ts-drawer-edit-title-row">
                    <h2 className="ts-dialog-title ts-drawer-option-title">
                      {view === 'create' ? 'New option' : selectedOption.title || 'Untitled option'}
                    </h2>
                    <StatusBadge tone={selectedOption.state}>
                      {selectedOption.readinessScore}%
                    </StatusBadge>
                    {view === 'edit' && selectedOption.isDefault && (
                      <span className="ts-option-badge ts-option-badge-default">Default</span>
                    )}
                  </div>
                  <span className="ts-drawer-option-price">{selectedOption.priceLabel}</span>
                </div>
              </div>
            ) : (
              <div>
                <span className="ts-dialog-kicker">Tour Studio</span>
                <h2 className="ts-dialog-title">
                  Options <span className="ts-drawer-count">({studio.options.length})</span>
                </h2>
              </div>
            )}
          </div>

          <div className="ts-drawer-header-right">
            {view === 'edit' && selectedOption && selectedOption.id && (
              <div className="ts-drawer-edit-actions">
                <button
                  type="button"
                  className="control-secondary-link ts-header-btn"
                  onClick={() => handleDuplicate(selectedOption.id)}
                  disabled={actionPending}
                  title="Duplicate this option"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  className="ts-drawer-archive-btn"
                  onClick={() => setConfirmArchiveId(selectedOption.id)}
                  disabled={actionPending}
                  title="Archive this option"
                >
                  Archive
                </button>
              </div>
            )}
            <button
              type="button"
              className="ts-dialog-close"
              onClick={handleCloseDrawer}
              aria-label="Close options"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Action feedback banner ── */}
        {actionFeedback && (
          <div
            className={`ts-drawer-feedback ${actionFeedback.ok ? 'ts-drawer-feedback-ok' : 'ts-drawer-feedback-err'}`}
          >
            {actionFeedback.message}
          </div>
        )}

        {/* ── Archive confirmation inline ── */}
        {confirmArchiveId &&
          (() => {
            const opt = studio.options.find((o) => o.id === confirmArchiveId);
            return (
              <div className="ts-drawer-confirm-bar">
                <p>
                  Archive <strong>{opt?.title ?? 'this option'}</strong>? It will be hidden from
                  storefront.
                </p>
                <div className="ts-drawer-confirm-actions">
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() => setConfirmArchiveId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ts-drawer-confirm-danger-btn"
                    onClick={() => handleArchiveConfirm(confirmArchiveId)}
                    disabled={actionPending}
                  >
                    Archive
                  </button>
                </div>
              </div>
            );
          })()}

        {/* ── Warning compact panel (edit view) ── */}
        {view !== 'list' && optionWarnings.length > 0 && (
          <div className="ts-drawer-warning-panel">
            {optionWarnings.map((w, i) => (
              <div key={i} className="ts-drawer-warning-row" data-severity={w.severity}>
                <span className="ts-drawer-warning-dot" aria-hidden />
                {w.text}
              </div>
            ))}
          </div>
        )}

        {/* ── Drawer body ── */}
        <div className="ts-drawer-body">
          {view !== 'list' && selectedOption ? (
            <>
              {/* Option preview hint */}
              <OptionPreviewHint option={selectedOption} />

              {/* Editor form */}
              <OptionStudioEditorForm
                tourId={studio.tour.id}
                option={selectedOption}
                drawerMode
                onSaveSuccess={handleSaveSuccess}
                onDirtyChange={setEditorDirty}
              />
            </>
          ) : (
            /* Option list view */
            <div className="ts-drawer-option-list">
              {/* List header actions */}
              <div className="ts-drawer-list-header">
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={handleCreateOption}
                >
                  + New option
                </button>
              </div>

              {studio.options.length === 0 ? (
                <div className="ts-drawer-empty">
                  <strong>No options yet</strong>
                  <p>Create the first sellable option so this tour can be booked.</p>
                  <button
                    type="button"
                    className="control-primary-link"
                    onClick={handleCreateOption}
                  >
                    Create first option
                  </button>
                </div>
              ) : (
                studio.options.map((option) => (
                  <OptionDrawerRow
                    key={option.id}
                    option={option}
                    allOptions={studio.options}
                    confirmArchiveId={confirmArchiveId}
                    actionPending={actionPending}
                    onEdit={() => handleEditOption(option.id)}
                    onDuplicate={() => handleDuplicate(option.id)}
                    onSetDefault={() => handleSetDefault(option.id)}
                    onArchive={() => setConfirmArchiveId(option.id)}
                    onCancelArchive={() => setConfirmArchiveId(null)}
                    onArchiveConfirm={() => handleArchiveConfirm(option.id)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

// ─── Option drawer row ────────────────────────────────────────────────────────

function OptionDrawerRow({
  option,
  allOptions,
  confirmArchiveId,
  actionPending,
  onEdit,
  onDuplicate,
  onSetDefault,
  onArchive,
  onCancelArchive,
  onArchiveConfirm,
}: {
  option: TourStudioOptionCard;
  allOptions: TourStudioOptionCard[];
  confirmArchiveId: string | null;
  actionPending: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onCancelArchive: () => void;
  onArchiveConfirm: () => void;
}) {
  const isConfirming = confirmArchiveId === option.id;
  const rowWarnings = deriveOptionWarnings(option, allOptions);
  const criticalWarnings = rowWarnings.filter((w) => w.severity === 'blocked');

  return (
    <article className="ts-option-row" data-state={option.state}>
      {/* Title row */}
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

      {/* Summary facts */}
      <div className="ts-option-row-facts">
        <span>{option.scheduleSummary}</span>
        <span>{option.languageSummary}</span>
        {option.meetingSummary !== 'Meeting override needed' && (
          <span>{option.meetingSummary}</span>
        )}
      </div>

      {/* Critical warnings inline */}
      {criticalWarnings.length > 0 && (
        <ul className="ts-option-row-warnings">
          {criticalWarnings.slice(0, 2).map((w, i) => (
            <li key={i}>
              <SeverityBadge severity="warning">!</SeverityBadge>
              {w.text}
            </li>
          ))}
        </ul>
      )}

      {/* Row actions */}
      {isConfirming ? (
        <div className="ts-option-row-confirm">
          <span>
            Archive <strong>{option.title}</strong>?
          </span>
          <button type="button" className="control-secondary-link" onClick={onCancelArchive}>
            Cancel
          </button>
          <button
            type="button"
            className="ts-drawer-confirm-danger-btn"
            onClick={onArchiveConfirm}
            disabled={actionPending}
          >
            Confirm archive
          </button>
        </div>
      ) : (
        <div className="ts-option-row-actions">
          <button type="button" className="ts-section-edit-btn ts-option-edit-btn" onClick={onEdit}>
            Edit
          </button>
          {!option.isDefault && (
            <button
              type="button"
              className="ts-option-row-action-btn"
              onClick={onSetDefault}
              disabled={actionPending}
              title="Make this the default option"
            >
              Set default
            </button>
          )}
          <button
            type="button"
            className="ts-option-row-action-btn"
            onClick={onDuplicate}
            disabled={actionPending}
            title="Duplicate this option"
          >
            Duplicate
          </button>
          <button
            type="button"
            className="ts-option-row-action-btn ts-option-row-action-danger"
            onClick={onArchive}
            disabled={actionPending}
            title="Archive this option"
          >
            Archive
          </button>
        </div>
      )}
    </article>
  );
}

// ─── Main workspace ───────────────────────────────────────────────────────────

export function TourStudioWorkspace({
  studio,
  mediaAssets,
  releaseFeedbackStatus,
  releaseFeedbackMessage,
  onboarding = false,
  onboardingStep = 'option',
  initialSection,
  initialTab = DEFAULT_TAB,
  showPhase3Nav = true,
  initialOptionId = null,
  createOptionInDrawer = false,
  openOptionsDrawer = false,
  initialPreviewOpen = false,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  releaseFeedbackStatus: 'success' | 'error' | null;
  releaseFeedbackMessage: string | null;
  onboarding?: boolean;
  onboardingStep?: OnboardingStep;
  initialSection?: FormSection;
  initialTab?: TourStudioTabId;
  showPhase3Nav?: boolean;
  initialOptionId?: string | null;
  createOptionInDrawer?: boolean;
  openOptionsDrawer?: boolean;
  initialPreviewOpen?: boolean;
}) {
  const router = useRouter();
  const sectionByOnboardingStep: Record<OnboardingStep, FormSection> = {
    option: 'options',
    media: 'media',
    pricing: 'pricing-availability',
    studio: 'basics',
  };
  const initialFocusedSection = onboarding
    ? sectionByOnboardingStep[onboardingStep]
    : (initialSection ?? getFirstSectionForTab(initialTab));

  const [onboardingActive, setOnboardingActive] = useState(onboarding);
  const [focusedSection, setFocusedSection] = useState<FormSection>(initialFocusedSection);
  const [activeTab, setActiveTab] = useState<TourStudioTabId>(() =>
    onboarding ? resolveTabForSection(sectionByOnboardingStep[onboardingStep]) : initialTab
  );
  const [previewOpen, setPreviewOpen] = useState(initialPreviewOpen);
  const [editorDirty, setEditorDirty] = useState(false);
  const [drawerState, setDrawerState] = useState<DrawerState>(
    initialOptionId
      ? initialOptionId
      : createOptionInDrawer
        ? 'create'
        : openOptionsDrawer || (onboarding && onboardingStep === 'option')
          ? 'list'
          : 'closed'
  );
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  const toggleCard = useCallback((overviewId: string) => {
    setExpandedCardId((prev) => (prev === overviewId ? null : overviewId));
  }, []);

  const handleFocusSection = useCallback((section: FormSection) => {
    setFocusedSection(section);
    setActiveTab(resolveTabForSection(section));
  }, []);
  const handleOpenPreview = useCallback(() => setPreviewOpen(true), []);
  const handleClosePreview = useCallback(() => setPreviewOpen(false), []);
  const handleOpenOptions = useCallback(() => setDrawerState('list'), []);
  const handleOpenOption = useCallback((optionId: string) => setDrawerState(optionId), []);
  const handleCloseDrawer = useCallback(() => setDrawerState('closed'), []);
  const handleAfterOptionSave = useCallback(() => router.refresh(), [router]);
  const handleDismissOnboarding = useCallback(() => {
    setOnboardingActive(false);
    router.replace(`/tours/${studio.tour.id}`);
  }, [router, studio.tour.id]);
  const handleOnboardingStep = useCallback(
    (step: OnboardingStep) => {
      if (step === 'option') {
        handleFocusSection('options');
        setPreviewOpen(false);
        setDrawerState('list');
        return;
      }
      setDrawerState('closed');
      if (step === 'media') {
        handleFocusSection('media');
        return;
      }
      if (step === 'pricing') {
        handleFocusSection('pricing-availability');
        return;
      }
      handleFocusSection('basics');
    },
    [handleFocusSection]
  );

  const onboardingProgress = useMemo(() => {
    const activeOptions = studio.options.filter(
      (option) => option.status.toLowerCase() !== 'inactive'
    );
    const hasFirstOption = activeOptions.length > 0;
    const hasHeroMedia = Boolean(studio.heroImage && studio.heroImage.trim().length > 0);
    const hasSellablePricedOption = activeOptions.some((option) => option.price > 0);
    const hasSellableSchedule = activeOptions.some(
      (option) => option.scheduleSummary !== 'Schedule needed'
    );
    const pricingPostureComplete =
      hasFirstOption &&
      hasHeroMedia &&
      studio.price > 0 &&
      hasSellablePricedOption &&
      hasSellableSchedule;

    const currentStep: OnboardingStep = !hasFirstOption
      ? 'option'
      : !hasHeroMedia
        ? 'media'
        : !pricingPostureComplete
          ? 'pricing'
          : 'studio';

    return {
      hasFirstOption,
      hasHeroMedia,
      pricingPostureComplete,
      currentStep,
    };
  }, [studio.options, studio.heroImage, studio.price]);
  const activeOnboardingStep = onboardingActive ? onboardingProgress.currentStep : onboardingStep;

  useEffect(() => {
    if (!onboardingActive) {
      return;
    }

    queueMicrotask(() => {
      handleOnboardingStep(onboardingProgress.currentStep);
    });
  }, [onboardingActive, onboardingProgress.currentStep, handleOnboardingStep]);

  const drawerOpen = drawerState !== 'closed';
  const drawerInitialOptionId = drawerState === 'list' ? null : drawerState;
  const visibleCards = useMemo(
    () =>
      showPhase3Nav
        ? SECTION_CARDS.filter((card) => TAB_OVERVIEW_IDS[activeTab].includes(card.overviewId))
        : SECTION_CARDS,
    [activeTab, showPhase3Nav]
  );
  const tabAlerts = useMemo(() => {
    const alerts: Partial<Record<TourStudioTabId, { blockers: number; warnings: number }>> = {};

    (Object.keys(TAB_OVERVIEW_IDS) as TourStudioTabId[]).forEach((tabId) => {
      const tabCards = SECTION_CARDS.filter((card) =>
        TAB_OVERVIEW_IDS[tabId].includes(card.overviewId)
      );
      alerts[tabId] = tabCards.reduce(
        (acc, card) => {
          const state = card.getCompletionState(studio);
          const warnings = card.getWarnings(studio).length;
          if (state === 'blocked') acc.blockers += 1;
          if (warnings > 0 || state === 'watch') acc.warnings += 1;
          return acc;
        },
        { blockers: 0, warnings: 0 }
      );
    });

    return alerts;
  }, [studio]);

  return (
    <div className="ts-workspace">
      <WorkspaceHeader
        studio={studio}
        onFocusSection={handleFocusSection}
        onOpenPreview={handleOpenPreview}
        onOpenOptions={handleOpenOptions}
      />

      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus} ts-release-alert`}>
          {releaseFeedbackMessage}
        </p>
      )}

      {onboardingActive && (
        <section className="workspace-panel ts-onboarding-strip" aria-label="New tour onboarding">
          <div className="ts-onboarding-head">
            <div>
              <span className="panel-kicker">Guided handoff</span>
              <h2>New draft created. Complete the remaining setup in Tour Studio.</h2>
            </div>
            <button
              type="button"
              className="control-secondary-link"
              onClick={handleDismissOnboarding}
            >
              Exit onboarding
            </button>
          </div>
          <ol className="ts-onboarding-steps">
            {(
              [
                {
                  id: 'option' as const,
                  index: 3,
                  label: 'Create first option',
                  hint: 'Open Option Studio drawer and define a sellable default option.',
                  done: onboardingProgress.hasFirstOption,
                },
                {
                  id: 'media' as const,
                  index: 4,
                  label: 'Add first media',
                  hint: 'Set a hero image and initial gallery so storefront preview is usable.',
                  done: onboardingProgress.hasHeroMedia,
                },
                {
                  id: 'pricing' as const,
                  index: 5,
                  label: 'Confirm pricing and availability posture',
                  hint: 'Validate price bands, schedule readiness, and reservation notes.',
                  done: onboardingProgress.pricingPostureComplete,
                },
                {
                  id: 'studio' as const,
                  index: 6,
                  label: 'Enter full studio workflow',
                  hint: 'Continue with itinerary, logistics, quality checks, and publish decisions.',
                  done: onboardingProgress.currentStep === 'studio',
                },
              ] as const
            ).map((step) => (
              <li
                key={step.id}
                className="ts-onboarding-step"
                data-active={activeOnboardingStep === step.id ? 'true' : undefined}
                data-done={step.done ? 'true' : undefined}
              >
                <span className="ts-onboarding-step-num">{step.done ? '✓' : step.index}</span>
                <div className="ts-onboarding-step-body">
                  <strong>{step.label}</strong>
                  <span>{step.hint}</span>
                </div>
                <button
                  type="button"
                  className="ts-section-action-link"
                  onClick={() => handleOnboardingStep(step.id)}
                >
                  {step.done ? 'Review' : 'Open'}
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {showPhase3Nav ? (
        <>
          <TourStudioTabNav activeTab={activeTab} tabAlerts={tabAlerts} />

          <section
            className="workspace-panel ts-workspace-filterbar"
            aria-label="Active studio tab"
          >
            <div className="ts-workspace-filter-copy">
              <span className="panel-kicker">Active workspace</span>
              <strong>
                {activeTab.charAt(0).toUpperCase()}
                {activeTab.slice(1)}
              </strong>
            </div>
            <div className="ts-section-filter-list">
              {visibleCards.map((card) => (
                <button
                  key={card.overviewId}
                  type="button"
                  className="ts-section-filter-chip"
                  data-active={focusedSection === card.id ? 'true' : undefined}
                  onClick={() => handleFocusSection(card.id)}
                >
                  {card.label}
                </button>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <div className="ts-body">
        <main className="ts-overview">
          <section className="ts-overview-grid" aria-label="Tour Studio overview">
            {visibleCards.map((card) => (
              <SectionCardBlock
                key={card.overviewId}
                card={card}
                studio={studio}
                onEdit={() => handleFocusSection(card.id)}
                onOpenPreview={handleOpenPreview}
                onOpenOptions={handleOpenOptions}
                isExpanded={expandedCardId === card.overviewId}
                onToggle={() => toggleCard(card.overviewId)}
              />
            ))}
          </section>

          <TourStudioEditorForm
            studio={studio}
            mediaAssets={mediaAssets}
            requestedSection={focusedSection}
            showInternalHeader={false}
            showInternalSectionNav
            onSectionChange={setFocusedSection}
            onDirtyChange={setEditorDirty}
            onOpenPreview={handleOpenPreview}
            onOpenOptions={(optionId) =>
              optionId ? handleOpenOption(optionId) : handleOpenOptions()
            }
          />

          <section className="ts-options-inline">
            <div className="ts-options-inline-head">
              <span className="ts-section-card-kicker">Options</span>
              <h3>Sellable options ({studio.options.length})</h3>
              <button type="button" className="ts-section-action-link" onClick={handleOpenOptions}>
                Open options drawer
              </button>
            </div>

            {studio.options.length === 0 ? (
              <div className="ts-drawer-empty">
                <strong>No options yet</strong>
                <p>Create the first sellable option so this tour can be booked.</p>
                <button type="button" className="control-primary-link" onClick={handleOpenOptions}>
                  Create first option
                </button>
              </div>
            ) : (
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
                    <div className="option-summary-actions">
                      {option.isDefault && (
                        <span className="ts-option-badge ts-option-badge-default">Default</span>
                      )}
                      <button
                        type="button"
                        className="control-secondary-link option-edit-link"
                        onClick={() => handleOpenOption(option.id)}
                      >
                        Edit option
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>

        <RightRail
          studio={studio}
          onFocusSection={handleFocusSection}
          onOpenPreview={handleOpenPreview}
          onOpenOptions={handleOpenOptions}
        />
      </div>

      {previewOpen && (
        <PreviewDialog
          studio={studio}
          stale={editorDirty}
          onFocusSection={handleFocusSection}
          onOpenOptions={handleOpenOptions}
          onClose={handleClosePreview}
        />
      )}
      {drawerOpen && (
        <OptionStudioDrawer
          studio={studio}
          initialOptionId={drawerInitialOptionId}
          onClose={handleCloseDrawer}
          onAfterSave={handleAfterOptionSave}
        />
      )}
    </div>
  );
}
