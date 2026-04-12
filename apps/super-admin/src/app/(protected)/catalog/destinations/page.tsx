import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getDestinationGovernanceData } from '@/lib/super-admin-control-data';

export default async function DestinationsPage() {
  const workspace = await getDestinationGovernanceData().catch((error) => {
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
            <span className="eyebrow">Catalog · Destinations</span>
            <h1>Destination governance</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to load
            destination ordering and homepage visibility posture.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · Destinations</span>
          <h1>Destination governance</h1>
        </div>
        <p className="workspace-copy">
          Keep discovery ordering and homepage visibility aligned. This route shows destination
          metadata alongside homepage ordering posture.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total destinations</span>
          <strong>{workspace.summary.total}</strong>
          <small>Destination records available across the catalog.</small>
        </article>
        <article className="metric-tile">
          <span>Ordered on homepage</span>
          <strong>{workspace.summary.ordered}</strong>
          <small>Destinations already included in the draft homepage order.</small>
        </article>
        <article className="metric-tile">
          <span>Visible on homepage</span>
          <strong>{workspace.summary.visible}</strong>
          <small>Destinations currently visible on the homepage surface.</small>
        </article>
        <article className="metric-tile">
          <span>Missing image</span>
          <strong>{workspace.summary.missingImage}</strong>
          <small>Discovery records without destination imagery.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Destination list</span>
            <h2>Ordering and visibility</h2>
          </div>
        </div>

        <div className="stack-list">
          {workspace.destinations.map((destination) => (
            <div key={destination.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>{destination.name}</strong>
                <span>
                  Order {destination.orderIndex ?? 0}
                  {destination.langKey ? ` · ${destination.langKey}` : ''}
                  {destination.tourCount ? ` · ${destination.tourCount}` : ''}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={workspace.visibleIds.has(destination.id) ? 'ready' : 'watch'}>
                  {workspace.visibleIds.has(destination.id) ? 'Visible' : 'Hidden'}
                </StatusBadge>
                <small>
                  {workspace.orderedIds.has(destination.id)
                    ? 'Included in homepage ordering'
                    : 'Not in homepage order'}
                </small>
              </div>
            </div>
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
      </section>
    </div>
  );
}
