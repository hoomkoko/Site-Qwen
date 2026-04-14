import Link from 'next/link';

import {
  archiveMediaAssetAction,
  reorderMediaAssetsAction,
  restoreMediaAssetAction,
  updateMediaReviewAction,
} from '@/app/(protected)/content-media/library/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { MediaLibraryReorderBoard } from '@/components/workspace/media-library-reorder-board';
import { MediaPickerParityModal } from '@/components/workspace/media-picker-parity-modal';
import { MediaUploadQueue } from '@/components/workspace/media-upload-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { formatFileSize } from '@/lib/format-helpers';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

const REVIEW_QUEUE_LIMIT = 10;
const DUPLICATE_WATCH_LIMIT = 10;

type MediaLibraryWorkspace = Awaited<ReturnType<typeof getMediaLibraryData>>;
type MediaLibraryImage = MediaLibraryWorkspace['images'][number];
type MediaFilter = 'all' | 'needs-review' | 'hero-ready' | 'vertical-ready' | 'duplicate-watch';
type MediaDensity = 'comfortable' | 'compact';

function formatAssetMeta(image: MediaLibraryImage) {
  const dimensions =
    typeof image.width === 'number' && typeof image.height === 'number'
      ? `${image.width}x${image.height}`
      : 'Size unknown';
  const sizeLabel =
    typeof image.fileSize === 'number' && image.fileSize > 0
      ? formatFileSize(image.fileSize)
      : 'Weight unknown';
  const category = image.category?.trim() || 'Uncategorized';
  const aspect = image.aspectLabel?.trim() || image.dominantOrientation?.trim() || 'Unclassified';

  return `${dimensions} | ${sizeLabel} | ${category} | ${aspect}`;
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

  const notes = [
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
  ].filter((value): value is string => Boolean(value));

  return notes.length ? notes.join(' | ') : 'No automation notes yet';
}

function buildDuplicateSummary(image: MediaLibraryImage) {
  if (!image.duplicateWatch) return 'No duplicate candidates.';

  const relatedIds = image.duplicateCandidateIds.length
    ? image.duplicateCandidateIds.join(', ')
    : image.duplicateOfId || 'None';

  return `${image.duplicateConfidence === 'exact' ? 'Exact match' : 'Probable match'} | Related ids: ${relatedIds}`;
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
  return value === 'compact' ? 'compact' : 'comfortable';
}

function matchesFilter(image: MediaLibraryImage, filter: MediaFilter) {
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
}) {
  const params = new URLSearchParams();
  if (input.page && input.page > 1) params.set('page', String(input.page));
  if (input.query) params.set('query', input.query);
  if (input.filter && input.filter !== 'all') params.set('filter', input.filter);
  if (input.density && input.density !== 'comfortable') params.set('density', input.density);
  if (input.selected) params.set('selected', input.selected);
  const query = params.toString();
  return query.length ? `/content-media/library?${query}` : '/content-media/library';
}

function MediaReviewCard({ image }: { image: MediaLibraryImage }) {
  return (
    <div className="stack-row">
      <div className="media-library-review-shell">
        <div className="media-library-row-main">
          <div className="media-library-thumb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt={image.alt?.trim() || 'Media asset'} />
          </div>
          <div className="stack-row-copy">
            <strong>{image.alt?.trim() || 'Alt text missing'}</strong>
            <span>{formatAssetMeta(image)}</span>
            <small>{buildAutomationSummary(image)}</small>
            {image.reviewNotes ? <small>Review note: {image.reviewNotes}</small> : null}
            {image.duplicateWatch ? <small>{buildDuplicateSummary(image)}</small> : null}
          </div>
          <div className="stack-row-meta">
            <StatusBadge tone={toneForReviewStatus(image)}>
              {labelForReviewStatus(image)}
            </StatusBadge>
            <small>{image.uploadSource?.trim() || 'Source unknown'}</small>
          </div>
        </div>

        <form action={updateMediaReviewAction} className="studio-form-grid">
          <input type="hidden" name="imageId" value={image.id} />
          <input
            type="hidden"
            name="currentAutomation"
            value={JSON.stringify(image.automation ?? {})}
          />

          <label className="field">
            <span>Alt text</span>
            <input type="text" name="alt" defaultValue={image.alt ?? ''} />
          </label>
          <label className="field">
            <span>Category</span>
            <input type="text" name="category" defaultValue={image.category ?? ''} />
          </label>
          <label className="field">
            <span>Author</span>
            <input type="text" name="author" defaultValue={image.author ?? ''} />
          </label>
          <label className="field">
            <span>Review status</span>
            <select name="reviewStatus" defaultValue={image.reviewStatus ?? 'pending'}>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="needs-edit">needs-edit</option>
              <option value="duplicate-watch">duplicate-watch</option>
              <option value="archive-candidate">archive-candidate</option>
            </select>
          </label>
          <label className="field">
            <span>Hero approved</span>
            <input
              type="checkbox"
              name="reviewHeroApproved"
              defaultChecked={image.reviewHeroApproved}
            />
          </label>
          <label className="field">
            <span>Vertical approved</span>
            <input
              type="checkbox"
              name="reviewVerticalApproved"
              defaultChecked={image.reviewVerticalApproved}
            />
          </label>
          <label className="field field-span-full">
            <span>Review notes</span>
            <input type="text" name="reviewNotes" defaultValue={image.reviewNotes ?? ''} />
          </label>
          <div className="field-span-full inspector-actions">
            <FormSubmitButton pendingLabel="Saving...">Save review</FormSubmitButton>
          </div>
        </form>

        <div className="inspector-actions">
          {!image.isDeleted ? (
            <form action={archiveMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <FormSubmitButton className="control-secondary-link" pendingLabel="Archiving...">
                Archive asset
              </FormSubmitButton>
            </form>
          ) : (
            <form action={restoreMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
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

export default async function MediaLibraryPage({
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
  }>;
}) {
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
  const currentPage = Math.max(1, Number(feedback.page ?? '1') || 1);

  const workspace = await getMediaLibraryData({ page: currentPage }).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Content & Media / Library"
          title="Media library workspace"
          description="Media inventory is currently unavailable."
        />
        <EmptyState title="Gateway unavailable" description={workspace.message} />
      </div>
    );
  }

  const reviewQueue = [...workspace.images]
    .filter((image) => image.needsReview)
    .sort((left, right) => (left.createdAt < right.createdAt ? 1 : -1))
    .slice(0, REVIEW_QUEUE_LIMIT);
  const duplicateWatch = workspace.images
    .filter((image) => image.duplicateWatch)
    .slice(0, DUPLICATE_WATCH_LIMIT);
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

  return (
    <div className="workspace-page cp-media-page">
      <ControlPageHeader
        eyebrow="Content & Media / Library"
        title="Media library workspace"
        description="Operate assets as governed inventory with dense browsing, clear quality signals, and release-aware tooling."
        meta={`${workspace.summary.active} active assets | ${workspace.summary.needsReview} need review`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tour studio
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Homepage control
            </Link>
          </>
        }
      />

      {mediaFeedbackStatus && mediaFeedbackMessage ? (
        <p className={`form-alert form-alert-${mediaFeedbackStatus}`}>{mediaFeedbackMessage}</p>
      ) : null}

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

      <TableToolbar
        sticky
        leading={
          <form action="/content-media/library" className="cp-governance-toolbar-form">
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
              </select>
            </div>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Apply
            </button>
            <Link href="/content-media/library" className="control-secondary-link">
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
        <article className="workspace-panel">
          <ControlSectionHeader
            title={`Asset browser (${filteredAssets.length})`}
            description="Filter and scan assets quickly, then open one record in the inspector."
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.url} alt={image.alt?.trim() || 'Media asset'} />
                  </div>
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

        <aside className="workspace-panel cp-media-inspector-panel">
          <ControlSectionHeader
            title="Asset inspector"
            description="Quality posture, duplication state, and mapped usage references."
          />
          {inspectorAsset ? (
            <div className="cp-media-inspector-stack">
              <div className="media-library-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={inspectorAsset.url}
                  alt={inspectorAsset.alt?.trim() || 'Selected asset'}
                />
              </div>
              <div className="cp-governance-row-title">
                <strong>{inspectorAsset.alt?.trim() || inspectorAsset.id}</strong>
                <span>{formatAssetMeta(inspectorAsset)}</span>
                <span>{buildAutomationSummary(inspectorAsset)}</span>
              </div>
              <div className="cp-media-inspector-badges">
                <StatusBadge tone={toneForReviewStatus(inspectorAsset)}>
                  {labelForReviewStatus(inspectorAsset)}
                </StatusBadge>
                <StatusBadge tone={inspectorAsset.heroReady ? 'ready' : 'watch'}>
                  {inspectorAsset.heroReady ? 'hero-ready' : 'hero-watch'}
                </StatusBadge>
                <StatusBadge tone={inspectorAsset.verticalReady ? 'ready' : 'watch'}>
                  {inspectorAsset.verticalReady ? 'vertical-ready' : 'vertical-watch'}
                </StatusBadge>
              </div>
              <div>
                <strong className="cp-governance-note">Usage references</strong>
                {inspectorAsset.usageReferences.length ? (
                  <ul className="cp-media-usage-list">
                    {inspectorAsset.usageReferences.slice(0, 8).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="cp-governance-meta">No mapped usage references.</p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState title="No asset selected" description="Select an asset in the browser." />
          )}
        </aside>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <MediaUploadQueue />
        </article>
        <article className="workspace-panel">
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

      <section className="workspace-grid">
        <MediaLibraryReorderBoard
          key={`reorder-${activeAssets.length}-${activeAssets[0]?.id ?? 'empty'}`}
          assets={activeAssets}
          action={reorderMediaAssetsAction}
        />
        <MediaPickerParityModal assets={activeAssets} />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Review queue"
            description="Assets requiring content, quality, or policy decisions."
            actions={
              <StatusBadge tone={reviewQueue.length ? 'watch' : 'ready'}>
                {reviewQueue.length}
              </StatusBadge>
            }
          />
          <div className="stack-list">
            {reviewQueue.length ? (
              reviewQueue.map((image) => <MediaReviewCard key={image.id} image={image} />)
            ) : (
              <div className="stack-row">
                <div className="stack-row-copy">
                  <strong>No review queue right now</strong>
                  <span>Current page is clear.</span>
                </div>
              </div>
            )}
          </div>
        </article>

        <article className="workspace-panel">
          <ControlSectionHeader
            title="Duplicate watch"
            description="Exact/probable duplicate clusters requiring operator resolution."
            actions={
              <StatusBadge tone={duplicateWatch.length ? 'watch' : 'ready'}>
                {duplicateWatch.length}
              </StatusBadge>
            }
          />
          <div className="stack-list">
            {duplicateWatch.length ? (
              duplicateWatch.map((image) => (
                <div key={image.id} className="stack-row">
                  <div className="media-library-row-main">
                    <div className="media-library-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.url} alt={image.alt?.trim() || 'Media asset'} />
                    </div>
                    <div className="stack-row-copy">
                      <strong>{image.alt?.trim() || image.id}</strong>
                      <span>{buildDuplicateSummary(image)}</span>
                      <small>{buildAutomationSummary(image)}</small>
                    </div>
                    <div className="stack-row-meta">
                      <StatusBadge
                        tone={image.duplicateConfidence === 'exact' ? 'blocked' : 'watch'}
                      >
                        {image.duplicateConfidence === 'exact' ? 'Exact' : 'Probable'}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="stack-row">
                <div className="stack-row-copy">
                  <strong>No duplicate pressure</strong>
                  <span>The duplicate analysis pipeline is clear in this filter slice.</span>
                </div>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
