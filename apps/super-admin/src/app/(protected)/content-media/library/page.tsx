import Link from 'next/link';

import {
  archiveMediaAssetAction,
  reorderMediaLibraryAction,
  restoreMediaAssetAction,
  updateMediaReviewAction,
} from '@/app/(protected)/content-media/library/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { MediaLibraryReorderBoard } from '@/components/workspace/media-library-reorder-board';
import { MediaUploadQueue } from '@/components/workspace/media-upload-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

type MediaLibraryWorkspace = Awaited<ReturnType<typeof getMediaLibraryData>>;
type MediaLibraryImage = MediaLibraryWorkspace['images'][number];

function formatAssetMeta(image: MediaLibraryImage) {
  const dimensions =
    typeof image.width === 'number' && typeof image.height === 'number'
      ? `${image.width}x${image.height}`
      : 'Size unknown';
  const sizeLabel =
    typeof image.fileSize === 'number' && image.fileSize > 0
      ? `${Math.round(image.fileSize / 1024)} KB`
      : 'Weight unknown';
  const category = image.category?.trim() || 'Uncategorized';
  const aspect = image.aspectLabel?.trim() || image.dominantOrientation?.trim() || 'Unclassified';

  return `${dimensions} · ${sizeLabel} · ${category} · ${aspect}`;
}

function toneForReviewStatus(image: MediaLibraryImage) {
  if (image.isDeleted) {
    return 'blocked';
  }

  if (image.reviewStatus === 'approved') {
    return 'ready';
  }

  if (image.reviewStatus === 'archive-candidate') {
    return 'blocked';
  }

  return image.needsReview ? 'watch' : 'ready';
}

function labelForReviewStatus(image: MediaLibraryImage) {
  if (image.isDeleted) {
    return 'Archived';
  }

  if (image.reviewStatus === 'approved') {
    return 'Approved';
  }

  if (image.reviewStatus === 'needs-edit') {
    return 'Needs edit';
  }

  if (image.reviewStatus === 'duplicate-watch') {
    return 'Duplicate watch';
  }

  if (image.reviewStatus === 'archive-candidate') {
    return 'Archive candidate';
  }

  return image.needsReview ? 'Review pending' : 'Stable';
}

function buildAutomationSummary(image: MediaLibraryImage) {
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
    image.automationWarnings.length ? image.automationWarnings.slice(0, 2).join(', ') : null,
  ].filter((value): value is string => Boolean(value));

  return notes.length ? notes.join(' · ') : 'No automation notes yet';
}

function buildDuplicateSummary(image: MediaLibraryImage) {
  if (!image.duplicateWatch) {
    return 'No duplicate candidates.';
  }

  const relatedIds = image.duplicateCandidateIds.length
    ? image.duplicateCandidateIds.join(', ')
    : image.duplicateOfId || 'None';

  return `${image.duplicateConfidence === 'exact' ? 'Exact match' : 'Probable match'} · Related asset ids: ${relatedIds}`;
}

function MediaThumb({ image }: { image: MediaLibraryImage }) {
  return (
    <div
      style={{
        width: 120,
        height: 84,
        borderRadius: 18,
        overflow: 'hidden',
        background: '#f2f1e8',
        flexShrink: 0,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.url}
        alt={image.alt?.trim() || 'Media library asset'}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  );
}

function MediaReviewCard({ image }: { image: MediaLibraryImage }) {
  return (
    <div key={image.id} className="stack-row">
      <div style={{ display: 'grid', gap: '1rem', width: '100%' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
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
            <button type="submit" className="control-primary-link">
              Save review
            </button>
          </div>
        </form>

        <div className="inspector-actions">
          {!image.isDeleted ? (
            <form action={archiveMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <button type="submit" className="control-secondary-link">
                Archive asset
              </button>
            </form>
          ) : (
            <form action={restoreMediaAssetAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <button type="submit" className="control-secondary-link">
                Restore asset
              </button>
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
  searchParams: Promise<{ mediaStatus?: string; mediaMessage?: string }>;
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

  const workspace = await getMediaLibraryData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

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

  const reviewQueue = [...workspace.images]
    .filter((image) => image.needsReview)
    .sort((left, right) => {
      if (left.duplicateWatch !== right.duplicateWatch) {
        return left.duplicateWatch ? -1 : 1;
      }

      if ((left.alt?.trim().length ?? 0) === 0 && (right.alt?.trim().length ?? 0) > 0) {
        return -1;
      }

      if ((right.alt?.trim().length ?? 0) === 0 && (left.alt?.trim().length ?? 0) > 0) {
        return 1;
      }

      return left.createdAt < right.createdAt ? 1 : -1;
    })
    .slice(0, 10);
  const duplicateWatch = workspace.images.filter((image) => image.duplicateWatch).slice(0, 10);
  const recentAssets = workspace.images.slice(0, 18);
  const reorderCandidates = workspace.images.filter((image) => !image.isDeleted).slice(0, 14);
  const usageGraph = workspace.usageGraph.slice(0, 6);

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

      <section className="metric-strip">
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
        <article className="metric-tile">
          <span>In use</span>
          <strong>{workspace.summary.inUse}</strong>
          <small>Active assets currently referenced across storefront surfaces.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <MediaUploadQueue />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Review queue</span>
              <h2>Assets that need a human decision</h2>
            </div>
            <StatusBadge tone={reviewQueue.length ? 'watch' : 'ready'}>
              {reviewQueue.length} in queue
            </StatusBadge>
          </div>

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
              {duplicateWatch.length} flagged
            </StatusBadge>
          </div>

          <div className="stack-list">
            {duplicateWatch.length ? (
              duplicateWatch.map((image) => (
                <div key={image.id} className="stack-row">
                  <div
                    style={{
                      display: 'flex',
                      gap: '1rem',
                      alignItems: 'flex-start',
                      width: '100%',
                    }}
                  >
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

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Picker parity</span>
              <h2>Order and usage consistency</h2>
            </div>
            <StatusBadge tone={reorderCandidates.length ? 'watch' : 'ready'}>
              {reorderCandidates.length} reorder targets
            </StatusBadge>
          </div>

          <MediaLibraryReorderBoard
            assets={reorderCandidates}
            onSaveOrder={reorderMediaLibraryAction}
          />
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Usage graph</span>
              <h2>Where assets are currently consumed</h2>
            </div>
            <StatusBadge tone={usageGraph.length ? 'audit' : 'ready'}>
              {usageGraph.length} surfaces
            </StatusBadge>
          </div>

          <div className="stack-list">
            {usageGraph.length ? (
              usageGraph.map((entry) => (
                <div key={entry.surface} className="stack-row">
                  <div className="stack-row-copy">
                    <strong>{entry.surface}</strong>
                    <span>{entry.count} asset(s)</span>
                  </div>
                  <div className="stack-row-meta">
                    <StatusBadge tone={entry.count > 6 ? 'watch' : 'audit'}>
                      {entry.count}
                    </StatusBadge>
                  </div>
                </div>
              ))
            ) : (
              <div className="stack-row">
                <div className="stack-row-copy">
                  <strong>No usage telemetry yet</strong>
                  <span>
                    Assets are currently not linked to tours, posts, or homepage hero slots.
                  </span>
                </div>
              </div>
            )}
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

        <div className="stack-list">
          {recentAssets.map((image) => (
            <div key={image.id} className="stack-row">
              <div
                style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', width: '100%' }}
              >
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
          ))}
        </div>
      </section>
    </div>
  );
}
