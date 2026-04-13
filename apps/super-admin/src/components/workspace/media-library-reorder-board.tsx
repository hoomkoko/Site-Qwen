'use client';

import { useMemo, useState } from 'react';

interface MediaLibraryReorderAsset {
  id: string;
  url: string;
  alt?: string | null;
  category?: string | null;
  heroReady: boolean;
  verticalReady: boolean;
  needsReview: boolean;
  isDeleted: boolean;
}

interface MediaLibraryReorderBoardProps {
  assets: MediaLibraryReorderAsset[];
  action: (formData: FormData) => void | Promise<void>;
}

function moveInList<T>(items: T[], fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) {
    return items;
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function matchesFilter(asset: MediaLibraryReorderAsset, query: string) {
  if (!query) {
    return true;
  }

  const text = [
    asset.id,
    asset.alt ?? '',
    asset.category ?? '',
    asset.heroReady ? 'hero-ready' : '',
    asset.verticalReady ? 'vertical-ready' : '',
    asset.needsReview ? 'needs-review' : '',
  ]
    .join(' ')
    .toLowerCase();

  return text.includes(query);
}

export function MediaLibraryReorderBoard({ assets, action }: MediaLibraryReorderBoardProps) {
  const initialAssets = useMemo(
    () => assets.filter((asset) => !asset.isDeleted).slice(0, 40),
    [assets]
  );
  const [orderedAssets, setOrderedAssets] = useState(initialAssets);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const visibleAssets = useMemo(
    () => orderedAssets.filter((asset) => matchesFilter(asset, normalizedQuery)),
    [orderedAssets, normalizedQuery]
  );

  function reorderById(fromId: string, toId: string) {
    const fromIndex = orderedAssets.findIndex((asset) => asset.id === fromId);
    const toIndex = orderedAssets.findIndex((asset) => asset.id === toId);

    if (fromIndex === -1 || toIndex === -1) {
      return;
    }

    setOrderedAssets((current) => moveInList(current, fromIndex, toIndex));
  }

  function moveByOffset(id: string, offset: -1 | 1) {
    const fromIndex = orderedAssets.findIndex((asset) => asset.id === id);
    const toIndex = fromIndex + offset;

    if (fromIndex < 0 || toIndex < 0 || toIndex >= orderedAssets.length) {
      return;
    }

    setOrderedAssets((current) => moveInList(current, fromIndex, toIndex));
  }

  return (
    <section className="workspace-panel studio-section">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Reorder queue</span>
          <h2>Drag and rank media inventory</h2>
        </div>
      </div>

      <p className="inspector-copy">
        The first 40 active assets are now reorderable here. This mirrors picker ordering behavior
        across homepage and catalog surfaces.
      </p>

      <div className="studio-grid-two">
        <label className="field">
          <span>Filter queue</span>
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by alt text, id, or category"
          />
        </label>
        <div className="field-group">
          <span className="inspector-label">Queue posture</span>
          <small>
            Showing {visibleAssets.length} of {orderedAssets.length} reorder candidates.
          </small>
          <button
            type="button"
            className="control-secondary-link"
            onClick={() => setOrderedAssets(initialAssets)}
          >
            Reset working order
          </button>
        </div>
      </div>

      <form action={action} className="studio-section">
        {orderedAssets.map((asset) => (
          <input key={`hidden-${asset.id}`} type="hidden" name="imageId" value={asset.id} />
        ))}

        <div className="stack-list">
          {visibleAssets.length ? (
            visibleAssets.map((asset, index) => (
              <div
                key={asset.id}
                className="stack-row"
                draggable
                onDragStart={() => setDraggingId(asset.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (draggingId && draggingId !== asset.id) {
                    reorderById(draggingId, asset.id);
                  }
                  setDraggingId(null);
                }}
                onDragEnd={() => setDraggingId(null)}
                style={{
                  borderRadius: 12,
                  border: draggingId === asset.id ? '1px solid rgba(179, 104, 65, 0.35)' : 'none',
                  background: draggingId === asset.id ? 'rgba(179, 104, 65, 0.08)' : 'transparent',
                  paddingInline: 8,
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', minWidth: 0 }}>
                  <div
                    style={{
                      width: 78,
                      height: 56,
                      borderRadius: 10,
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '1px solid rgba(16, 32, 48, 0.12)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={asset.alt?.trim() || 'Media asset'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

                  <div className="stack-row-copy">
                    <strong>
                      #{index + 1} {asset.alt?.trim() || asset.id}
                    </strong>
                    <span>{asset.category?.trim() || 'Uncategorized'}</span>
                    <small>
                      {asset.heroReady ? 'Hero-ready' : 'Hero-watch'} ·{' '}
                      {asset.verticalReady ? 'Vertical-ready' : 'Vertical-watch'} ·{' '}
                      {asset.needsReview ? 'Needs review' : 'Stable'}
                    </small>
                  </div>
                </div>

                <div className="stack-row-meta">
                  <small>Drag to reorder</small>
                  <div
                    className="inspector-actions"
                    style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}
                  >
                    <button
                      type="button"
                      className="control-secondary-link"
                      onClick={() => moveByOffset(asset.id, -1)}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      className="control-secondary-link"
                      onClick={() => moveByOffset(asset.id, 1)}
                    >
                      Move down
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>No assets match this filter</strong>
                <span>Try a broader query to continue reordering.</span>
              </div>
            </div>
          )}
        </div>

        <div className="inspector-actions">
          <button type="submit" className="control-primary-link">
            Save drag order
          </button>
        </div>
      </form>
    </section>
  );
}
