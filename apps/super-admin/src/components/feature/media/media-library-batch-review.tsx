'use client';

import { useRef, useState, useTransition } from 'react';

import {
  archiveMediaAssetAction,
  batchApproveMediaAction,
  batchArchiveMediaAction,
  batchFlagMediaAction,
  quickApproveMediaAction,
  quickFlagMediaAction,
  updateMediaReviewAction,
} from '@/app/(protected)/media/actions';
import { MediaImage } from '@/components/ui';

interface ReviewAsset {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  mimeType?: string | null;
  alt?: string | null;
  category?: string | null;
  author?: string | null;
  reviewStatus?: string | null;
  reviewNotes?: string | null;
  reviewHeroApproved: boolean;
  reviewVerticalApproved: boolean;
  needsReview: boolean;
  isDeleted: boolean;
  qualityScore?: number | null;
  heroReady: boolean;
  verticalReady: boolean;
  automation?: Record<string, unknown> | null;
  /** e.g. "1200x800 | 340 KB | landscape | hero" */
  metaSummary: string;
  automationSummary: string;
  statusLabel: string;
  statusTone: string;
}

function isVideoAsset(asset: ReviewAsset) {
  return (
    asset.mediaType === 'VIDEO' ||
    asset.mimeType?.toLowerCase().startsWith('video/') ||
    /\.(mp4|mov|webm|ogg|ogv|m4v)(\?.*)?$/i.test(asset.url)
  );
}

interface MediaLibraryBatchReviewProps {
  assets: ReviewAsset[];
}

function statusColor(tone: string) {
  if (tone === 'ready') return 'var(--success)';
  if (tone === 'watch') return 'var(--warning)';
  if (tone === 'blocked') return 'var(--danger)';
  return 'var(--text-muted)';
}

export function MediaLibraryBatchReview({ assets }: MediaLibraryBatchReviewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const batchApproveRef = useRef<HTMLFormElement>(null);
  const batchFlagRef = useRef<HTMLFormElement>(null);
  const batchArchiveRef = useRef<HTMLFormElement>(null);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(assets.map((a) => a.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  const hasSelection = selectedIds.size > 0;

  return (
    <div className="mlbr-root">
      {/* ── Batch toolbar ─────────────────────────────────────── */}
      <div className="mlbr-toolbar">
        <div className="mlbr-toolbar-left">
          <button type="button" className="control-secondary-link" onClick={selectAll}>
            Select all ({assets.length})
          </button>
          {hasSelection && (
            <button type="button" className="control-secondary-link" onClick={clearSelection}>
              Clear ({selectedIds.size})
            </button>
          )}
          {hasSelection && (
            <span className="mlbr-selection-label">{selectedIds.size} selected</span>
          )}
        </div>

        {hasSelection && (
          <div className="mlbr-toolbar-right">
            {/* Hidden forms carry selected IDs for batch actions */}
            <form
              ref={batchApproveRef}
              action={batchApproveMediaAction}
              style={{ display: 'none' }}
            >
              {[...selectedIds].map((id) => (
                <input key={id} type="hidden" name="imageId" value={id} />
              ))}
            </form>
            <form ref={batchFlagRef} action={batchFlagMediaAction} style={{ display: 'none' }}>
              {[...selectedIds].map((id) => (
                <input key={id} type="hidden" name="imageId" value={id} />
              ))}
            </form>
            <form
              ref={batchArchiveRef}
              action={batchArchiveMediaAction}
              style={{ display: 'none' }}
            >
              {[...selectedIds].map((id) => (
                <input key={id} type="hidden" name="imageId" value={id} />
              ))}
            </form>

            <button
              type="button"
              className="mlbr-batch-btn mlbr-batch-approve"
              disabled={isPending}
              onClick={() =>
                startTransition(() => {
                  batchApproveRef.current?.requestSubmit();
                })
              }
            >
              Approve {selectedIds.size}
            </button>
            <button
              type="button"
              className="mlbr-batch-btn mlbr-batch-flag"
              disabled={isPending}
              onClick={() =>
                startTransition(() => {
                  batchFlagRef.current?.requestSubmit();
                })
              }
            >
              Flag {selectedIds.size}
            </button>
            <button
              type="button"
              className="mlbr-batch-btn mlbr-batch-archive"
              disabled={isPending}
              onClick={() => {
                if (
                  window.confirm(
                    `Archive ${selectedIds.size} asset(s)? This cannot be undone easily.`
                  )
                ) {
                  startTransition(() => {
                    batchArchiveRef.current?.requestSubmit();
                  });
                }
              }}
            >
              Archive {selectedIds.size}
            </button>
          </div>
        )}
      </div>

      {/* ── Triage grid ───────────────────────────────────────── */}
      {assets.length === 0 ? (
        <div className="mlbr-empty">
          <strong>Review queue is clear</strong>
          <span>No assets need human attention right now.</span>
        </div>
      ) : (
        <div className="mlbr-grid" data-pending={isPending ? 'true' : 'false'}>
          {assets.map((asset) => {
            const isSelected = selectedIds.has(asset.id);
            const isExpanded = expandedId === asset.id;

            return (
              <div
                key={asset.id}
                className="mlbr-card"
                data-selected={isSelected ? 'true' : 'false'}
              >
                {/* Checkbox overlay */}
                <button
                  type="button"
                  className="mlbr-select-toggle"
                  aria-label={
                    isSelected
                      ? `Deselect ${asset.alt ?? asset.id}`
                      : `Select ${asset.alt ?? asset.id}`
                  }
                  aria-pressed={isSelected}
                  onClick={() => toggleSelect(asset.id)}
                >
                  <span className="mlbr-checkbox" aria-hidden="true">
                    {isSelected ? '✓' : ''}
                  </span>
                </button>

                {/* Thumbnail */}
                <div className="mlbr-thumb">
                  {isVideoAsset(asset) ? (
                    <video src={asset.url} muted playsInline preload="metadata" />
                  ) : (
                    <MediaImage
                      src={asset.url}
                      alt={asset.alt?.trim() || 'Media asset'}
                      sizes="(max-width: 1024px) 50vw, 280px"
                    />
                  )}
                  <div className="mlbr-quick-actions">
                    <form action={quickApproveMediaAction}>
                      <input type="hidden" name="imageId" value={asset.id} />
                      <input
                        type="hidden"
                        name="currentAutomation"
                        value={JSON.stringify(asset.automation ?? {})}
                      />
                      <button
                        type="submit"
                        className="mlbr-qa-btn mlbr-qa-approve"
                        title="Quick approve"
                      >
                        ✓
                      </button>
                    </form>
                    <form action={quickFlagMediaAction}>
                      <input type="hidden" name="imageId" value={asset.id} />
                      <input
                        type="hidden"
                        name="currentAutomation"
                        value={JSON.stringify(asset.automation ?? {})}
                      />
                      <button
                        type="submit"
                        className="mlbr-qa-btn mlbr-qa-flag"
                        title="Flag for edit"
                      >
                        ⚑
                      </button>
                    </form>
                    {!asset.isDeleted && (
                      <form action={archiveMediaAssetAction}>
                        <input type="hidden" name="imageId" value={asset.id} />
                        <button
                          type="submit"
                          className="mlbr-qa-btn mlbr-qa-archive"
                          title="Archive"
                        >
                          ✕
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <div className="mlbr-meta">
                  <strong className="mlbr-alt">{asset.alt?.trim() || 'Alt text missing'}</strong>
                  <span
                    className="mlbr-status-dot"
                    style={{ color: statusColor(asset.statusTone) }}
                    title={asset.statusLabel}
                  >
                    ● {asset.statusLabel}
                  </span>
                  <small className="mlbr-summary">{asset.metaSummary}</small>
                </div>

                {/* Expand toggle for full review form */}
                <button
                  type="button"
                  className="mlbr-expand-btn"
                  onClick={() => setExpandedId(isExpanded ? null : asset.id)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? 'Close form ▲' : 'Review form ▼'}
                </button>

                {isExpanded && (
                  <form action={updateMediaReviewAction} className="mlbr-review-form">
                    <input type="hidden" name="imageId" value={asset.id} />
                    <input
                      type="hidden"
                      name="currentAutomation"
                      value={JSON.stringify(asset.automation ?? {})}
                    />
                    <label className="field">
                      <span>Alt text</span>
                      <input type="text" name="alt" defaultValue={asset.alt ?? ''} />
                    </label>
                    <label className="field">
                      <span>Category</span>
                      <input type="text" name="category" defaultValue={asset.category ?? ''} />
                    </label>
                    <label className="field">
                      <span>Author</span>
                      <input type="text" name="author" defaultValue={asset.author ?? ''} />
                    </label>
                    <label className="field">
                      <span>Status</span>
                      <select name="reviewStatus" defaultValue={asset.reviewStatus ?? 'pending'}>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="needs-edit">Needs edit</option>
                        <option value="duplicate-watch">Duplicate watch</option>
                        <option value="archive-candidate">Archive candidate</option>
                      </select>
                    </label>
                    <div className="studio-checkbox-grid">
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          name="reviewHeroApproved"
                          defaultChecked={asset.reviewHeroApproved}
                        />
                        <span>Hero approved</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          name="reviewVerticalApproved"
                          defaultChecked={asset.reviewVerticalApproved}
                        />
                        <span>Vertical approved</span>
                      </label>
                    </div>
                    <label className="field">
                      <span>Notes</span>
                      <input
                        type="text"
                        name="reviewNotes"
                        defaultValue={asset.reviewNotes ?? ''}
                      />
                    </label>
                    <div className="inspector-actions">
                      <button type="submit" className="control-primary-link">
                        Save review
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
