import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlDataTable,
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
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
        <ControlPageHeader
          eyebrow="Content & Media / Reviews"
          title="Review moderation"
          description="Review inventory and moderation workflow are currently unavailable."
        />
        <ErrorState title="Reviews unavailable" description={workspace.message} />
      </div>
    );
  }

  const counts = workspace.counts;

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Content & Media / Reviews"
        title="Review moderation"
        description="Moderation and social-proof readiness are tracked as governed operational records."
        meta={`${workspace.reviews.length} review rows loaded`}
        actions={
          <>
            <Link href="/content-media/library" className="control-secondary-link">
              Media library
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Homepage control
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total reviews"
          value={counts.total ?? 0}
          support="Moderation inventory size"
          tone="info"
        />
        <MetricBlock
          label="Pending moderation"
          value={counts.pending ?? 0}
          support="Needs operator decision"
          tone={counts.pending ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Approved"
          value={counts.approved ?? 0}
          support="Can be merchandised"
          tone="success"
        />
        <MetricBlock
          label="Verified bookings"
          value={counts.verified ?? 0}
          support="Trust-grade reviews"
          tone="default"
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Moderation queue"
          description="Latest review records with moderation status and trust context."
        />
        <ControlDataTable caption="Review moderation table">
          <thead>
            <tr>
              <th>Review</th>
              <th>Tour</th>
              <th>Rating</th>
              <th>Status</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {workspace.reviews.slice(0, 40).map((review) => (
              <tr key={review.id}>
                <td>
                  <div className="cp-governance-row-title">
                    <strong>{review.title?.trim() || 'Review item'}</strong>
                    <span>{review.user?.name?.trim() || 'Traveler'}</span>
                  </div>
                </td>
                <td>
                  <span className="cp-governance-note">
                    {review.tour?.title?.trim() || 'Tour unknown'}
                  </span>
                </td>
                <td>
                  <span className="cp-governance-note">{formatRating(review.overallRating)}</span>
                </td>
                <td>
                  <StatusBadge tone={toneForReview(review.moderationState)}>
                    {review.moderationState || 'unknown'}
                  </StatusBadge>
                </td>
                <td>
                  <span className="cp-governance-note">
                    {review.sourceLabel || 'Review'} | {review.photoCount ?? 0} photos
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </ControlDataTable>
      </section>
    </div>
  );
}
