import Link from 'next/link';

import {
  archiveMediaAssetAction,
  reorderMediaAssetsAction,
  restoreMediaAssetAction,
  updateMediaReviewAction,
} from '@/app/(protected)/content-media/library/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { MediaLibraryReorderBoard } from '@/components/workspace/media-library-reorder-board';
import { MediaPickerParityModal } from '@/components/workspace/media-picker-parity-modal';
import { MediaUploadQueue } from '@/components/workspace/media-upload-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { formatFileSize } from '@/lib/format-helpers';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

// Fix 3: named constants make the limits visible and easy to adjust
const REVIEW_QUEUE_LIMIT = 10;
const DUPLICATE_WATCH_LIMIT = 10;
const RECENT_ASSETS_LIMIT = 18;

type MediaLibraryWorkspace = Awaited<ReturnType<typeof getMediaLibraryData>>;
type MediaLibraryImage = MediaLibraryWorkspace['images'][number];

// Fix 6: use shared formatFileSize so small files never show "0 KB"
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

  return `${dimensions} · ${sizeLabel} · ${category} · ${aspect}`;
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

// Fix 7: show "+N more" instead of silently dropping warnings beyond the first two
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

  return notes.length ? notes.join(' · ') : 'No automation notes yet';
}

function buildDuplicateSummary(image: MediaLibraryImage) {
  if (!image.duplicateWatch) return 'No duplicate candidates.';

  const relatedIds = image.duplicateCandidateIds.length
    ? image.duplicateCandidateIds.join(', ')
    : image.duplicateOfId || 'None';

  return `${image.duplicateConfidence === 'exact' ? 'Exact match' : 'Probable match'} · Related asset ids: ${relatedIds}`;
}

function MediaThumb({ image }: { image: MediaLibraryImage }) {
  return (
    <div className="media-library-thumb">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} alt={image.alt?.trim() || 'Media library asset'} />
    </div>
  );
}

// Fix 16: FormSubmitButton (client component) provides pending state via useFormStatus
function MediaReviewCard({ image }: { image: MediaLibraryImage }) {
  return (
    <div className="stack-row">
      <div className="media-library-review-shell">
        <div className="media-library-row-main">
          <MediaThumb image={image} />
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
            <FormSubmitButton pendingLabel="Saving…">Save review</FormSubmitButton>
          </div>
        </form>

        <div className="inspector-actions">
          {!image.isDeleted ? (
            <form action={archiveMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <FormSubmitButton className="control-secondary-link" pendingLabel="Archiving…">
                Archive asset
              </FormSubmitButton>
            </form>
          ) : (
            <form action={restoreMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <FormSubmitButton className="control-secondary-link" pendingLabel="Restoring…">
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
  searchParams: Promise<{ mediaStatus?: string; mediaMessage?: string; page?: string }>;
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

  // Fix 2: wire page from the URL into the data fetch
  const currentPage = Math.max(1, Number(feedback.page ?? '1') || 1);

  const workspace = await getMediaLibraryData({ page: currentPage }).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Content & Media · Library</span>
            <h1>Shared media library</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect media
            inventory and quality posture.
          </p>
        </section>
      </div>
    );
  }

  // Fix 3: track totals before slicing so we can show "showing X of Y"
  const reviewQueueAll = [...workspace.images]
    .filter((image) => image.needsReview)
    .sort((left, right) => {
      if (left.duplicateWatch !== right.duplicateWatch) return left.duplicateWatch ? -1 : 1;
      if ((left.alt?.trim().length ?? 0) === 0 && (right.alt?.trim().length ?? 0) > 0) return -1;
      if ((right.alt?.trim().length ?? 0) === 0 && (left.alt?.trim().length ?? 0) > 0) return 1;
      return left.createdAt < right.createdAt ? 1 : -1;
    });
  const reviewQueueTotal = reviewQueueAll.length;
  const reviewQueue = reviewQueueAll.slice(0, REVIEW_QUEUE_LIMIT);

  const duplicateWatchAll = workspace.images.filter((image) => image.duplicateWatch);
  const duplicateWatchTotal = duplicateWatchAll.length;
  const duplicateWatch = duplicateWatchAll.slice(0, DUPLICATE_WATCH_LIMIT);

  // Fix 8: sort by createdAt descending so "recent" actually means recent
  const recentAssets = [...workspace.images]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, RECENT_ASSETS_LIMIT);

  const activeAssets = workspace.images.filter((image) => !image.isDeleted);

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Content & Media · Library</span>
          <h1>Shared media library</h1>
        </div>
        <p className="workspace-copy">
          Work the asset pipeline like a review queue: resolve duplicates, approve placements,
          tighten alt text, and keep hero inventory healthy before release packages move.
        </p>
      </section>

      {mediaFeedbackStatus && mediaFeedbackMessage ? (
        <p className={`form-alert form-alert-${mediaFeedbackStatus}`}>{mediaFeedbackMessage}</p>
      ) : null}

      {/* Fix 5: added Archived and In use tiles (10 total, 5 columns) */}
      <section
        className="metric-strip"
        style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
      >
        <article className="metric-tile">
          <span>Total assets</span>
          <strong>{workspace.summary.total}</strong>
          <small>All records in the gallery library.</small>
        </article>
        <article className="metric-tile">
          <span>Active assets</span>
          <strong>{workspace.summary.active}</strong>
          <small>Assets currently available for pickers and modules.</small>
        </article>
        <article className="metric-tile">
          <span>Archived</span>
          <strong>{workspace.summary.archived}</strong>
          <small>Assets soft-deleted from the active library.</small>
        </article>
        <article className="metric-tile">
          <span>In use</span>
          <strong>{workspace.summary.inUse}</strong>
          <small>Assets referenced on at least one active surface.</small>
        </article>
        <article className="metric-tile">
          <span>Needs review</span>
          <strong>{workspace.summary.needsReview}</strong>
          <small>Assets with missing copy, duplicate risk, or unresolved warnings.</small>
        </article>
        <article className="metric-tile">
          <span>Missing alt text</span>
          <strong>{workspace.summary.missingAlt}</strong>
          <small>Assets that still need accessibility copy.</small>
        </article>
        <article className="metric-tile">
          <span>Hero-ready</span>
          <strong>{workspace.summary.heroReady}</strong>
          <small>Assets automatically suitable for hero placement.</small>
        </article>
        <article className="metric-tile">
          <span>Vertical-ready</span>
          <strong>{workspace.summary.verticalReady}</strong>
          <small>Assets fit for reels and mobile-first modules.</small>
        </article>
        <article className="metric-tile">
          <span>Duplicate watch</span>
          <strong>{workspace.summary.duplicates}</strong>
          <small>Assets flagged by exact or perceptual duplicate analysis.</small>
        </article>
        <article className="metric-tile">
          <span>Quality watch</span>
          <strong>{workspace.summary.qualityWatch}</strong>
          <small>Assets that still need a human quality decision.</small>
        </article>
      </section>

      {/* Fix 2: pagination controls shown when there are multiple pages */}
      {currentPage > 1 || workspace.pagination.hasMore ? (
        <div className="inspector-actions">
          {currentPage > 1 ? (
            <Link
              href={`/content-media/library?page=${currentPage - 1}`}
              className="control-secondary-link"
            >
              ← Previous page
            </Link>
          ) : null}
          <span className="inspector-label">Page {currentPage}</span>
          {workspace.pagination.hasMore ? (
            <Link
              href={`/content-media/library?page=${currentPage + 1}`}
              className="control-secondary-link"
            >
              Next page →
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Fix 4: render usageGraph that was previously computed but never shown */}
      {workspace.usageGraph.length > 0 ? (
        <section className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Surface usage</span>
              <h2>Assets in use by placement</h2>
            </div>
            <StatusBadge tone="audit">{workspace.summary.inUse} in use</StatusBadge>
          </div>
          <div className="stack-list">
            {workspace.usageGraph.slice(0, 8).map(({ surface, count }) => (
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
        </section>
      ) : null}

      <section className="workspace-panel">
        <MediaUploadQueue />
      </section>

      <section className="workspace-grid">
        {/* Fix 11: key derived from asset list so stale client state resets on revalidation */}
        <MediaLibraryReorderBoard
          key={`reorder-${activeAssets.length}-${activeAssets[0]?.id ?? 'empty'}`}
          assets={activeAssets}
          action={reorderMediaAssetsAction}
        />
        <MediaPickerParityModal assets={activeAssets} />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Review queue</span>
              <h2>Assets that need a human decision</h2>
            </div>
            <StatusBadge tone={reviewQueue.length ? 'watch' : 'ready'}>
              {reviewQueueTotal} in queue
            </StatusBadge>
          </div>

          {/* Fix 3: surface count when list is truncated */}
          {reviewQueueTotal > REVIEW_QUEUE_LIMIT ? (
            <p className="inspector-copy">
              Showing top {REVIEW_QUEUE_LIMIT} of {reviewQueueTotal}. Resolve these to surface the
              next batch.
            </p>
          ) : null}

          <div className="stack-list">
            {reviewQueue.length ? (
              reviewQueue.map((image) => <MediaReviewCard key={image.id} image={image} />)
            ) : (
              <div className="stack-row">
                <div className="stack-row-copy">
                  <strong>No review queue right now</strong>
                  <span>
                    Alt text, duplicate checks, and quality signals are currently in a healthy
                    state.
                  </span>
                </div>
              </div>
            )}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Duplicate watch</span>
              <h2>Similarity clusters to resolve</h2>
            </div>
            <StatusBadge tone={duplicateWatch.length ? 'watch' : 'ready'}>
              {duplicateWatchTotal} flagged
            </StatusBadge>
          </div>

          {/* Fix 3: surface count when list is truncated */}
          {duplicateWatchTotal > DUPLICATE_WATCH_LIMIT ? (
            <p className="inspector-copy">
              Showing top {DUPLICATE_WATCH_LIMIT} of {duplicateWatchTotal} flagged assets.
            </p>
          ) : null}

          <div className="stack-list">
            {duplicateWatch.length ? (
              duplicateWatch.map((image) => (
                <div key={image.id} className="stack-row">
                  <div className="media-library-row-main">
                    <MediaThumb image={image} />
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
                  <span>
                    The duplicate analysis pipeline is clear across the current library view.
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="inspector-actions">
            <Link href="/catalog/tours" className="control-primary-link">
              Open tour studios
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Open homepage control
            </Link>
          </div>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Library inventory</span>
            <h2>Recent assets and automation posture</h2>
          </div>
          <StatusBadge tone="audit">{workspace.categories.length} categories</StatusBadge>
        </div>

        {/* Fix 3: explain what "recent" means and how to see more */}
        <p className="inspector-copy">
          Showing the {Math.min(RECENT_ASSETS_LIMIT, recentAssets.length)} most recently added
          assets.
          {workspace.summary.active > RECENT_ASSETS_LIMIT
            ? ` Use the page controls above to browse the full library of ${workspace.summary.active} active assets.`
            : null}
        </p>

        <div className="stack-list">
          {/* Fix 17: empty state when the library has no assets yet */}
          {recentAssets.length === 0 ? (
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>No assets in the library yet</strong>
                <span>Upload your first media assets using the upload queue above.</span>
              </div>
            </div>
          ) : (
            recentAssets.map((image) => (
              <div key={image.id} className="stack-row">
                <div className="media-library-row-main">
                  <MediaThumb image={image} />
                  <div className="stack-row-copy">
                    <strong>{image.alt?.trim() || 'Alt text missing'}</strong>
                    <span>{formatAssetMeta(image)}</span>
                    <small>{buildAutomationSummary(image)}</small>
                  </div>
                  <div className="stack-row-meta">
                    <StatusBadge tone={toneForReviewStatus(image)}>
                      {labelForReviewStatus(image)}
                    </StatusBadge>
                    <small>{image.uploadSource?.trim() || 'Source unknown'}</small>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
