import {
  ControlPageHeader,
  MetricBlock,
  ControlMetricStrip,
} from '@/components/workspace/control-plane-primitives';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getReviewsWorkspace } from '@/lib/super-admin-control-data';
import { ReviewsQueue } from '@/components/workspace/reviews-queue';

export const metadata = {
  title: 'Reviews — SeaLand OS',
};

interface PageProps {
  searchParams: Promise<{
    status?: string;
    tourId?: string;
    page?: string;
    q?: string;
    lowScore?: string;
  }>;
}

export default async function ReviewsPage({ searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('reviews');

  const params = await searchParams;
  const status = params.status ?? 'all';
  const tourId = params.tourId ?? 'all';
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const q = params.q ?? '';
  const lowScore = params.lowScore === 'true';

  const workspace = await getReviewsWorkspace({ status, tourId, page, q, lowScore });

  return (
    <div className="rv-page">
      <ControlPageHeader
        eyebrow="Moderation"
        title="Reviews"
        description="Approve, reject, or hide customer reviews. Reply on behalf of SeaLand. Feature top reviews on the homepage."
        meta={
          workspace.counts.pending > 0
            ? `${workspace.counts.pending} pending review${workspace.counts.pending !== 1 ? 's' : ''} awaiting moderation`
            : 'Queue is clear'
        }
      />

      <ControlMetricStrip>
        <MetricBlock
          label="Pending"
          value={workspace.counts.pending}
          tone={workspace.counts.pending > 0 ? 'warning' : 'success'}
        />
        <MetricBlock label="Approved" value={workspace.counts.approved} />
        <MetricBlock label="Rejected" value={workspace.counts.rejected} />
        <MetricBlock label="Hidden" value={workspace.counts.hidden} />
        <MetricBlock label="Verified bookings" value={workspace.counts.verified} />
        <MetricBlock
          label="Low score (< 4)"
          value={workspace.counts.lowScore}
          tone={workspace.counts.lowScore > 0 ? 'warning' : 'default'}
        />
      </ControlMetricStrip>

      <ReviewsQueue reviews={workspace.reviews} totalPending={workspace.counts.pending} />
    </div>
  );
}
