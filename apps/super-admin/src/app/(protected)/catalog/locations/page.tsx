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
        <ControlPageHeader
          eyebrow="Catalog / Locations"
          title="Location governance"
          description="Location and meeting-point inventory is currently unavailable."
        />
        <ErrorState title="Location data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Locations"
        title="Location governance"
        description="Validate coordinate completeness, timezone posture, and location assignment coverage."
        meta={`${workspace.locations.length} location records`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tours workspace
            </Link>
            <Link href="/catalog/options" className="control-secondary-link">
              Options workspace
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total locations"
          value={workspace.summary.total}
          support="Master data rows"
          tone="info"
        />
        <MetricBlock
          label="Missing coordinates"
          value={workspace.summary.missingCoordinates}
          support="Cannot support map previews"
          tone={workspace.summary.missingCoordinates > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Missing timezone"
          value={workspace.summary.missingTimezone}
          support="Operational timing risk"
          tone={workspace.summary.missingTimezone > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Unassigned tours"
          value={workspace.summary.unassignedTours}
          support="Needs location mapping"
          tone={workspace.summary.unassignedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Location matrix"
          description="Coverage and assignment posture for pickup/meeting metadata."
        />
        <ControlDataTable caption="Location governance table">
          <thead>
            <tr>
              <th>Location</th>
              <th>Country / timezone</th>
              <th>Coordinates</th>
              <th>Assigned tours</th>
            </tr>
          </thead>
          <tbody>
            {workspace.locations.map((location) => {
              const hasCoords =
                typeof location.latitude === 'number' && typeof location.longitude === 'number';
              return (
                <tr key={location.id}>
                  <td>
                    <div className="cp-governance-row-title">
                      <strong>{location.name}</strong>
                      <span>{location.id}</span>
                    </div>
                  </td>
                  <td>
                    <div className="cp-governance-row-title">
                      <strong>{location.country || 'Country missing'}</strong>
                      <span>{location.timezone || 'Timezone missing'}</span>
                    </div>
                  </td>
                  <td>
                    <StatusBadge tone={hasCoords ? 'ready' : 'watch'}>
                      {formatCoordinates(location.latitude, location.longitude)}
                    </StatusBadge>
                  </td>
                  <td>
                    <span className="cp-governance-note">{location._count?.tours ?? 0}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ControlDataTable>
      </section>
    </div>
  );
}
