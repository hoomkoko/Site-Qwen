import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getCollectionsWorkspaceData, summarizeTourSet } from '@/lib/super-admin-control-data';

export default async function CollectionsPage() {
  const workspace = await getCollectionsWorkspaceData().catch((error) => {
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
            <span className="eyebrow">Merchandising · Collections</span>
            <h1>Curated collections</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to view collection
            posture and merchandising cohorts.
          </p>
        </section>
      </div>
    );
  }

  const featuredSummary = summarizeTourSet(workspace.featuredTours);

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Merchandising · Collections</span>
          <h1>Curated collections</h1>
        </div>
        <p className="workspace-copy">
          Collections now expose featured inventory, demand-led cohorts, quality leaders, and
          blocker watchlists for release-safe merchandising.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Featured tours</span>
          <strong>{workspace.featuredTours.length}</strong>
          <small>Tours currently selected in homepage draft collections.</small>
        </article>
        <article className="metric-tile">
          <span>Featured readiness</span>
          <strong>{featuredSummary.averageReadiness}%</strong>
          <small>Average readiness score across featured tour picks.</small>
        </article>
        <article className="metric-tile">
          <span>Featured reviews</span>
          <strong>{workspace.featuredReviewCount}</strong>
          <small>Social-proof items currently assigned to homepage draft.</small>
        </article>
        <article className="metric-tile">
          <span>Watchlist tours</span>
          <strong>{workspace.watchlist.length}</strong>
          <small>QA-blocked records that should stay out of collections.</small>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Featured now</span>
              <h2>Homepage collection lineup</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.featuredTours.map((tour) => (
              <div key={tour.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{tour.title}</strong>
                  <span>
                    {tour.city} · {tour.category} · {tour.priceBand}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={tour.lifecycle}>{tour.lifecycle}</StatusBadge>
                  <small>{tour.readinessScore}% readiness</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Demand-led cohort</span>
              <h2>High demand tours</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.highDemand.map((tour) => (
              <div key={tour.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{tour.title}</strong>
                  <span>
                    {tour.bookingsCount} bookings · {tour.wishlistCount} wishlist
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone="ready">Demand</StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Quality + risk</span>
              <h2>High quality and blocked records</h2>
            </div>
          </div>

          <ul className="support-list">
            {workspace.highQuality.map((tour) => (
              <li key={tour.id}>
                {tour.title} · {tour.readinessScore}% quality score
              </li>
            ))}
          </ul>

          <div className="pill-row">
            {workspace.watchlist.map((tour) => (
              <span key={tour.id} className="filter-pill">
                {tour.title}
              </span>
            ))}
          </div>

          <div className="inspector-actions">
            <Link href="/merchandising/homepage" className="control-primary-link">
              Open homepage control
            </Link>
            <Link href="/catalog/tours" className="control-secondary-link">
              Open tours
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
