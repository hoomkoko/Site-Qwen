'use client';

import { useMemo, useState } from 'react';

import { EmptyState, MediaImage } from '@/components/ui';

interface MediaLibraryReorderAsset {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  mimeType?: string | null;
  alt?: string | null;
  category?: string | null;
  heroReady: boolean;
  verticalReady: boolean;
  needsReview: boolean;
  isDeleted: boolean;
}

function isVideoAsset(asset: MediaLibraryReorderAsset) {
  return (
    asset.mediaType === 'VIDEO' ||
    asset.mimeType?.toLowerCase().startsWith('video/') ||
    /\.(mp4|mov|webm|ogg|ogv|m4v)(\?.*)?$/i.test(asset.url)
  );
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
  const initialAssets = useMemo(() => assets.filter((asset) => !asset.isDeleted), [assets]);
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
    <section className="cp-panel studio-section">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Reorder queue</span>
          <h2>Drag and rank media inventory</h2>
        </div>
      </div>

      <p className="inspector-copy">
        All active assets are reorderable here. This mirrors picker ordering behavior across
        homepage and catalog surfaces.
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

        <div className="stack-list media-reorder-list media-reorder-scroll">
          {visibleAssets.length ? (
            visibleAssets.map((asset) => (
              <div
                key={asset.id}
                className="stack-row media-reorder-row"
                data-dragging={draggingId === asset.id ? 'true' : 'false'}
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
              >
                <div className="media-reorder-main">
                  <div className="media-reorder-thumb">
                    {isVideoAsset(asset) ? (
                      <video src={asset.url} muted playsInline preload="metadata" />
                    ) : (
                      <MediaImage
                        src={asset.url}
                        alt={asset.alt?.trim() || 'Media asset'}
                        sizes="80px"
                      />
                    )}
                  </div>

                  <div className="stack-row-copy">
                    <strong>
                      {/* Fix 18: use full-list position so filtered view shows correct rank */}#
                      {orderedAssets.findIndex((a) => a.id === asset.id) + 1}{' '}
                      {asset.alt?.trim() || asset.id}
                    </strong>
                    <span>{asset.category?.trim() || 'Uncategorized'}</span>
                    <div className="media-reorder-flags">
                      <span data-tone={asset.heroReady ? 'ready' : 'watch'}>
                        {asset.heroReady ? 'Hero ready' : 'Hero watch'}
                      </span>
                      <span data-tone={asset.verticalReady ? 'ready' : 'watch'}>
                        {asset.verticalReady ? 'Vertical ready' : 'Vertical watch'}
                      </span>
                      <span data-tone={asset.needsReview ? 'watch' : 'neutral'}>
                        {asset.needsReview ? 'Needs review' : 'Stable'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="stack-row-meta media-reorder-meta">
                  <small>
                    {draggingId === asset.id ? 'Drop onto a new slot' : 'Drag to reorder'}
                  </small>
                  <div className="media-reorder-actions">
                    <button
                      type="button"
                      className="control-secondary-link"
                      onClick={() => moveByOffset(asset.id, -1)}
                      aria-label={`Move ${asset.alt?.trim() || asset.id} up`}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      className="control-secondary-link"
                      onClick={() => moveByOffset(asset.id, 1)}
                      aria-label={`Move ${asset.alt?.trim() || asset.id} down`}
                    >
                      Move down
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title="No assets match these filters"
              description="Try a broader query, or clear search to continue reordering."
              action={
                <button type="button" className="control-ghost-button" onClick={() => setQuery('')}>
                  Clear search
                </button>
              }
            />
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
