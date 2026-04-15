import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlDataTable,
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getDestinationGovernanceData } from '@/lib/super-admin-control-data';

export const metadata = {
  title: 'Destinations — SeaLand Admin',
};

export default async function DestinationsPage() {
  const workspace = await getDestinationGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Categories & Destinations / Destinations"
          title="Destinations"
          description="Destination data is currently unavailable."
        />
        <ErrorState title="Data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Categories & Destinations"
        title="Destinations"
        description="Create, edit, reorder, and manage destination visibility across the SeaLand storefront."
        meta={`${workspace.destinations.length} destinations`}
        actions={
          <Link href="/catalog/categories" className="control-secondary-link">
            ← Categories
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total"
          value={workspace.summary.total}
          support="Destination records"
          tone="info"
        />
        <MetricBlock
          label="Visible on homepage"
          value={workspace.summary.visible}
          support="Active discovery rows"
          tone="success"
        />
        <MetricBlock
          label="Ordered"
          value={workspace.summary.ordered}
          support="Have a sort position"
          tone="default"
        />
        <MetricBlock
          label="Missing image"
          value={workspace.summary.missingImage}
          support="No media assigned"
          tone={workspace.summary.missingImage > 0 ? 'warning' : 'default'}
        />
      </section>

      {/* Create destination */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Create destination"
          description="Add a new destination to the storefront."
        />
        <form className="studio-form-grid" action="#" method="POST">
          <label className="field">
            <span>Name</span>
            <input type="text" name="name" placeholder="e.g. Bodrum" required />
          </label>
          <label className="field">
            <span>Slug</span>
            <input type="text" name="slug" placeholder="e.g. bodrum" required />
          </label>
          <label className="field field-span-full">
            <span>Short description</span>
            <input
              type="text"
              name="description"
              placeholder="Brief description for destination cards"
            />
          </label>
          <label className="field">
            <span>Sort order</span>
            <input type="number" name="sortOrder" placeholder="0" min="0" />
          </label>
          <label className="field">
            <span>Visibility</span>
            <select name="visibility" defaultValue="visible">
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </select>
          </label>
          <div className="field-span-full inspector-actions">
            <button type="submit" className="control-primary-link">
              Create destination
            </button>
          </div>
        </form>
      </section>

      {/* Destinations table */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title={`All destinations (${workspace.destinations.length})`}
          description="Manage ordering, visibility, and media assignment for each destination."
        />
        <ControlDataTable caption="Destinations table">
          <thead>
            <tr>
              <th>Destination</th>
              <th>Slug</th>
              <th>Order</th>
              <th>Visibility</th>
              <th>Homepage</th>
              <th>Media</th>
              <th>Actions</th>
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
                      <span>{destination.langKey ?? 'No lang key'}</span>
                    </div>
                  </td>
                  <td>
                    <span className="cp-governance-note">
                      {destination.name.toLowerCase().replace(/\s+/g, '-')}
                    </span>
                  </td>
                  <td>
                    <span className="cp-governance-note">{destination.orderIndex ?? '—'}</span>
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
                  <td>
                    <SeverityBadge severity="warning">No image</SeverityBadge>
                  </td>
                  <td>
                    <div className="ds-row-actions">
                      <button type="button" className="control-ghost-button">
                        Edit
                      </button>
                      <button type="button" className="control-ghost-button">
                        Assign image
                      </button>
                      <button type="button" className="control-ghost-button">
                        {visible ? 'Hide' : 'Show'}
                      </button>
                    </div>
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
