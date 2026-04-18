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
import { MediaPickerField } from '@/components/workspace/media-picker-field';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getCategoryGovernanceData, getMediaLibraryData } from '@/lib/super-admin-control-data';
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
  const [workspaceResult, mediaLibraryResult] = await Promise.allSettled([
    getCategoryGovernanceData(),
    getMediaLibraryData(),
  ]);

  const workspace =
    workspaceResult.status === 'fulfilled'
      ? workspaceResult.value
      : workspaceResult.reason instanceof AdminGatewayError
        ? workspaceResult.reason
        : (() => {
            throw workspaceResult.reason;
          })();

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

  const mediaAssets =
    mediaLibraryResult.status === 'fulfilled'
      ? mediaLibraryResult.value.images
          .filter((img) => !img.isDeleted)
          .map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            category: img.category,
            heroReady: img.heroReady,
            verticalReady: img.verticalReady,
            needsReview: img.needsReview,
            duplicateWatch: img.duplicateWatch,
            usageCount: img.usageCount,
            usageReferences: img.usageReferences,
          }))
      : undefined;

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
          label="Visible"
          value={workspace.summary.visible}
          support="Shown in taxonomy selectors"
          tone="default"
        />
        <MetricBlock
          label="Missing image"
          value={workspace.summary.missingImage}
          support="Needs category media"
          tone={workspace.summary.missingImage > 0 ? 'warning' : 'default'}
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

      <section className="workspace-grid workspace-grid-two-up">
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
            <label className="field">
              <span>Order index</span>
              <input
                type="number"
                name="orderIndex"
                min="0"
                defaultValue={workspace.categories.length}
              />
            </label>
            <label className="field">
              <span>Visibility</span>
              <select name="visibility" defaultValue="visible">
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
            <div className="field field-span-full">
              <MediaPickerField
                name="image"
                label="Category image"
                defaultValue=""
                assets={mediaAssets}
                hint="Assign shared media for category landing cards and curated storefront modules."
              />
            </div>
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
                <label className="field">
                  <span>Order index</span>
                  <input
                    type="number"
                    name="orderIndex"
                    min="0"
                    defaultValue={selectedCategory.orderIndex ?? 0}
                  />
                </label>
                <label className="field">
                  <span>Visibility</span>
                  <select
                    name="visibility"
                    defaultValue={selectedCategory.isVisible ? 'visible' : 'hidden'}
                  >
                    <option value="visible">Visible</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </label>
                <div className="field field-span-full">
                  <MediaPickerField
                    name="image"
                    label="Category image"
                    defaultValue={selectedCategory.image ?? ''}
                    assets={mediaAssets}
                    hint="Shared media only. Update broken category art from the media library."
                  />
                </div>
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
                    <strong>Discovery posture</strong>
                    <span>
                      {selectedCategory.isVisible
                        ? `Visible in order ${selectedCategory.orderIndex ?? 0}`
                        : 'Hidden from storefront-first category modules'}
                    </span>
                  </div>
                </div>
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
              <th>Order</th>
              <th>Visibility</th>
              <th>Media</th>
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
                    <span className="cp-governance-note">{category.orderIndex ?? 0}</span>
                  </td>
                  <td>
                    <StatusBadge tone={category.isVisible ? 'ready' : 'watch'}>
                      {category.isVisible ? 'Visible' : 'Hidden'}
                    </StatusBadge>
                  </td>
                  <td>
                    <SeverityBadge severity={category.image ? 'info' : 'warning'}>
                      {category.image ? 'Assigned' : 'Missing image'}
                    </SeverityBadge>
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
                      {category.isVisible ? 'Active' : 'Hidden'}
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
