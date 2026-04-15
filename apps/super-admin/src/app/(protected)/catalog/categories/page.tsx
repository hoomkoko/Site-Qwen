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
import { getCategoryGovernanceData } from '@/lib/super-admin-control-data';

export const metadata = {
  title: 'Categories — SeaLand Admin',
};

export default async function CategoriesPage() {
  const workspace = await getCategoryGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Categories & Destinations / Categories"
          title="Categories"
          description="Category data is currently unavailable."
        />
        <ErrorState title="Data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Categories & Destinations"
        title="Categories"
        description="Create, edit, reorder, and archive tour categories used across the SeaLand storefront."
        meta={`${workspace.categories.length} categories`}
        actions={
          <Link href="/catalog/destinations" className="control-secondary-link">
            Destinations →
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total"
          value={workspace.summary.total}
          support="Category records"
          tone="info"
        />
        <MetricBlock
          label="Mapped"
          value={workspace.summary.total - workspace.summary.empty}
          support="Have at least one tour"
          tone="success"
        />
        <MetricBlock
          label="Empty"
          value={workspace.summary.empty}
          support="No tours assigned"
          tone={workspace.summary.empty > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Uncategorized tours"
          value={workspace.summary.uncategorizedTours}
          support="Need a category"
          tone={workspace.summary.uncategorizedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      {/* Create category */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Create category"
          description="Add a new category to the storefront taxonomy."
        />
        <form className="studio-form-grid" action="#" method="POST">
          <label className="field">
            <span>Name</span>
            <input type="text" name="name" placeholder="e.g. Boat Tours" required />
          </label>
          <label className="field">
            <span>Slug</span>
            <input type="text" name="slug" placeholder="e.g. boat-tours" required />
          </label>
          <label className="field field-span-full">
            <span>Description</span>
            <input
              type="text"
              name="description"
              placeholder="Short description for the category page"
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
              Create category
            </button>
          </div>
        </form>
      </section>

      {/* Categories table */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title={`All categories (${workspace.categories.length})`}
          description="Click any row to edit name, description, image, visibility, or sort order."
        />
        <ControlDataTable caption="Categories table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Slug</th>
              <th>Tours</th>
              <th>Visibility</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {workspace.categories.map((category) => {
              const count = category._count?.tours ?? 0;
              return (
                <tr key={category.id}>
                  <td>
                    <div className="cp-governance-row-title">
                      <strong>{category.name}</strong>
                      <span>{category.description ?? 'No description'}</span>
                    </div>
                  </td>
                  <td>
                    <span className="cp-governance-note">{category.slug}</span>
                  </td>
                  <td>
                    <span className="cp-governance-note">{count}</span>
                  </td>
                  <td>
                    <StatusBadge tone={count > 0 ? 'ready' : 'watch'}>
                      {count > 0 ? 'In use' : 'Empty'}
                    </StatusBadge>
                  </td>
                  <td>
                    <SeverityBadge severity="info">Active</SeverityBadge>
                  </td>
                  <td>
                    <div className="ds-row-actions">
                      <button type="button" className="control-ghost-button">
                        Edit
                      </button>
                      <button type="button" className="control-ghost-button">
                        Assign image
                      </button>
                      {count === 0 && (
                        <button type="button" className="control-ghost-button">
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ControlDataTable>
      </section>

      {workspace.summary.uncategorizedTours > 0 && (
        <section className="workspace-panel">
          <ControlSectionHeader
            title="Action required"
            description="Uncategorized tours reduce discoverability."
          />
          <p className="inspector-copy">
            {workspace.summary.uncategorizedTours} tour(s) have no category assigned. Assign them to
            a category to improve storefront discovery.
          </p>
          <div className="inspector-actions">
            <Link href="/catalog/tours" className="control-secondary-link">
              Open tours workspace
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
