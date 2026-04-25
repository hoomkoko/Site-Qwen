import {
  ControlPageHeader,
  EmptyState,
  MetricBlock,
  ControlMetricStrip,
} from '@/components/ui/control-plane-primitives';
import Link from 'next/link';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getReviewsWorkspace } from '@/lib/super-admin-control-data';
import { ReviewsQueue } from '@/components/feature/reviews/reviews-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';

export const metadata = {
  title: 'Reviews — SeaLand OS',
};

interface PageProps {
  searchParams: Promise<{
    view?: string;
    status?: string;
    tourId?: string;
    page?: string;
    q?: string;
    lowScore?: string;
  }>;
}

const REVIEW_SAVED_VIEWS = [
  { id: 'all', label: 'All', params: { status: 'all' } },
  { id: 'pending', label: 'Pending', params: { status: 'pending' } },
  { id: 'low-score', label: 'Low score', params: { status: 'all', lowScore: 'true' } },
  { id: 'approved', label: 'Approved', params: { status: 'approved' } },
  { id: 'hidden', label: 'Hidden', params: { status: 'hidden' } },
] as const;

async function loadReviewsWorkspace(params: {
  status: string;
  tourId: string;
  page: number;
  q: string;
  lowScore: boolean;
}) {
  try {
    return await getReviewsWorkspace(params);
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    console.error('Reviews workspace failed to load', error);
    return new AdminGatewayError('Reviews failed to load. Please try again.', 500);
  }
}

export default async function ReviewsPage({ searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('reviews');

  const params = await searchParams;
  const hasExplicitScope = Boolean(
    params.view || params.status || params.tourId || params.page || params.q || params.lowScore
  );
  let activeView = params.view ?? 'pending';
  let preset = REVIEW_SAVED_VIEWS.find((view) => view.id === activeView);
  const presetLowScore = preset && 'lowScore' in preset.params ? preset.params.lowScore : undefined;
  let status = params.status ?? preset?.params.status ?? 'all';
  const tourId = params.tourId ?? 'all';
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const q = params.q ?? '';
  const lowScore = (params.lowScore ?? presetLowScore) === 'true';

  let workspace = await loadReviewsWorkspace({ status, tourId, page, q, lowScore });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="rv-page">
        <ControlPageHeader
          eyebrow="Moderation"
          title="Reviews"
          description="Review moderation is currently unavailable."
          meta="Gateway error"
        />
        <EmptyState title="Reviews unavailable" description={workspace.message} />
      </div>
    );
  }

  if (
    !hasExplicitScope &&
    status === 'pending' &&
    workspace.reviews.length === 0 &&
    workspace.counts.total > 0
  ) {
    activeView = 'all';
    preset = REVIEW_SAVED_VIEWS.find((view) => view.id === activeView);
    status = 'all';
    workspace = await loadReviewsWorkspace({ status, tourId, page, q, lowScore });

    if (workspace instanceof AdminGatewayError) {
      return (
        <div className="rv-page">
          <ControlPageHeader
            eyebrow="Moderation"
            title="Reviews"
            description="Review moderation is currently unavailable."
            meta="Gateway error"
          />
          <EmptyState title="Reviews unavailable" description={workspace.message} />
        </div>
      );
    }
  }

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
        actions={
          <div className="inspector-actions">
            {REVIEW_SAVED_VIEWS.map((view) => {
              const lowScoreParam = 'lowScore' in view.params ? view.params.lowScore : undefined;
              return (
                <Link
                  key={view.id}
                  href={`/reviews?${new URLSearchParams({
                    view: view.id,
                    status: view.params.status,
                    ...(lowScoreParam ? { lowScore: lowScoreParam } : {}),
                  }).toString()}`}
                  className="control-secondary-link"
                >
                  {view.label}
                </Link>
              );
            })}
          </div>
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

      <ReviewsQueue
        reviews={workspace.reviews}
        totalPending={workspace.counts.pending}
        initialStatusFilter={status}
        initialQuery={q}
        activeViewLabel={preset?.label ?? 'Custom'}
      />
    </div>
  );
}
