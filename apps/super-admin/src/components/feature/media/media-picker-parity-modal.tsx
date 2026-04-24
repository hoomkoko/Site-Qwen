'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MediaAssetPreview } from '@/components/ui';

interface MediaPickerParityAsset {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  mimeType?: string | null;
  width?: number | null;
  height?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  automation?: Record<string, unknown> | null;
  alt?: string | null;
  category?: string | null;
  heroReady: boolean;
  verticalReady: boolean;
  needsReview: boolean;
  isDeleted: boolean;
}

type PickerMode = 'single' | 'multi';
type PickerFilter = 'all' | 'hero-ready' | 'vertical-ready' | 'needs-review';
type PickerTarget = 'tour-hero' | 'tour-gallery' | 'homepage-hero';

const targetHints: Record<PickerTarget, string> = {
  'tour-hero': 'Paste one URL into Tour Studio → Hero image.',
  'tour-gallery': 'Paste multiple URLs into Tour Studio → Gallery (one URL per line).',
  'homepage-hero': 'Paste into Homepage → Custom image URLs (one URL per line).',
};

function filterAsset(asset: MediaPickerParityAsset, filter: PickerFilter, query: string) {
  if (asset.isDeleted) return false;
  if (filter === 'hero-ready' && !asset.heroReady) return false;
  if (filter === 'vertical-ready' && !asset.verticalReady) return false;
  if (filter === 'needs-review' && !asset.needsReview) return false;
  if (!query) return true;

  const haystack = [asset.id, asset.alt ?? '', asset.category ?? ''].join(' ').toLowerCase();
  return haystack.includes(query);
}

export function MediaPickerParityModal({ assets }: { assets: MediaPickerParityAsset[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [mode, setMode] = useState<PickerMode>('multi');
  const [target, setTarget] = useState<PickerTarget>('tour-gallery');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copyState, setCopyState] = useState<'idle' | 'success' | 'error'>('idle');

  // Fix 13: ref used to scope focusable element queries to the dialog
  const dialogRef = useRef<HTMLDivElement>(null);

  // Fix 13: focus trap + focus-on-open; Fix 14: Escape key handling consolidated here
  useEffect(() => {
    if (!isOpen) return;

    const getFocusable = (): HTMLElement[] => {
      if (!dialogRef.current) return [];
      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    // Move focus into the dialog on open
    getFocusable()[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleAssets = useMemo(
    () => assets.filter((asset) => filterAsset(asset, filter, normalizedQuery)).slice(0, 120),
    [assets, filter, normalizedQuery]
  );
  const selectedAssets = useMemo(
    () =>
      selectedIds
        .map((id) => assets.find((asset) => asset.id === id))
        .filter((asset): asset is MediaPickerParityAsset => Boolean(asset)),
    [assets, selectedIds]
  );

  const payload =
    mode === 'single'
      ? (selectedAssets[0]?.url ?? '')
      : selectedAssets.map((asset) => asset.url).join('\n');

  function toggleSelection(assetId: string) {
    setSelectedIds((current) => {
      if (mode === 'single') return current[0] === assetId ? [] : [assetId];
      if (current.includes(assetId)) return current.filter((id) => id !== assetId);
      return [...current, assetId];
    });
  }

  async function copyPayload() {
    if (!payload.trim().length || typeof navigator === 'undefined' || !navigator.clipboard) {
      setCopyState('error');
      return;
    }

    try {
      await navigator.clipboard.writeText(payload);
      setCopyState('success');
    } catch {
      setCopyState('error');
    }
  }

  return (
    <section className="cp-panel studio-section">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Picker parity</span>
          <h2>Modal workflow for editor surfaces</h2>
        </div>
      </div>

      <p className="inspector-copy">
        Use the modal picker to stage URLs the same way editor surfaces expect them before pasting
        into Tour Studio or Homepage controls.
      </p>

      <div className="inspector-actions">
        <button type="button" className="control-primary-link" onClick={() => setIsOpen(true)}>
          Open media picker modal
        </button>
      </div>

      {/* Fix 14: removed incorrect role="presentation" from backdrop */}
      {isOpen ? (
        <div
          className="media-picker-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="media-picker-title"
            className="cp-panel media-picker-dialog"
          >
            <div className="panel-head media-picker-header">
              <div>
                <span className="panel-kicker">Media picker</span>
                <h2 id="media-picker-title">Select assets and build payload</h2>
              </div>
              <button
                type="button"
                className="control-secondary-link"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="studio-form-grid media-picker-controls">
              <label className="field">
                <span>Target surface</span>
                <select
                  value={target}
                  onChange={(event) => setTarget(event.target.value as PickerTarget)}
                >
                  <option value="tour-hero">Tour hero image</option>
                  <option value="tour-gallery">Tour gallery</option>
                  <option value="homepage-hero">Homepage custom images</option>
                </select>
              </label>
              <label className="field">
                <span>Selection mode</span>
                <select
                  value={mode}
                  onChange={(event) => {
                    const next = event.target.value as PickerMode;
                    setMode(next);
                    if (next === 'single' && selectedIds.length > 1) {
                      setSelectedIds(selectedIds.slice(0, 1));
                    }
                  }}
                >
                  <option value="single">Single URL</option>
                  <option value="multi">Multiple URLs</option>
                </select>
              </label>
              <label className="field">
                <span>Filter</span>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as PickerFilter)}
                >
                  <option value="all">All active assets</option>
                  <option value="hero-ready">Hero-ready only</option>
                  <option value="vertical-ready">Vertical-ready only</option>
                  <option value="needs-review">Needs review</option>
                </select>
              </label>
              <label className="field">
                <span>Search</span>
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search alt, id, or category"
                />
              </label>
              <label className="field field-span-full">
                <span>Generated payload</span>
                <textarea
                  readOnly
                  rows={4}
                  value={payload}
                  placeholder="Select at least one media asset"
                />
              </label>
            </div>

            <p className="field-hint">{targetHints[target]}</p>

            <div className="inspector-actions media-picker-toolbar">
              <button type="button" className="control-secondary-link" onClick={copyPayload}>
                Copy payload
              </button>
              <button
                type="button"
                className="control-secondary-link"
                onClick={() => setSelectedIds([])}
              >
                Clear selection
              </button>
              {/* Fix 15: aria-live so screen readers announce copy feedback */}
              <div aria-live="polite" aria-atomic="true">
                {copyState === 'success' ? <small>Copied to clipboard.</small> : null}
                {copyState === 'error' ? (
                  <small>Unable to copy payload from this browser.</small>
                ) : null}
              </div>
            </div>

            <div className="selection-grid selection-grid-compact media-picker-grid">
              {visibleAssets.map((asset) => {
                const selected = selectedIds.includes(asset.id);

                return (
                  <button
                    key={asset.id}
                    type="button"
                    className="selection-card media-picker-card"
                    data-selected={selected ? 'true' : 'false'}
                    onClick={() => toggleSelection(asset.id)}
                  >
                    <div>
                      <div className="media-picker-thumb">
                        <MediaAssetPreview
                          asset={asset}
                          alt={asset.alt?.trim() || 'Media asset'}
                          sizes="(max-width: 1024px) 50vw, 160px"
                          surface="parity-card"
                        />
                      </div>
                      <strong>{asset.alt?.trim() || asset.id}</strong>
                      <span>{asset.category?.trim() || 'Uncategorized'}</span>
                      <small>
                        {asset.heroReady ? 'Hero ready' : 'Hero watch'} |{' '}
                        {asset.verticalReady ? 'Vertical ready' : 'Vertical watch'} |{' '}
                        {asset.needsReview ? 'Needs review' : 'Stable'}
                      </small>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
