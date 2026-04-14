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
        <ControlPageHeader
          eyebrow="Catalog / Destinations"
          title="Destination governance"
          description="Destination inventory could not be loaded."
        />
        <ErrorState title="Destination data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Destinations"
        title="Destination governance"
        description="Coordinate destination ordering, visibility, and discovery readiness in one compact surface."
        meta={`${workspace.destinations.length} destination rows`}
        actions={
          <>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Homepage control
            </Link>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tours workspace
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total destinations"
          value={workspace.summary.total}
          support="Discovery geography inventory"
          tone="info"
        />
        <MetricBlock
          label="Ordered on homepage"
          value={workspace.summary.ordered}
          support="Draft homepage ordering"
          tone="success"
        />
        <MetricBlock
          label="Visible on homepage"
          value={workspace.summary.visible}
          support="Active discovery rows"
          tone="default"
        />
        <MetricBlock
          label="Missing image"
          value={workspace.summary.missingImage}
          support="Needs media assignment"
          tone={workspace.summary.missingImage > 0 ? 'warning' : 'default'}
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Destination matrix"
          description="Ordering, visibility, and homepage posture by destination."
        />
        <ControlDataTable caption="Destination governance table">
          <thead>
            <tr>
              <th>Destination</th>
              <th>Order</th>
              <th>Visibility</th>
              <th>Homepage ordering</th>
            </tr>
          </thead>
          <tbody>
            {workspace.destinations.map((destination) => {
              const visible = workspace.visibleIds.has(destination.id);
              const ordered = workspace.orderedIds.has(destination.id);

              return (
                <tr key={destination.id}>
                  <td>
                    <div className="cp-governance-row-title">
                      <strong>{destination.name}</strong>
                      <span>{destination.langKey || 'No language key'}</span>
                    </div>
                  </td>
                  <td>
                    <span className="cp-governance-note">{destination.orderIndex ?? 0}</span>
                  </td>
                  <td>
                    <StatusBadge tone={visible ? 'ready' : 'watch'}>
                      {visible ? 'Visible' : 'Hidden'}
                    </StatusBadge>
                  </td>
                  <td>
                    <StatusBadge tone={ordered ? 'ready' : 'watch'}>
                      {ordered ? 'Ordered' : 'Unordered'}
                    </StatusBadge>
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
