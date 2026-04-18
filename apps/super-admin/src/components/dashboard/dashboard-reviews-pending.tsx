import Link from 'next/link';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';

export interface PendingReviewRow {
  id: string;
  reviewerName: string;
  tourTitle: string;
  hasMedia: boolean;
  ageLabel: string;
}

export function DashboardReviewsPending({ reviews }: { reviews: PendingReviewRow[] }) {
  if (reviews.length === 0) {
    return (
      <section className="ds-reviews-pending" aria-label="Reviews pending approval">
        <div className="ds-section-header">
          <h2>Reviews pending approval</h2>
          <Link href="/reviews" className="panel-link">
            Open moderation queue
          </Link>
        </div>
        <p className="ds-section-empty">Review moderation queue is clear.</p>
      </section>
    );
  }

  return (
    <section className="ds-reviews-pending" aria-label="Reviews pending approval">
      <div className="ds-section-header">
        <h2>Reviews pending ({reviews.length})</h2>
        <Link href="/reviews" className="panel-link">
          Open moderation queue
        </Link>
      </div>
      <div className="data-table-wrapper">
        <table className="data-table ds-reviews-table" aria-label="Pending review approvals">
          <caption className="sr-only">Pending review approvals table</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 120 }}>
                Reviewer
              </th>
              <th scope="col">Tour</th>
              <th scope="col" style={{ width: 80 }}>
                Media
              </th>
              <th scope="col" style={{ width: 70 }}>
                Age
              </th>
              <th scope="col" style={{ width: 120 }}>
                Status
              </th>
              <th scope="col" style={{ width: 80 }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {reviews.slice(0, 10).map((review) => (
              <tr key={review.id}>
                <td>
                  <strong>{review.reviewerName}</strong>
                </td>
                <td>
                  <span className="ds-table-title">{review.tourTitle}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{review.hasMedia ? 'Yes' : 'No'}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{review.ageLabel}</span>
                </td>
                <td>
                  <SeverityBadge severity={review.hasMedia ? 'warning' : 'info'}>
                    {review.hasMedia ? 'Media pending' : 'Pending'}
                  </SeverityBadge>
                </td>
                <td>
                  <Link href="/reviews" className="control-secondary-link">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
