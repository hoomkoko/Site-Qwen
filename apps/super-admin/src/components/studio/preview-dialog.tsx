'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm, type TourStudioSection } from './tour-studio-editor-form';
import type { FormSection } from './tour-studio-section-cards';

// ─── Section dialog ───────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function SectionDialog({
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
    availability: 'Availability',
    'about-activity': 'About This Activity',
    'important-info': 'Important Info',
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

export type PreviewSurface = 'pdp' | 'cart' | 'checkout';

export function PreviewDialog({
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
  const autoLoadedRef = useRef(false);

  const open = useCallback(
    (el: HTMLDialogElement | null) => {
      if (el && !el.open) {
        el.showModal();
        if (!autoLoadedRef.current) {
          autoLoadedRef.current = true;
          requestAnimationFrame(() => {
            const src = `/tours/${studio.tour.id}/preview?tab=pdp`;
            if (iframeRef.current) {
              iframeRef.current.src = src;
            }
            setLoadedSurface('pdp');
            setLastRefreshed(new Date());
          });
        }
      }
    },
    [studio.tour.id]
  );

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
