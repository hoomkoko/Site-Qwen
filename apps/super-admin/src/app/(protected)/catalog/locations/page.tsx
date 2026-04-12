import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getLocationGovernanceData } from '@/lib/super-admin-control-data';

function formatCoordinates(latitude?: number | null, longitude?: number | null) {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return 'Coordinates missing';
  }

  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export default async function LocationsPage() {
  const workspace = await getLocationGovernanceData().catch((error) => {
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
            <span className="eyebrow">Catalog · Locations</span>
            <h1>Location and meeting data</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to load pickup and
            meeting-point master data.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · Locations</span>
          <h1>Location and meeting data</h1>
        </div>
        <p className="workspace-copy">
          Keep pickup and meeting metadata publish-safe. Coordinates, timezone, and assignment
          coverage are surfaced here.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total locations</span>
          <strong>{workspace.summary.total}</strong>
          <small>Catalog locations available for tour mapping.</small>
        </article>
        <article className="metric-tile">
          <span>Missing coordinates</span>
          <strong>{workspace.summary.missingCoordinates}</strong>
          <small>Locations that cannot support map-level previews yet.</small>
        </article>
        <article className="metric-tile">
          <span>Missing timezone</span>
          <strong>{workspace.summary.missingTimezone}</strong>
          <small>Locations without explicit timezone metadata.</small>
        </article>
        <article className="metric-tile">
          <span>Unassigned tours</span>
          <strong>{workspace.summary.unassignedTours}</strong>
          <small>Tours still missing location assignment.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Master data</span>
            <h2>Location coverage</h2>
          </div>
        </div>

        <div className="stack-list">
          {workspace.locations.map((location) => (
            <div key={location.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>{location.name}</strong>
                <span>
                  {location.country || 'Country missing'} ·{' '}
                  {location.timezone || 'Timezone missing'}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge
                  tone={
                    typeof location.latitude === 'number' && typeof location.longitude === 'number'
                      ? 'ready'
                      : 'watch'
                  }
                >
                  {location._count?.tours ?? 0} tours
                </StatusBadge>
                <small>{formatCoordinates(location.latitude, location.longitude)}</small>
              </div>
            </div>
          ))}
        </div>

        <div className="inspector-actions">
          <Link href="/catalog/tours" className="control-primary-link">
            Open tour studios
          </Link>
          <Link href="/catalog/options" className="control-secondary-link">
            Open options
          </Link>
        </div>
      </section>
    </div>
  );
}
