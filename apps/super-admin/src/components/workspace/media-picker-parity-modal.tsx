'use client';

import { useMemo, useState } from 'react';

interface MediaPickerParityAsset {
  id: string;
  url: string;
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
  if (asset.isDeleted) {
    return false;
  }

  if (filter === 'hero-ready' && !asset.heroReady) {
    return false;
  }

  if (filter === 'vertical-ready' && !asset.verticalReady) {
    return false;
  }

  if (filter === 'needs-review' && !asset.needsReview) {
    return false;
  }

  if (!query) {
    return true;
  }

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
      if (mode === 'single') {
        return current[0] === assetId ? [] : [assetId];
      }

      if (current.includes(assetId)) {
        return current.filter((id) => id !== assetId);
      }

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
    <section className="workspace-panel studio-section">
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

      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(16, 32, 48, 0.52)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="workspace-panel"
            style={{
              width: 'min(1120px, 100%)',
              maxHeight: '92vh',
              overflow: 'auto',
              background: 'rgba(255, 251, 245, 0.98)',
            }}
          >
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Media picker</span>
                <h2>Select assets and build payload</h2>
              </div>
              <button
                type="button"
                className="control-secondary-link"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="studio-form-grid">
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

            <div className="inspector-actions">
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
              {copyState === 'success' ? <small>Copied to clipboard.</small> : null}
              {copyState === 'error' ? (
                <small>Unable to copy payload from this browser.</small>
              ) : null}
            </div>

            <div className="selection-grid selection-grid-compact" style={{ marginTop: '0.8rem' }}>
              {visibleAssets.map((asset) => {
                const selected = selectedIds.includes(asset.id);

                return (
                  <button
                    key={asset.id}
                    type="button"
                    className="selection-card"
                    onClick={() => toggleSelection(asset.id)}
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: selected ? 'rgba(179, 104, 65, 0.45)' : undefined,
                      background: selected ? 'rgba(179, 104, 65, 0.1)' : undefined,
                    }}
                  >
                    <div style={{ width: '100%' }}>
                      <div
                        style={{
                          width: '100%',
                          height: 108,
                          borderRadius: 10,
                          overflow: 'hidden',
                          border: '1px solid rgba(16, 32, 48, 0.12)',
                          marginBottom: 8,
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset.url}
                          alt={asset.alt?.trim() || 'Media asset'}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <strong>{asset.alt?.trim() || asset.id}</strong>
                      <span>{asset.category?.trim() || 'Uncategorized'}</span>
                      <small>
                        {asset.heroReady ? 'Hero-ready' : 'Hero-watch'} ·{' '}
                        {asset.verticalReady ? 'Vertical-ready' : 'Vertical-watch'} ·{' '}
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
