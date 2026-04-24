import Link from 'next/link';

import {
  archiveMediaAssetAction,
  replaceMediaAssetFileAction,
  reorderMediaAssetsAction,
  restoreMediaAssetAction,
  updateMediaReviewAction,
} from '@/app/(protected)/media/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { ConfirmSubmitButton, MediaAssetPreview } from '@/components/ui';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  MetricBlock,
  TableToolbar,
} from '@/components/ui/control-plane-primitives';
import { FormSubmitButton } from '@/components/forms/form-submit-button';
import { MediaLibraryBatchReview } from '@/components/feature/media/media-library-batch-review';
import { MediaLibraryReorderBoard } from '@/components/feature/media/media-library-reorder-board';
import {
  MediaLibraryTabBar,
  type MediaLibraryTab,
} from '@/components/feature/media/media-library-tab-bar';
import { MediaPickerParityModal } from '@/components/feature/media/media-picker-parity-modal';
import { MediaUploadQueue } from '@/components/feature/media/media-upload-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { formatFileSize } from '@/lib/format-helpers';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

const DUPLICATE_WATCH_LIMIT = 20;

type MediaLibraryWorkspace = Awaited<ReturnType<typeof getMediaLibraryData>>;
type MediaLibraryImage = MediaLibraryWorkspace['images'][number];
type MediaFilter = 'all' | 'needs-review' | 'hero-ready' | 'vertical-ready' | 'duplicate-watch';
type MediaDensity = 'comfortable' | 'compact' | 'grid-only' | 'list';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatAssetMeta(image: MediaLibraryImage) {
  const mediaType = image.mediaType === 'VIDEO' ? 'Video' : 'Image';
  const dimensions =
    typeof image.width === 'number' && typeof image.height === 'number'
      ? `${image.width}×${image.height}`
      : 'Size unknown';
  const sizeLabel =
    typeof image.fileSize === 'number' && image.fileSize > 0
      ? formatFileSize(image.fileSize)
      : 'Weight unknown';
  const category = image.category?.trim() || 'Uncategorized';
  const aspect = image.aspectLabel?.trim() || image.dominantOrientation?.trim() || 'Unclassified';
  return `${mediaType} | ${dimensions} | ${sizeLabel} | ${category} | ${aspect}`;
}

function LibraryAssetPreview({
  asset,
  className,
  sizes,
  ariaHidden,
  surface,
  playback = 'still',
}: {
  asset: Pick<
    MediaLibraryImage,
    | 'url'
    | 'alt'
    | 'width'
    | 'height'
    | 'mediaType'
    | 'mimeType'
    | 'aspectLabel'
    | 'dominantOrientation'
    | 'automation'
  >;
  className?: string;
  sizes?: string;
  ariaHidden?: boolean;
  surface:
    | 'browser-card'
    | 'inspector'
    | 'crop-preview'
    | 'review-card'
    | 'reorder-thumb'
    | 'picker-grid'
    | 'picker-chip'
    | 'picker-preview'
    | 'duplicate-card'
    | 'parity-card';
  playback?: 'still' | 'player';
}) {
  return (
    <MediaAssetPreview
      asset={asset}
      alt={asset.alt?.trim() || 'Media asset'}
      className={className}
      sizes={sizes}
      ariaHidden={ariaHidden}
      surface={surface}
      playback={playback}
      controls={!ariaHidden}
    />
  );
}

function toneForReviewStatus(image: MediaLibraryImage) {
  if (image.isDeleted) return 'blocked';
  if (image.reviewStatus === 'approved') return 'ready';
  if (image.reviewStatus === 'archive-candidate') return 'blocked';
  return image.needsReview ? 'watch' : 'ready';
}

function labelForReviewStatus(image: MediaLibraryImage) {
  if (image.isDeleted) return 'Archived';
  if (image.reviewStatus === 'approved') return 'Approved';
  if (image.reviewStatus === 'needs-edit') return 'Needs edit';
  if (image.reviewStatus === 'duplicate-watch') return 'Duplicate watch';
  if (image.reviewStatus === 'archive-candidate') return 'Archive candidate';
  return image.needsReview ? 'Review pending' : 'Stable';
}

function buildAutomationSummary(image: MediaLibraryImage) {
  const warnings = image.automationWarnings;
  const warningNote = warnings.length
    ? `${warnings.slice(0, 2).join(', ')}${warnings.length > 2 ? ` +${warnings.length - 2} more` : ''}`
    : null;

  return (
    [
      typeof image.qualityScore === 'number' ? `Quality ${image.qualityScore}` : null,
      image.heroReady ? 'Hero-suitable' : null,
      image.verticalReady ? 'Vertical-suitable' : null,
      image.reviewHeroApproved ? 'Hero-approved' : null,
      image.reviewVerticalApproved ? 'Vertical-approved' : null,
      image.duplicateWatch
        ? image.duplicateConfidence === 'exact'
          ? 'Exact duplicate'
          : 'Probable duplicate'
        : null,
      warningNote,
    ]
      .filter((v): v is string => Boolean(v))
      .join(' | ') || 'No automation notes yet'
  );
}

function normalizeFilter(value: string | undefined): MediaFilter {
  return value === 'needs-review' ||
    value === 'hero-ready' ||
    value === 'vertical-ready' ||
    value === 'duplicate-watch'
    ? value
    : 'all';
}

function normalizeDensity(value: string | undefined): MediaDensity {
  if (value === 'compact' || value === 'grid-only' || value === 'list') return value;
  return 'comfortable';
}

function normalizeTab(value: string | undefined): MediaLibraryTab {
  if (value === 'upload' || value === 'review' || value === 'duplicates' || value === 'reorder')
    return value;
  return 'browse';
}

function matchesFilter(
  image: {
    needsReview: boolean;
    heroReady: boolean;
    verticalReady: boolean;
    duplicateWatch: boolean;
  },
  filter: MediaFilter
) {
  if (filter === 'needs-review') return image.needsReview;
  if (filter === 'hero-ready') return image.heroReady;
  if (filter === 'vertical-ready') return image.verticalReady;
  if (filter === 'duplicate-watch') return image.duplicateWatch;
  return true;
}

function buildLibraryHref(input: {
  page?: number;
  query?: string;
  filter?: MediaFilter;
  density?: MediaDensity;
  selected?: string;
  tab?: MediaLibraryTab;
}) {
  const params = new URLSearchParams();
  if (input.tab && input.tab !== 'browse') params.set('tab', input.tab);
  if (input.page && input.page > 1) params.set('page', String(input.page));
  if (input.query) params.set('query', input.query);
  if (input.filter && input.filter !== 'all') params.set('filter', input.filter);
  if (input.density && input.density !== 'comfortable') params.set('density', input.density);
  if (input.selected) params.set('selected', input.selected);
  const query = params.toString();
  return query.length ? `/media?${query}` : '/media';
}

// ── Inspector with embedded review form (P3-02, P3-04) ───────────────────────

function AssetInspector({ asset }: { asset: MediaLibraryImage }) {
  const tone = toneForReviewStatus(asset);
  const label = labelForReviewStatus(asset);
  const automationSummary = buildAutomationSummary(asset);

  return (
    <div className="cp-media-inspector-stack">
      {/* Main thumbnail */}
      <div className="media-library-thumb">
        <LibraryAssetPreview
          asset={asset}
          sizes="(max-width: 1024px) 100vw, 420px"
          surface="inspector"
          playback="player"
        />
      </div>

      {/* Crop previews (P3-04): hero 16:9, card 4:3, vertical 9:16 */}
      <div className="ml-crop-previews">
        <div className="ml-crop-preview-wrap">
          <span className="ml-crop-label">16:9 hero</span>
          <div className="ml-crop-preview" data-ratio="16-9">
            <LibraryAssetPreview asset={asset} ariaHidden sizes="140px" surface="crop-preview" />
          </div>
        </div>
        <div className="ml-crop-preview-wrap">
          <span className="ml-crop-label">4:3 card</span>
          <div className="ml-crop-preview" data-ratio="4-3">
            <LibraryAssetPreview asset={asset} ariaHidden sizes="140px" surface="crop-preview" />
          </div>
        </div>
        <div className="ml-crop-preview-wrap">
          <span className="ml-crop-label">9:16 vertical</span>
          <div className="ml-crop-preview" data-ratio="9-16">
            <LibraryAssetPreview asset={asset} ariaHidden sizes="140px" surface="crop-preview" />
          </div>
        </div>
      </div>

      {/* Identity */}
      <div className="cp-governance-row-title">
        <strong>{asset.alt?.trim() || asset.id}</strong>
        <span>{formatAssetMeta(asset)}</span>
        <span>{automationSummary}</span>
      </div>

      {/* Status badges */}
      <div className="cp-media-inspector-badges">
        <StatusBadge tone={tone}>{label}</StatusBadge>
        <StatusBadge tone={asset.heroReady ? 'ready' : 'watch'}>
          {asset.heroReady ? 'hero-ready' : 'hero-watch'}
        </StatusBadge>
        <StatusBadge tone={asset.verticalReady ? 'ready' : 'watch'}>
          {asset.verticalReady ? 'vertical-ready' : 'vertical-watch'}
        </StatusBadge>
      </div>

      {/* Usage references */}
      <div>
        <strong className="cp-governance-note">Usage references</strong>
        {asset.usageReferences.length ? (
          <ul className="cp-media-usage-list">
            {asset.usageReferences.slice(0, 8).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="cp-governance-meta">No mapped usage references.</p>
        )}
      </div>

      {/* Embedded review form (P3-02) */}
      <div className="ml-inspector-review">
        <strong className="cp-governance-note">Review</strong>
        <form action={updateMediaReviewAction} className="studio-form-grid">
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
            <span>Review status</span>
            <select name="reviewStatus" defaultValue={asset.reviewStatus ?? 'pending'}>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="needs-edit">Needs edit</option>
              <option value="duplicate-watch">Duplicate watch</option>
              <option value="archive-candidate">Archive candidate</option>
            </select>
          </label>
          <label className="field">
            <span>Hero approved</span>
            <input
              type="checkbox"
              name="reviewHeroApproved"
              defaultChecked={asset.reviewHeroApproved}
            />
          </label>
          <label className="field">
            <span>Vertical approved</span>
            <input
              type="checkbox"
              name="reviewVerticalApproved"
              defaultChecked={asset.reviewVerticalApproved}
            />
          </label>
          <label className="field field-span-full">
            <span>Review notes</span>
            <input type="text" name="reviewNotes" defaultValue={asset.reviewNotes ?? ''} />
          </label>
          <div className="field-span-full inspector-actions">
            <FormSubmitButton pendingLabel="Saving...">Save review</FormSubmitButton>
          </div>
        </form>

        <div className="ml-inspector-repair">
          <strong className="cp-governance-note">Replace asset file</strong>
          <p className="cp-governance-meta">
            Upload a repaired file to keep this asset id and preserve every current usage reference.
          </p>
          <form action={replaceMediaAssetFileAction} className="studio-form-grid">
            <input type="hidden" name="imageId" value={asset.id} />
            <label className="field field-span-full">
              <span>Replacement file</span>
              <input type="file" name="file" accept="image/*,video/*" />
            </label>
            <div className="field-span-full inspector-actions">
              <FormSubmitButton className="control-secondary-link" pendingLabel="Replacing...">
                Replace asset file
              </FormSubmitButton>
            </div>
          </form>
        </div>

        <div className="inspector-actions">
          {!asset.isDeleted ? (
            <form action={archiveMediaAssetAction}>
              <input type="hidden" name="imageId" value={asset.id} />
              <ConfirmSubmitButton
                className="control-secondary-link"
                pendingLabel="Archiving..."
                confirmTitle="Archive media asset"
                confirmDescription={`Archive asset ${asset.id}? Existing storefront references may lose this file until replaced.`}
                confirmLabel="Archive asset"
                cancelLabel="Keep asset"
                typeToConfirm={asset.id}
              >
                Archive asset
              </ConfirmSubmitButton>
            </form>
          ) : (
            <form action={restoreMediaAssetAction}>
              <input type="hidden" name="imageId" value={asset.id} />
              <FormSubmitButton className="control-secondary-link" pendingLabel="Restoring...">
                Restore asset
              </FormSubmitButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Duplicate pair comparison (P3-05) ─────────────────────────────────────────

function DuplicatePairView({ images }: { images: MediaLibraryImage[] }) {
  const pairs: Array<[MediaLibraryImage, MediaLibraryImage]> = [];
  const seen = new Set<string>();

  for (const image of images) {
    if (seen.has(image.id)) continue;
    const partnerId = image.duplicateCandidateIds[0] ?? image.duplicateOfId ?? null;
    const partner = partnerId ? images.find((i) => i.id === partnerId) : null;
    if (partner && !seen.has(partner.id)) {
      pairs.push([image, partner]);
      seen.add(image.id);
      seen.add(partner.id);
    } else {
      pairs.push([image, image]);
      seen.add(image.id);
    }
  }

  if (pairs.length === 0) {
    return (
      <EmptyState
        title="No duplicate pressure"
        description="The duplicate analysis pipeline is clear for this filter slice."
      />
    );
  }

  return (
    <div className="ml-dup-list">
      {pairs.map(([left, right]) => {
        const isSolo = left.id === right.id;
        return (
          <div key={left.id} className="ml-dup-pair">
            <div className="ml-dup-card">
              <LibraryAssetPreview
                asset={left}
                className="ml-dup-thumb"
                sizes="(max-width: 1024px) 50vw, 220px"
                surface="duplicate-card"
              />
              <div className="ml-dup-meta">
                <strong>{left.alt?.trim() || left.id}</strong>
                <span>{formatAssetMeta(left)}</span>
                <span>{left.usageCount} usage(s)</span>
                <StatusBadge tone={toneForReviewStatus(left)}>
                  {labelForReviewStatus(left)}
                </StatusBadge>
              </div>
            </div>

            <div className="ml-dup-verdict">
              {isSolo ? (
                <span className="ml-dup-badge" data-confidence="solo">
                  No pair found
                </span>
              ) : (
                <>
                  <span
                    className="ml-dup-badge"
                    data-confidence={left.duplicateConfidence ?? 'probable'}
                  >
                    {left.duplicateConfidence === 'exact' ? 'Exact match' : 'Probable match'}
                  </span>
                  <div className="ml-dup-actions">
                    <form action={archiveMediaAssetAction}>
                      <input type="hidden" name="imageId" value={left.id} />
                      <ConfirmSubmitButton
                        className="control-secondary-link"
                        pendingLabel="Archiving..."
                        confirmTitle="Archive duplicate asset"
                        confirmDescription={`Archive ${left.id}? Type the asset id to confirm.`}
                        confirmLabel="Archive left"
                        cancelLabel="Cancel"
                        typeToConfirm={left.id}
                      >
                        Archive left
                      </ConfirmSubmitButton>
                    </form>
                    <form action={archiveMediaAssetAction}>
                      <input type="hidden" name="imageId" value={right.id} />
                      <ConfirmSubmitButton
                        className="control-secondary-link"
                        pendingLabel="Archiving..."
                        confirmTitle="Archive duplicate asset"
                        confirmDescription={`Archive ${right.id}? Type the asset id to confirm.`}
                        confirmLabel="Archive right"
                        cancelLabel="Cancel"
                        typeToConfirm={right.id}
                      >
                        Archive right
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </>
              )}
            </div>

            {!isSolo && (
              <div className="ml-dup-card">
                <LibraryAssetPreview
                  asset={right}
                  className="ml-dup-thumb"
                  sizes="(max-width: 1024px) 50vw, 220px"
                  surface="duplicate-card"
                />
                <div className="ml-dup-meta">
                  <strong>{right.alt?.trim() || right.id}</strong>
                  <span>{formatAssetMeta(right)}</span>
                  <span>{right.usageCount} usage(s)</span>
                  <StatusBadge tone={toneForReviewStatus(right)}>
                    {labelForReviewStatus(right)}
                  </StatusBadge>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function MediaLibraryPageContent({
  searchParams,
}: {
  searchParams: Promise<{
    mediaStatus?: string;
    mediaMessage?: string;
    page?: string;
    query?: string;
    filter?: string;
    density?: string;
    selected?: string;
    tab?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('media');

  const feedback = await searchParams;
  const mediaFeedbackStatus =
    feedback.mediaStatus === 'success'
      ? 'success'
      : feedback.mediaStatus === 'error'
        ? 'error'
        : null;
  const mediaFeedbackMessage =
    typeof feedback.mediaMessage === 'string' && feedback.mediaMessage.trim().length > 0
      ? feedback.mediaMessage.trim()
      : null;

  const queryValue = typeof feedback.query === 'string' ? feedback.query.trim() : '';
  const query = queryValue.toLowerCase();
  const filter = normalizeFilter(feedback.filter);
  const density = normalizeDensity(feedback.density);
  const activeTab = normalizeTab(feedback.tab);
  const currentPage = Math.max(1, Number(feedback.page ?? '1') || 1);

  const workspace = await getMediaLibraryData({ page: currentPage }).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="cp-page">
        <ControlPageHeader
          eyebrow="Content & Media / Library"
          title="Media library workspace"
          description="Media inventory is currently unavailable."
        />
        <EmptyState title="Gateway unavailable" description={workspace.message} />
      </div>
    );
  }

  const activeAssets = workspace.images.filter((image) => !image.isDeleted);
  const filteredAssets = activeAssets.filter((image) => {
    if (!matchesFilter(image, filter)) return false;
    if (!query) return true;
    return [image.id, image.alt ?? '', image.category ?? '', image.author ?? '']
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
  const inspectorAsset =
    filteredAssets.find((image) => image.id === feedback.selected) ?? filteredAssets[0] ?? null;

  const reviewQueue = [...workspace.images]
    .filter((image) => image.needsReview)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const duplicateWatch = workspace.images
    .filter((image) => image.duplicateWatch)
    .slice(0, DUPLICATE_WATCH_LIMIT);

  return (
    <div className="cp-page cp-media-page">
      <ControlPageHeader
        eyebrow="Content & Media / Library"
        title="Media library workspace"
        description="Operate assets as governed inventory with dense browsing, quality signals, and storefront-ready tooling."
        meta={`${workspace.summary.active} active | ${workspace.summary.needsReview} need review`}
        actions={
          <>
            <Link href="/tours" className="control-secondary-link">
              Tour studio
            </Link>
            <Link href="/homepage" className="control-secondary-link">
              Homepage control
            </Link>
          </>
        }
      />

      {mediaFeedbackStatus && mediaFeedbackMessage ? (
        <p className={`form-alert form-alert-${mediaFeedbackStatus}`}>{mediaFeedbackMessage}</p>
      ) : null}

      {/* Metric strip */}
      <section className="metric-strip cp-metric-strip cp-media-metric-strip">
        <MetricBlock label="Total" value={workspace.summary.total} support="All records" />
        <MetricBlock
          label="Active"
          value={workspace.summary.active}
          support="Available assets"
          tone="success"
        />
        <MetricBlock
          label="In use"
          value={workspace.summary.inUse}
          support="Mapped to surfaces"
          tone="info"
        />
        <MetricBlock
          label="Needs review"
          value={workspace.summary.needsReview}
          support="Human decision needed"
          tone="warning"
        />
        <MetricBlock
          label="Duplicate watch"
          value={workspace.summary.duplicates}
          support="Potential overlap"
          tone="danger"
        />
      </section>

      {/* Tab bar (P3-01) */}
      <MediaLibraryTabBar
        activeTab={activeTab}
        reviewCount={reviewQueue.length}
        duplicateCount={duplicateWatch.length}
      />

      {/* ── Tab: Browse & Inspect ──────────────────────────────── */}
      {activeTab === 'browse' && (
        <>
          <TableToolbar
            sticky
            leading={
              <form action="/media" className="cp-governance-toolbar-form">
                <input type="hidden" name="tab" value="browse" />
                <div className="cp-governance-filter-field cp-governance-filter-field-search">
                  <label htmlFor="media-query">Search</label>
                  <input
                    id="media-query"
                    type="text"
                    name="query"
                    defaultValue={queryValue}
                    placeholder="Search alt, id, author, category"
                  />
                </div>
                <div className="cp-governance-filter-field">
                  <label htmlFor="media-filter">Filter</label>
                  <select id="media-filter" name="filter" defaultValue={filter}>
                    <option value="all">All active</option>
                    <option value="needs-review">Needs review</option>
                    <option value="hero-ready">Hero-ready</option>
                    <option value="vertical-ready">Vertical-ready</option>
                    <option value="duplicate-watch">Duplicate watch</option>
                  </select>
                </div>
                <div className="cp-governance-filter-field">
                  <label htmlFor="media-density">Density</label>
                  <select id="media-density" name="density" defaultValue={density}>
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                    <option value="grid-only">Grid only</option>
                    <option value="list">List</option>
                  </select>
                </div>
                <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
                  Apply
                </button>
                <Link href="/media" className="control-secondary-link">
                  Reset
                </Link>
              </form>
            }
            trailing={
              <div className="cp-governance-toolbar-actions">
                {currentPage > 1 ? (
                  <Link
                    href={buildLibraryHref({
                      page: currentPage - 1,
                      query: queryValue,
                      filter,
                      density,
                      selected: inspectorAsset?.id,
                    })}
                    className="control-secondary-link"
                  >
                    Previous
                  </Link>
                ) : null}
                <span className="cp-governance-meta">Page {currentPage}</span>
                {workspace.pagination.hasMore ? (
                  <Link
                    href={buildLibraryHref({
                      page: currentPage + 1,
                      query: queryValue,
                      filter,
                      density,
                      selected: inspectorAsset?.id,
                    })}
                    className="control-secondary-link"
                  >
                    Next
                  </Link>
                ) : null}
              </div>
            }
          />

          <section className="workspace-grid cp-media-browser-layout">
            {/* Asset browser */}
            <article className="cp-panel">
              <ControlSectionHeader
                title={`Asset browser (${filteredAssets.length})`}
                description="Filter and scan assets, then select one to inspect and review in the right panel."
              />
              {filteredAssets.length ? (
                <div className="cp-media-browser-grid" data-density={density}>
                  {filteredAssets.slice(0, 90).map((image) => (
                    <Link
                      key={image.id}
                      href={buildLibraryHref({
                        page: currentPage,
                        query: queryValue,
                        filter,
                        density,
                        selected: image.id,
                      })}
                      className="cp-media-asset-card"
                      data-selected={inspectorAsset?.id === image.id ? 'true' : 'false'}
                    >
                      <div className="cp-media-asset-thumb">
                        <LibraryAssetPreview
                          asset={image}
                          sizes="(max-width: 1024px) 50vw, 220px"
                          surface="browser-card"
                        />
                      </div>
                      {density !== 'grid-only' && (
                        <>
                          <div className="cp-media-asset-copy">
                            <strong>{image.alt?.trim() || image.id}</strong>
                            <span>{formatAssetMeta(image)}</span>
                          </div>
                          <div className="cp-media-asset-meta">
                            <StatusBadge tone={toneForReviewStatus(image)}>
                              {labelForReviewStatus(image)}
                            </StatusBadge>
                            <small>{image.usageCount} usage</small>
                          </div>
                        </>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No assets match filters"
                  description="Broaden query or filter settings."
                />
              )}
            </article>

            {/* Inspector + embedded review form (P3-02, P3-04) */}
            <aside className="cp-panel cp-media-inspector-panel">
              <ControlSectionHeader
                title="Asset inspector"
                description="Quality posture, crop previews, and review form for the selected asset."
              />
              {inspectorAsset ? (
                <AssetInspector asset={inspectorAsset} />
              ) : (
                <EmptyState
                  title="No asset selected"
                  description="Select an asset in the browser."
                />
              )}
            </aside>
          </section>
        </>
      )}

      {/* ── Tab: Upload ────────────────────────────────────────── */}
      {activeTab === 'upload' && (
        <section className="workspace-grid">
          <article className="cp-panel ml-upload-panel">
            <MediaUploadQueue />
          </article>
          <article className="cp-panel">
            <ControlSectionHeader
              title="Usage references"
              description="Top placement surfaces by active asset count."
            />
            <div className="stack-list">
              {workspace.usageGraph.slice(0, 10).map(({ surface, count }) => (
                <div key={surface} className="stack-row">
                  <div className="stack-row-copy">
                    <strong>{surface}</strong>
                  </div>
                  <div className="stack-row-meta">
                    <strong>{count}</strong>
                    <small>{count === 1 ? 'asset' : 'assets'}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>
      )}

      {/* ── Tab: Review Queue ──────────────────────────────────── */}
      {activeTab === 'review' && (
        <section className="cp-panel ml-review-panel">
          <ControlSectionHeader
            title={`Review queue (${reviewQueue.length})`}
            description="Triage assets needing content, quality, or policy decisions. Select multiple for batch actions."
            actions={
              <StatusBadge tone={reviewQueue.length ? 'watch' : 'ready'}>
                {reviewQueue.length}
              </StatusBadge>
            }
          />
          <MediaLibraryBatchReview
            assets={reviewQueue.map((image) => ({
              id: image.id,
              url: image.url,
              mediaType: image.mediaType,
              mimeType: image.mimeType,
              alt: image.alt,
              category: image.category,
              author: image.author,
              reviewStatus: image.reviewStatus,
              reviewNotes: image.reviewNotes,
              reviewHeroApproved: image.reviewHeroApproved,
              reviewVerticalApproved: image.reviewVerticalApproved,
              needsReview: image.needsReview,
              isDeleted: image.isDeleted,
              qualityScore: image.qualityScore,
              heroReady: image.heroReady,
              verticalReady: image.verticalReady,
              automation: image.automation as Record<string, unknown> | null,
              metaSummary: formatAssetMeta(image),
              automationSummary: buildAutomationSummary(image),
              statusLabel: labelForReviewStatus(image),
              statusTone: toneForReviewStatus(image),
            }))}
          />
        </section>
      )}

      {/* ── Tab: Duplicates ────────────────────────────────────── */}
      {activeTab === 'duplicates' && (
        <section className="cp-panel ml-dup-panel">
          <ControlSectionHeader
            title={`Duplicate watch (${duplicateWatch.length})`}
            description="Side-by-side comparison of duplicate pairs. Archive one to resolve each conflict."
            actions={
              <StatusBadge tone={duplicateWatch.length ? 'watch' : 'ready'}>
                {duplicateWatch.length}
              </StatusBadge>
            }
          />
          <DuplicatePairView images={duplicateWatch} />
        </section>
      )}

      {/* ── Tab: Reorder ───────────────────────────────────────── */}
      {activeTab === 'reorder' && (
        <section className="workspace-grid">
          <MediaLibraryReorderBoard
            key={`reorder-${activeAssets.length}-${activeAssets[0]?.id ?? 'empty'}`}
            assets={activeAssets}
            action={reorderMediaAssetsAction}
          />
          <MediaPickerParityModal assets={activeAssets} />
        </section>
      )}
    </div>
  );
}
