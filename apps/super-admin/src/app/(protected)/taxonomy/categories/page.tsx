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
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getCategoryGovernanceData } from '@/lib/super-admin-control-data';
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from '@/app/(protected)/taxonomy/actions';

export const metadata = {
  title: 'Taxonomy Categories - SeaLand Admin',
};

export default async function TaxonomyCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    taxonomyStatus?: string;
    taxonomyMessage?: string;
    selected?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const params = await searchParams;
  const workspace = await getCategoryGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Taxonomy / Categories"
          title="Categories"
          description="Category data is currently unavailable."
        />
        <ErrorState title="Data unavailable" description={workspace.message} />
      </div>
    );
  }

  const selectedCategory =
    workspace.categories.find((category) => category.id === params.selected) ??
    workspace.categories[0] ??
    null;
  const feedbackStatus =
    params.taxonomyStatus === 'success'
      ? 'success'
      : params.taxonomyStatus === 'error'
        ? 'error'
        : null;

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Taxonomy"
        title="Categories"
        description="Operate storefront categories with real create, edit, usage review, and deletion safety."
        meta={`${workspace.categories.length} categories`}
        actions={
          <Link href="/taxonomy/destinations" className="control-secondary-link">
            Destinations
          </Link>
        }
      />

      {feedbackStatus && params.taxonomyMessage ? (
        <p className={`form-alert form-alert-${feedbackStatus}`}>{params.taxonomyMessage}</p>
      ) : null}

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
          support="Used by at least one tour"
          tone="success"
        />
        <MetricBlock
          label="Empty"
          value={workspace.summary.empty}
          support="Safe delete candidates"
          tone={workspace.summary.empty > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Uncategorized tours"
          value={workspace.summary.uncategorizedTours}
          support="Tours that still need taxonomy"
          tone={workspace.summary.uncategorizedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Create category"
            description="Add a new storefront category with color and description."
          />
          <form action={createCategoryAction} className="studio-form-grid">
            <label className="field">
              <span>Name</span>
              <input type="text" name="name" placeholder="e.g. Boat Tours" required />
            </label>
            <label className="field">
              <span>Slug</span>
              <input type="text" name="slug" placeholder="e.g. boat-tours" />
            </label>
            <label className="field">
              <span>Color</span>
              <input type="text" name="color" placeholder="#0EA5E9" />
            </label>
            <label className="field field-span-full">
              <span>Description</span>
              <textarea name="description" rows={3} placeholder="Short category summary" />
            </label>
            <div className="field-span-full inspector-actions">
              <button type="submit" className="control-primary-link">
                Create category
              </button>
            </div>
          </form>
        </article>

        <aside className="workspace-panel">
          <ControlSectionHeader
            title={selectedCategory ? 'Selected category' : 'Category details'}
            description="Edit the current category and review where it is used."
          />
          {selectedCategory ? (
            <>
              <form action={updateCategoryAction} className="studio-form-grid">
                <input type="hidden" name="categoryId" value={selectedCategory.id} />
                <label className="field">
                  <span>Name</span>
                  <input type="text" name="name" defaultValue={selectedCategory.name} required />
                </label>
                <label className="field">
                  <span>Slug</span>
                  <input type="text" name="slug" defaultValue={selectedCategory.slug} />
                </label>
                <label className="field">
                  <span>Color</span>
                  <input type="text" name="color" defaultValue={selectedCategory.color ?? ''} />
                </label>
                <label className="field field-span-full">
                  <span>Description</span>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={selectedCategory.description ?? ''}
                  />
                </label>
                <div className="field-span-full inspector-actions">
                  <button type="submit" className="control-primary-link">
                    Save category
                  </button>
                </div>
              </form>

              <div className="stack-list">
                <div className="stack-row">
                  <div className="stack-row-copy">
                    <strong>Usage references</strong>
                    <span>
                      {selectedCategory.usageReferences.length
                        ? selectedCategory.usageReferences.join(', ')
                        : 'No tours currently use this category.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="inspector-actions">
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="categoryId" value={selectedCategory.id} />
                  <button
                    type="submit"
                    className="control-secondary-link"
                    disabled={(selectedCategory._count?.tours ?? 0) > 0}
                  >
                    Delete category
                  </button>
                </form>
              </div>
            </>
          ) : (
            <p className="inspector-copy">
              Create a category or pick one from the table to edit it.
            </p>
          )}
        </aside>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`All categories (${workspace.categories.length})`}
          description="Use categories from this table as the single taxonomy source for tour authoring."
        />
        <ControlDataTable caption="Categories table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Slug</th>
              <th>Tours</th>
              <th>Usage</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {workspace.categories.map((category) => {
              const count = category._count?.tours ?? 0;
              return (
                <tr key={category.id}>
                  <td>
                    <Link
                      href={`/taxonomy/categories?selected=${category.id}`}
                      className="cp-governance-row-title"
                    >
                      <strong>{category.name}</strong>
                      <span>{category.description ?? 'No description'}</span>
                    </Link>
                  </td>
                  <td>
                    <span className="cp-governance-note">{category.slug}</span>
                  </td>
                  <td>
                    <span className="cp-governance-note">{count}</span>
                  </td>
                  <td>
                    <StatusBadge tone={count > 0 ? 'ready' : 'watch'}>
                      {count > 0 ? 'In use' : 'Unused'}
                    </StatusBadge>
                  </td>
                  <td>
                    <SeverityBadge severity={count > 0 ? 'info' : 'warning'}>
                      {count > 0 ? 'Active' : 'Cleanup candidate'}
                    </SeverityBadge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ControlDataTable>
      </section>

      {workspace.summary.uncategorizedTours > 0 ? (
        <section className="workspace-panel">
          <ControlSectionHeader
            title="Action required"
            description="Tours without a category undermine storefront discovery."
          />
          <p className="inspector-copy">
            {workspace.summary.uncategorizedTours} tour(s) still need category assignment.
          </p>
          <div className="inspector-actions">
            <Link href="/tours" className="control-secondary-link">
              Open tours workspace
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
