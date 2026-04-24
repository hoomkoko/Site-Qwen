'use client';

import { useState } from 'react';

import {
  archiveMediaAssetAction,
  reorderMediaAssetsAction,
  restoreMediaAssetAction,
  updateMediaReviewAction,
} from '@/app/(protected)/media/actions';
import { formatFileSize } from '@/lib/format-helpers';
import { MediaImage } from '@/components/ui';

import { FormSubmitButton } from '@/components/forms/form-submit-button';
import { MediaLibraryReorderBoard } from '@/components/feature/media/media-library-reorder-board';
import { MediaUploadQueue } from '@/components/feature/media/media-upload-queue';
import { StatusBadge } from '@/components/shell/status-badge';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MediaWorkspaceAsset {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  alt?: string | null;
  mimeType?: string | null;
  category?: string | null;
  author?: string | null;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  heroReady: boolean;
  verticalReady: boolean;
  reviewHeroApproved: boolean;
  reviewVerticalApproved: boolean;
  needsReview: boolean;
  isDeleted: boolean;
  reviewStatus?: string | null;
  reviewNotes?: string | null;
  duplicateWatch: boolean;
  duplicateConfidence?: string | null;
  duplicateCandidateIds: string[];
  duplicateOfId?: string | null;
  qualityScore?: number | null;
  automationWarnings: string[];
  automation?: Record<string, unknown> | null;
  usageCount: number;
  usageReferences: string[];
  uploadSource?: string | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
}

type MediaLibraryTab = 'browse' | 'upload' | 'review' | 'duplicates' | 'reorder';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatAssetMeta(asset: MediaWorkspaceAsset) {
  const dimensions =
    typeof asset.width === 'number' && typeof asset.height === 'number'
      ? `${asset.width}×${asset.height}`
      : null;
  const size =
    typeof asset.fileSize === 'number' && asset.fileSize > 0
      ? formatFileSize(asset.fileSize)
      : null;
  const category = asset.category?.trim() || null;
  const orient = asset.aspectLabel?.trim() || asset.dominantOrientation?.trim() || null;
  return [dimensions, size, category, orient].filter(Boolean).join(' · ');
}

function toneForStatus(asset: MediaWorkspaceAsset) {
  if (asset.isDeleted) return 'blocked';
  if (asset.reviewStatus === 'approved') return 'ready';
  if (asset.reviewStatus === 'archive-candidate') return 'blocked';
  return asset.needsReview ? 'watch' : 'ready';
}

function labelForStatus(asset: MediaWorkspaceAsset) {
  if (asset.isDeleted) return 'Archived';
  if (asset.reviewStatus === 'approved') return 'Approved';
  if (asset.reviewStatus === 'needs-edit') return 'Needs edit';
  if (asset.reviewStatus === 'duplicate-watch') return 'Dup. watch';
  if (asset.reviewStatus === 'archive-candidate') return 'Archive candidate';
  return asset.needsReview ? 'Needs review' : 'Stable';
}

// ─── Inspector Panel ──────────────────────────────────────────────────────────

function InspectorPanel({
  asset,
  onClose,
}: {
  asset: MediaWorkspaceAsset | null;
  onClose?: () => void;
}) {
  if (!asset) {
    return (
      <div className="mlw-inspector mlw-inspector-empty">
        <p>Select an asset to inspect.</p>
      </div>
    );
  }

  return (
    <div className="mlw-inspector">
      {onClose && (
        <button
          type="button"
          className="mlw-inspector-close"
          onClick={onClose}
          aria-label="Close inspector"
        >
          ×
        </button>
      )}

      {/* Thumbnail */}
      <div className="mlw-inspector-thumb">
        <MediaImage
          src={asset.url}
          alt={asset.alt?.trim() || 'Selected asset'}
          width={asset.width}
          height={asset.height}
          sizes="(max-width: 1024px) 100vw, 420px"
        />
      </div>

      {/* Crop ratio previews (P3-04) */}
      <div className="mlw-crop-previews">
        <div className="mlw-crop-preview" title="16:9 hero ratio">
          <div className="mlw-crop-frame" data-ratio="hero">
            <MediaImage
              src={asset.url}
              alt=""
              width={asset.width}
              height={asset.height}
              ariaHidden
              sizes="140px"
            />
          </div>
          <span className="mlw-crop-label">
            16:9 hero
            {asset.heroReady && <span className="mlw-crop-badge mlw-crop-badge-ok">✓</span>}
          </span>
        </div>
        <div className="mlw-crop-preview" title="4:3 card ratio">
          <div className="mlw-crop-frame" data-ratio="card">
            <MediaImage
              src={asset.url}
              alt=""
              width={asset.width}
              height={asset.height}
              ariaHidden
              sizes="140px"
            />
          </div>
          <span className="mlw-crop-label">4:3 card</span>
        </div>
        <div className="mlw-crop-preview" title="9:16 vertical ratio">
          <div className="mlw-crop-frame" data-ratio="vertical">
            <MediaImage
              src={asset.url}
              alt=""
              width={asset.width}
              height={asset.height}
              ariaHidden
              sizes="140px"
            />
          </div>
          <span className="mlw-crop-label">
            9:16 vertical
            {asset.verticalReady && <span className="mlw-crop-badge mlw-crop-badge-ok">✓</span>}
          </span>
        </div>
      </div>

      {/* Identity */}
      <div className="mlw-inspector-meta">
        <strong className="mlw-inspector-title">{asset.alt?.trim() || asset.id}</strong>
        <span className="mlw-inspector-dims">{formatAssetMeta(asset)}</span>
      </div>

      {/* Badges */}
      <div className="mlw-inspector-badges">
        <StatusBadge tone={toneForStatus(asset)}>{labelForStatus(asset)}</StatusBadge>
        <StatusBadge tone={asset.heroReady ? 'ready' : 'watch'}>
          {asset.heroReady ? 'hero-ready' : 'hero-watch'}
        </StatusBadge>
        <StatusBadge tone={asset.verticalReady ? 'ready' : 'watch'}>
          {asset.verticalReady ? 'vert-ready' : 'vert-watch'}
        </StatusBadge>
        {asset.qualityScore !== null && asset.qualityScore !== undefined && (
          <StatusBadge tone={asset.qualityScore >= 80 ? 'ready' : 'watch'}>
            Q {asset.qualityScore}
          </StatusBadge>
        )}
      </div>

      {/* Copy URL */}
      <div className="mlw-inspector-url">
        <code className="mlw-url-code">{asset.url}</code>
        <button
          type="button"
          className="mlw-copy-url-btn"
          onClick={() => navigator.clipboard.writeText(asset.url)}
          title="Copy CDN URL"
        >
          Copy URL
        </button>
      </div>

      {/* Usage map */}
      {asset.usageReferences.length > 0 && (
        <div className="mlw-usage-map">
          <span className="mlw-usage-map-title">Usage ({asset.usageCount})</span>
          <ul className="mlw-usage-list">
            {asset.usageReferences.slice(0, 6).map((ref) => (
              <li key={ref} className="mlw-usage-item">
                {ref}
              </li>
            ))}
            {asset.usageReferences.length > 6 && (
              <li className="mlw-usage-item mlw-usage-more">
                +{asset.usageReferences.length - 6} more
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Review form (P3-02: moved from review queue list into inspector) */}
      <form action={updateMediaReviewAction} className="mlw-inspector-review-form">
        <input type="hidden" name="imageId" value={asset.id} />
        <input
          type="hidden"
          name="currentAutomation"
          value={JSON.stringify(asset.automation ?? {})}
        />
        <span className="mlw-inspector-section-title">Review</span>

        <label className="field">
          <span>Alt text</span>
          <input type="text" name="alt" defaultValue={asset.alt ?? ''} key={asset.id} />
        </label>
        <label className="field">
          <span>Category</span>
          <input type="text" name="category" defaultValue={asset.category ?? ''} key={asset.id} />
        </label>
        <label className="field">
          <span>Author</span>
          <input type="text" name="author" defaultValue={asset.author ?? ''} key={asset.id} />
        </label>
        <label className="field">
          <span>Review status</span>
          <select name="reviewStatus" defaultValue={asset.reviewStatus ?? 'pending'} key={asset.id}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="needs-edit">Needs edit</option>
            <option value="duplicate-watch">Duplicate watch</option>
            <option value="archive-candidate">Archive candidate</option>
          </select>
        </label>
        <div className="mlw-review-checks">
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="reviewHeroApproved"
              defaultChecked={asset.reviewHeroApproved}
              key={asset.id}
            />
            <span>Hero approved</span>
          </label>
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="reviewVerticalApproved"
              defaultChecked={asset.reviewVerticalApproved}
              key={asset.id}
            />
            <span>Vertical approved</span>
          </label>
        </div>
        <label className="field">
          <span>Review notes</span>
          <input
            type="text"
            name="reviewNotes"
            defaultValue={asset.reviewNotes ?? ''}
            key={asset.id}
          />
        </label>
        <FormSubmitButton pendingLabel="Saving…">Save review</FormSubmitButton>
      </form>

      {/* Archive / Restore (P3-03) */}
      <div className="mlw-inspector-actions">
        {!asset.isDeleted ? (
          <form action={archiveMediaAssetAction}>
            <input type="hidden" name="imageId" value={asset.id} />
            <FormSubmitButton
              className="mlw-action-btn mlw-action-btn-danger"
              pendingLabel="Archiving…"
            >
              Archive
            </FormSubmitButton>
          </form>
        ) : (
          <form action={restoreMediaAssetAction}>
            <input type="hidden" name="imageId" value={asset.id} />
            <FormSubmitButton className="mlw-action-btn" pendingLabel="Restoring…">
              Restore
            </FormSubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Browse Tab ───────────────────────────────────────────────────────────────

function BrowseTab({
  assets,
  density,
  selectedId,
  onSelect,
}: {
  assets: MediaWorkspaceAsset[];
  density: 'comfortable' | 'compact' | 'list';
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="mlw-browse-layout">
      <div className="mlw-browse-grid-wrap">
        {assets.length === 0 ? (
          <div className="mlw-empty">No assets match the current filter.</div>
        ) : (
          <div className="mlw-asset-grid" data-density={density}>
            {assets.slice(0, 90).map((asset) => (
              <button
                key={asset.id}
                type="button"
                className="mlw-asset-card"
                data-selected={selectedId === asset.id ? 'true' : 'false'}
                onClick={() => onSelect(asset.id)}
              >
                <div className="mlw-asset-thumb">
                  <MediaImage
                    src={asset.url}
                    alt={asset.alt?.trim() || ''}
                    width={asset.width}
                    height={asset.height}
                    sizes="(max-width: 1024px) 50vw, 220px"
                  />
                </div>
                {density !== 'compact' && (
                  <div className="mlw-asset-copy">
                    <span className="mlw-asset-name">{asset.alt?.trim() || asset.id}</span>
                    <span className="mlw-asset-meta">{formatAssetMeta(asset)}</span>
                  </div>
                )}
                <div className="mlw-asset-badge">
                  <StatusBadge tone={toneForStatus(asset)}>{labelForStatus(asset)}</StatusBadge>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <InspectorPanel asset={assets.find((a) => a.id === selectedId) ?? assets[0] ?? null} />
    </div>
  );
}

// ─── Review Tab ───────────────────────────────────────────────────────────────

function ReviewTab({
  assets,
  selectedId,
  onSelect,
}: {
  assets: MediaWorkspaceAsset[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const needsReview = assets.filter((a) => a.needsReview && !a.isDeleted);
  const selectedAsset = needsReview.find((a) => a.id === selectedId) ?? needsReview[0] ?? null;

  if (needsReview.length === 0) {
    return (
      <div className="mlw-empty mlw-empty-center">
        <strong>Review queue clear</strong>
        <span>All assets on this page have been triaged.</span>
      </div>
    );
  }

  return (
    <div className="mlw-browse-layout">
      {/* Triage grid (P3-03: masonry-style with quick actions on hover) */}
      <div className="mlw-browse-grid-wrap">
        <div className="mlw-review-triage-grid">
          {needsReview.map((asset) => (
            <div
              key={asset.id}
              className="mlw-triage-card"
              data-selected={selectedAsset?.id === asset.id ? 'true' : 'false'}
              onClick={() => onSelect(asset.id)}
            >
              <div className="mlw-triage-thumb">
                <MediaImage
                  src={asset.url}
                  alt={asset.alt?.trim() || ''}
                  width={asset.width}
                  height={asset.height}
                  sizes="(max-width: 1024px) 50vw, 260px"
                />
                {/* Quick-action overlay (P3-03) */}
                <div className="mlw-triage-actions" role="group" aria-label="Quick actions">
                  <form action={updateMediaReviewAction} onClick={(e) => e.stopPropagation()}>
                    <input type="hidden" name="imageId" value={asset.id} />
                    <input type="hidden" name="reviewStatus" value="approved" />
                    <input
                      type="hidden"
                      name="currentAutomation"
                      value={JSON.stringify(asset.automation ?? {})}
                    />
                    <button
                      type="submit"
                      className="mlw-quick-btn mlw-quick-btn-approve"
                      title="Approve"
                    >
                      ✓
                    </button>
                  </form>
                  <form action={updateMediaReviewAction} onClick={(e) => e.stopPropagation()}>
                    <input type="hidden" name="imageId" value={asset.id} />
                    <input type="hidden" name="reviewStatus" value="needs-edit" />
                    <input
                      type="hidden"
                      name="currentAutomation"
                      value={JSON.stringify(asset.automation ?? {})}
                    />
                    <button type="submit" className="mlw-quick-btn mlw-quick-btn-flag" title="Flag">
                      ⚑
                    </button>
                  </form>
                  <form action={archiveMediaAssetAction} onClick={(e) => e.stopPropagation()}>
                    <input type="hidden" name="imageId" value={asset.id} />
                    <button
                      type="submit"
                      className="mlw-quick-btn mlw-quick-btn-archive"
                      title="Archive"
                    >
                      ✕
                    </button>
                  </form>
                </div>
              </div>
              <div className="mlw-triage-meta">
                <span className="mlw-triage-title">{asset.alt?.trim() || asset.id}</span>
                <StatusBadge tone={toneForStatus(asset)}>{labelForStatus(asset)}</StatusBadge>
              </div>
            </div>
          ))}
        </div>
      </div>

      <InspectorPanel asset={selectedAsset} />
    </div>
  );
}

// ─── Duplicates Tab ───────────────────────────────────────────────────────────

function DuplicatesTab({ assets }: { assets: MediaWorkspaceAsset[] }) {
  const dupes = assets.filter((a) => a.duplicateWatch && !a.isDeleted);

  if (dupes.length === 0) {
    return (
      <div className="mlw-empty mlw-empty-center">
        <strong>No duplicate pressure</strong>
        <span>Duplicate detection pipeline is clear on this page.</span>
      </div>
    );
  }

  return (
    <div className="mlw-dupes-grid">
      {dupes.map((asset) => {
        const isExact = asset.duplicateConfidence === 'exact';
        return (
          <div key={asset.id} className="mlw-dupe-card">
            <div className="mlw-dupe-thumb">
              <MediaImage
                src={asset.url}
                alt={asset.alt?.trim() || ''}
                width={asset.width}
                height={asset.height}
                sizes="(max-width: 1024px) 50vw, 240px"
              />
            </div>
            <div className="mlw-dupe-info">
              <StatusBadge tone={isExact ? 'blocked' : 'watch'}>
                {isExact ? 'Exact match' : 'Probable match'}
              </StatusBadge>
              <span className="mlw-dupe-title">{asset.alt?.trim() || asset.id}</span>
              <span className="mlw-dupe-meta">{formatAssetMeta(asset)}</span>
              {asset.duplicateCandidateIds.length > 0 && (
                <span className="mlw-dupe-meta">
                  Matches: {asset.duplicateCandidateIds.slice(0, 3).join(', ')}
                  {asset.duplicateCandidateIds.length > 3 &&
                    ` +${asset.duplicateCandidateIds.length - 3}`}
                </span>
              )}
              <div className="mlw-dupe-actions">
                <form action={archiveMediaAssetAction}>
                  <input type="hidden" name="imageId" value={asset.id} />
                  <FormSubmitButton
                    className="mlw-action-btn mlw-action-btn-danger"
                    pendingLabel="Archiving…"
                  >
                    Archive this
                  </FormSubmitButton>
                </form>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Workspace Component ─────────────────────────────────────────────────

interface MediaLibraryWorkspaceProps {
  assets: MediaWorkspaceAsset[];
  activeAssets: MediaWorkspaceAsset[];
  summary: {
    total: number;
    active: number;
    inUse: number;
    needsReview: number;
    duplicates: number;
  };
  filter: 'all' | 'needs-review' | 'hero-ready' | 'vertical-ready' | 'duplicate-watch';
  filteredAssets: MediaWorkspaceAsset[];
  initialDensity: 'comfortable' | 'compact';
  initialSelected?: string | null;
}

export function MediaLibraryWorkspace({
  activeAssets,
  filteredAssets,
  initialDensity,
  initialSelected,
}: MediaLibraryWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<MediaLibraryTab>('browse');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelected ?? filteredAssets[0]?.id ?? null
  );
  const [density, setDensity] = useState<'comfortable' | 'compact' | 'list'>(initialDensity);

  const reviewCount = activeAssets.filter((a) => a.needsReview).length;
  const dupeCount = activeAssets.filter((a) => a.duplicateWatch).length;

  const tabs: { id: MediaLibraryTab; label: string; badge?: number }[] = [
    { id: 'browse', label: 'Browse & Inspect' },
    { id: 'upload', label: 'Upload' },
    { id: 'review', label: 'Review queue', badge: reviewCount },
    { id: 'duplicates', label: 'Duplicates', badge: dupeCount },
    { id: 'reorder', label: 'Reorder' },
  ];

  return (
    <div className="mlw-workspace">
      {/* Tab bar */}
      <nav className="mlw-tab-bar" aria-label="Media library tabs">
        <div className="mlw-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="mlw-tab"
              data-active={activeTab === tab.id ? 'true' : 'false'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="mlw-tab-badge">{tab.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* Density toggle — only shown on Browse tab */}
        {activeTab === 'browse' && (
          <div className="mlw-density-toggle" role="group" aria-label="Grid density">
            {(['comfortable', 'compact', 'list'] as const).map((d) => (
              <button
                key={d}
                type="button"
                className="mlw-density-btn"
                data-active={density === d ? 'true' : 'false'}
                onClick={() => setDensity(d)}
                title={d.charAt(0).toUpperCase() + d.slice(1)}
              >
                {d === 'comfortable' ? '⊞' : d === 'compact' ? '▦' : '☰'}
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Tab panels */}
      <div className="mlw-tab-panels">
        {activeTab === 'browse' && (
          <BrowseTab
            assets={filteredAssets}
            density={density}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
        {activeTab === 'upload' && (
          <div className="mlw-upload-panel">
            <MediaUploadQueue />
          </div>
        )}
        {activeTab === 'review' && (
          <ReviewTab assets={activeAssets} selectedId={selectedId} onSelect={setSelectedId} />
        )}
        {activeTab === 'duplicates' && <DuplicatesTab assets={activeAssets} />}
        {activeTab === 'reorder' && (
          <div className="mlw-reorder-panel">
            <MediaLibraryReorderBoard
              key={`reorder-${activeAssets.length}`}
              assets={activeAssets}
              action={reorderMediaAssetsAction}
            />
          </div>
        )}
      </div>
    </div>
  );
}
