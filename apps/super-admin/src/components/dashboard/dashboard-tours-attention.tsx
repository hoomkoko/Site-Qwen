import Link from 'next/link';

import { EmptyState, ErrorState } from '@/components/workspace/control-plane-primitives';
import type { SuperAdminTourRecord } from '@/lib/super-admin-data';

export function DashboardToursAttention({
  tours,
  error,
}: {
  tours: SuperAdminTourRecord[];
  error?: boolean;
}) {
  if (error) {
    return (
      <section className="ds-tours-attention" aria-label="Tours needing attention">
        <div className="ds-section-header">
          <h2>Tours needing attention</h2>
          <Link href="/tours" className="panel-link">
            Open tours table
          </Link>
        </div>
        <ErrorState
          title="Tours unavailable"
          description="Tour health data could not be loaded."
          actions={
            <Link href="/dashboard?range=7d" className="control-secondary-link">
              Retry
            </Link>
          }
        />
      </section>
    );
  }

  if (tours.length === 0) {
    return (
      <section className="ds-tours-attention" aria-label="Tours needing attention">
        <div className="ds-section-header">
          <h2>Tours needing attention</h2>
          <Link href="/tours" className="panel-link">
            Open tours table
          </Link>
        </div>
        <EmptyState title="No tours need attention" description="Catalog readiness is healthy." />
      </section>
    );
  }

  return (
    <section className="ds-tours-attention" aria-label="Tours needing attention">
      <div className="ds-section-header">
        <h2>Tours needing attention ({tours.length})</h2>
        <Link href="/tours" className="panel-link">
          Open tours table
        </Link>
      </div>
      <div className="data-table-wrapper">
        <table className="data-table ds-tours-attention-table" aria-label="Tours needing attention">
          <caption className="sr-only">Tours needing attention table</caption>
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col" style={{ width: 68 }}>
                Status
              </th>
              <th scope="col" style={{ width: 110 }}>
                Readiness
              </th>
              <th scope="col" style={{ width: 120 }}>
                Media health
              </th>
              <th scope="col" style={{ width: 96 }}>
                Edited by
              </th>
              <th scope="col" style={{ width: 96 }}>
                Published
              </th>
              <th scope="col" style={{ width: 120 }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {tours.map((tour) => (
              <tr key={tour.id}>
                <td>
                  <div>
                    <strong>{tour.title}</strong>
                    {tour.missingIndicators.length > 0 && (
                      <span className="ds-table-meta">
                        Missing: {tour.missingIndicators.slice(0, 2).join(', ')}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <span className="ds-table-meta">{tour.statusLabel}</span>
                </td>
                <td>
                  <span
                    className={`ds-readiness-score ${tour.readinessScore < 60 ? 'ds-readiness-low' : tour.readinessScore < 80 ? 'ds-readiness-mid' : 'ds-readiness-ok'}`}
                  >
                    {tour.readinessScore}%
                  </span>
                </td>
                <td>
                  <span
                    className={`ds-media-pill ${tour.mediaHealth === 'issue' ? 'ds-media-pill-issue' : tour.mediaHealth === 'warning' ? 'ds-media-pill-warn' : 'ds-media-pill-ok'}`}
                  >
                    {tour.mediaHealthHint}
                  </span>
                </td>
                <td>
                  <span className="ds-table-meta">{tour.ownerLabel}</span>
                </td>
                <td>
                  <span className="ds-table-meta">
                    {tour.lastPublishedLabel ?? 'Not published'}
                  </span>
                </td>
                <td>
                  <div className="s2d-inline-actions s2d-inline-actions-start">
                    <Link href={`/tours/${tour.id}`} className="control-secondary-link">
                      Studio
                    </Link>
                    <Link href={`/tours/${tour.id}?preview=1`} className="control-secondary-link">
                      Preview
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
