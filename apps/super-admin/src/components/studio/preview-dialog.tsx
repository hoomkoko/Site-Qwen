'use client';

import Link from 'next/link';
import { useCallback, useMemo, useRef, useState } from 'react';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { analyzePreviewQa, type PreviewSurface } from './preview-qa-engine';
import { TourStudioEditorForm } from './tour-studio-editor-form';
import { TOUR_STUDIO_SECTION_LABELS } from './tour-studio-sections';
import type { FormSection } from './tour-studio-section-cards';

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

  return (
    <dialog
      ref={(el) => {
        (dialogRef as React.MutableRefObject<HTMLDialogElement | null>).current = el;
        open(el);
      }}
      className="ts-section-dialog"
      onClick={handleBackdropClick}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      aria-label={`Edit ${TOUR_STUDIO_SECTION_LABELS[section]}`}
    >
      <div className="ts-dialog-inner" onClick={(e) => e.stopPropagation()}>
        <div className="ts-dialog-header">
          <div>
            <span className="ts-dialog-kicker">Tour Studio</span>
            <h2 className="ts-dialog-title">{TOUR_STUDIO_SECTION_LABELS[section]}</h2>
          </div>
          <button type="button" className="ts-dialog-close" onClick={onClose} aria-label="Close">
            x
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

function getIframeTab(surface: PreviewSurface): 'pdp' | 'cart' | 'checkout' | null {
  if (surface === 'pdp') return 'pdp';
  if (surface === 'cart') return 'cart';
  if (surface === 'checkout') return 'checkout';
  return null;
}

function ListingCardPreview({ studio }: { studio: SuperAdminTourStudio }) {
  const defaultOption =
    studio.options.find((option) => option.isDefault) ?? studio.options[0] ?? null;

  return (
    <div className="ts-preview-fallback ts-preview-listing">
      <span className="ts-dialog-kicker">Listing card preview</span>
      <article className="ts-preview-card">
        <strong>{studio.tour.title || 'Untitled tour'}</strong>
        <p>{studio.subtitle || 'Add a subtitle for stronger card conversion copy.'}</p>
        <div className="ts-preview-card-meta">
          <span>{studio.durationText || 'Duration pending'}</span>
          <span>{defaultOption?.priceLabel || 'Price pending'}</span>
          <span>{studio.meetingMode}</span>
        </div>
        {defaultOption?.summaryBullets?.length ? (
          <ul className="ts-preview-bullets">
            {defaultOption.summaryBullets.slice(0, 3).map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        ) : (
          <p className="ts-preview-muted">Add option summary bullets for stronger card snippets.</p>
        )}
      </article>
    </div>
  );
}

function OptionComparePreview({ studio }: { studio: SuperAdminTourStudio }) {
  const options = studio.options.slice(0, 3);

  if (!options.length) {
    return (
      <div className="ts-preview-fallback">
        <strong>No options to compare</strong>
        <p>Create at least two options to use compare preview.</p>
      </div>
    );
  }

  return (
    <div className="ts-preview-fallback ts-preview-compare">
      <span className="ts-dialog-kicker">Option compare preview</span>
      <div className="ts-preview-compare-grid">
        {options.map((option) => (
          <article key={option.id} className="ts-preview-compare-card">
            <div className="ts-preview-compare-head">
              <strong>{option.title}</strong>
              <span>{option.priceLabel}</span>
            </div>
            <div className="ts-preview-compare-meta">
              <span>{option.scheduleSummary}</span>
              <span>{option.languageSummary}</span>
              {option.isDefault ? <span>Default option</span> : null}
            </div>
            {option.summaryBullets.length ? (
              <ul className="ts-preview-bullets">
                {option.summaryBullets.slice(0, 3).map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : (
              <p className="ts-preview-muted">No summary bullets yet.</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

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

  const qa = useMemo(() => analyzePreviewQa(studio), [studio]);
  const visibleIssues = useMemo(
    () => qa.issues.filter((issue) => issue.surfaces.includes(surface)),
    [qa.issues, surface]
  );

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
    ) {
      onClose();
    }
  }

  function handleRefresh() {
    setRefreshing(true);
    const nextSurface = surface;
    const iframeTab = getIframeTab(nextSurface);

    if (iframeTab && iframeRef.current) {
      const src = `/tours/${studio.tour.id}/preview?tab=${iframeTab}`;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) iframeRef.current.src = src;
        setLoadedSurface(nextSurface);
        setLastRefreshed(new Date());
        setRefreshing(false);
      }, 80);
      return;
    }

    setLoadedSurface(nextSurface);
    setLastRefreshed(new Date());
    setRefreshing(false);
  }

  const previewUrl = `/tours/${studio.tour.id}/preview?tab=${getIframeTab(surface) ?? 'pdp'}`;
  const loadedPreviewUrl =
    loadedSurface && getIframeTab(loadedSurface)
      ? `/tours/${studio.tour.id}/preview?tab=${getIframeTab(loadedSurface)}`
      : null;
  const selectedSurfaceIsStale = loadedSurface !== null && loadedSurface !== surface;
  const previewIsStale = stale || selectedSurfaceIsStale;
  const refreshLabel = lastRefreshed
    ? `Refreshed ${lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Not refreshed - manual only';

  const surfaces: { id: PreviewSurface; label: string }[] = [
    { id: 'listing', label: 'Listing card' },
    { id: 'pdp', label: 'PDP' },
    { id: 'cart', label: 'Cart summary' },
    { id: 'checkout', label: 'Checkout' },
    { id: 'compare', label: 'Option compare' },
  ];

  function renderCanvas() {
    if (surface === 'listing') return <ListingCardPreview studio={studio} />;
    if (surface === 'compare') return <OptionComparePreview studio={studio} />;

    if (lastRefreshed && loadedPreviewUrl) {
      return (
        <iframe
          ref={iframeRef}
          src={loadedPreviewUrl}
          className="ts-preview-iframe"
          title={`Preview - ${studio.tour.title} - ${loadedSurface ?? surface}`}
        />
      );
    }

    return (
      <div className="ts-preview-empty">
        <span className="ts-preview-empty-icon" aria-hidden>
          []
        </span>
        <strong>Preview not loaded</strong>
        <p>
          Click <strong>Refresh</strong> to load the current draft. Preview uses manual refresh
          only.
        </p>
        <button type="button" className="control-primary-link" onClick={handleRefresh}>
          Refresh and load
        </button>
      </div>
    );
  }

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
              <h2 className="ts-dialog-title">Preview & QA</h2>
            </div>
            <div className="ts-preview-tabs" role="tablist" aria-label="Preview surface">
              {surfaces.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={surface === item.id}
                  className="ts-preview-tab"
                  data-active={surface === item.id ? 'true' : undefined}
                  onClick={() => setSurface(item.id)}
                >
                  {item.label}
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
              {refreshing ? 'Loading...' : 'Refresh'}
            </button>
            <Link
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="control-secondary-link ts-header-btn"
            >
              Open in new tab
            </Link>
            <button
              type="button"
              className="ts-dialog-close"
              onClick={onClose}
              aria-label="Close preview"
            >
              x
            </button>
          </div>
        </div>
        <div className="ts-preview-body">
          <div className="ts-preview-layout">
            <div className="ts-preview-canvas-shell">{renderCanvas()}</div>

            <aside className="ts-preview-rail">
              <div className="ts-preview-rail-head">
                <span className="ts-dialog-kicker">QA checks</span>
                <strong>
                  {visibleIssues.length ? `${visibleIssues.length} issue(s)` : 'All clear'}
                </strong>
              </div>

              <div className="ts-preview-score-card">
                <span className="ts-dialog-kicker">Content score</span>
                <strong>{qa.contentScore.ratio}%</strong>
                <span
                  className={`ts-preview-score-band ts-preview-score-band-${qa.contentScore.band}`}
                >
                  {qa.contentScore.band}
                </span>
                <p>
                  {qa.contentScore.score}/{qa.contentScore.max} points
                </p>
              </div>

              <div className="ts-preview-engine-card">
                <span className="ts-dialog-kicker">Blocker engine</span>
                <strong>{qa.blockers.length} blocker(s)</strong>
                {qa.blockers.length > 0 ? (
                  <ul className="ts-preview-engine-list">
                    {qa.blockers.slice(0, 4).map((item) => (
                      <li key={item.id}>{item.text}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No blockers detected.</p>
                )}
              </div>

              <div className="ts-preview-engine-card">
                <span className="ts-dialog-kicker">Contradictions</span>
                <strong>{qa.contradictions.length} detected</strong>
                {qa.contradictions.length > 0 ? (
                  <ul className="ts-preview-engine-list">
                    {qa.contradictions.map((item) => (
                      <li key={item.id}>
                        <div className="ts-preview-warning-copy">
                          <SeverityBadge
                            severity={item.severity === 'blocker' ? 'blocker' : 'warning'}
                          >
                            {item.severity === 'blocker' ? 'Issue' : 'Warn'}
                          </SeverityBadge>
                          <span>{item.text}</span>
                        </div>
                        <button
                          type="button"
                          className="ts-section-action-link"
                          onClick={() => {
                            if (item.action.type === 'open-options') onOpenOptions();
                            else if (item.action.type === 'open-route') {
                              window.location.assign(item.action.href);
                            } else onFocusSection(item.action.section);
                            onClose();
                          }}
                        >
                          {item.action.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No contradictions found.</p>
                )}
              </div>

              {visibleIssues.length > 0 ? (
                <ul className="ts-preview-warning-list">
                  {visibleIssues.map((issue) => (
                    <li key={issue.id} className="ts-preview-warning-item">
                      <div className="ts-preview-warning-copy">
                        <SeverityBadge
                          severity={issue.severity === 'blocker' ? 'blocker' : issue.severity}
                        >
                          {issue.severity === 'blocker'
                            ? 'Issue'
                            : issue.severity === 'warning'
                              ? 'Warn'
                              : 'Info'}
                        </SeverityBadge>
                        <span>{issue.text}</span>
                      </div>
                      <button
                        type="button"
                        className="ts-section-action-link"
                        onClick={() => {
                          if (issue.action.type === 'open-options') {
                            onOpenOptions();
                          } else if (issue.action.type === 'open-route') {
                            window.location.assign(issue.action.href);
                          } else {
                            onFocusSection(issue.action.section);
                          }
                          onClose();
                        }}
                      >
                        {issue.action.label}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ts-preview-rail-empty">
                  No QA issues found for this preview surface.
                </p>
              )}
            </aside>
          </div>
        </div>
      </div>
    </dialog>
  );
}
