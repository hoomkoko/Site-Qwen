import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getReviewsGovernanceData } from '@/lib/super-admin-control-data';

function toneForReview(state?: string) {
  if (state === 'approved') return 'ready';
  if (state === 'pending') return 'watch';
  return 'blocked';
}

function formatRating(value?: number | null) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'No rating';
  }

  return `${value.toFixed(1)} / 5`;
}

export default async function ContentReviewsPage() {
  const workspace = await getReviewsGovernanceData().catch((error) => {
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
            <span className="eyebrow">Content & Media · Reviews</span>
            <h1>Review curation</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect
            moderation posture and social-proof inventory.
          </p>
        </section>
      </div>
    );
  }

  const counts = workspace.counts;

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Content & Media · Reviews</span>
          <h1>Review curation</h1>
        </div>
        <p className="workspace-copy">
          Review moderation and social-proof quality now run from super-admin with approval status,
          verification signals, and featured-readiness context.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total reviews</span>
          <strong>{counts.total ?? 0}</strong>
          <small>All review records in the moderation inventory.</small>
        </article>
        <article className="metric-tile">
          <span>Pending moderation</span>
          <strong>{counts.pending ?? 0}</strong>
          <small>Reviews waiting for a moderation decision.</small>
        </article>
        <article className="metric-tile">
          <span>Approved</span>
          <strong>{counts.approved ?? 0}</strong>
          <small>Approved reviews available for merchandising use.</small>
        </article>
        <article className="metric-tile">
          <span>Verified bookings</span>
          <strong>{counts.verified ?? 0}</strong>
          <small>Trust-grade reviews tied to booking records.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Moderation queue</span>
            <h2>Latest review inventory</h2>
          </div>
          <Link href="/merchandising/homepage" className="panel-link">
            Open homepage control
          </Link>
        </div>

        <div className="stack-list">
          {workspace.reviews.slice(0, 30).map((review) => (
            <div key={review.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>
                  {review.title?.trim() || review.tour?.title?.trim() || 'Review item'}
                </strong>
                <span>
                  {review.user?.name?.trim() || 'Traveler'} ·{' '}
                  {review.tour?.title?.trim() || 'Tour unknown'} ·{' '}
                  {formatRating(review.overallRating)}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={toneForReview(review.moderationState)}>
                  {review.moderationState || 'unknown'}
                </StatusBadge>
                <small>
                  {review.sourceLabel || 'Review'} · {review.photoCount ?? 0} photos
                </small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
