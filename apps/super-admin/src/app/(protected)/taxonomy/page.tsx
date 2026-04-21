import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { MediaPickerField } from '@/components/feature/media/media-picker-field';
import { ConfirmSubmitButton } from '@/components/ui';
import {
  ControlDataTable,
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/ui/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getCategoryGovernanceData, getMediaLibraryData } from '@/lib/super-admin-control-data';

import { createCategoryAction, deleteCategoryAction, updateCategoryAction } from './actions';

export const metadata = {
  title: 'Taxonomy - SeaLand Admin',
};

export default async function TaxonomyPage({
  searchParams,
}: {
  searchParams: Promise<{
    taxonomyStatus?: string;
    taxonomyMessage?: string;
    category?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const params = await searchParams;
  const [categoriesResult, mediaLibraryResult] = await Promise.allSettled([
    getCategoryGovernanceData(),
    getMediaLibraryData(),
  ]);

  const categoriesWorkspace =
    categoriesResult.status === 'fulfilled'
      ? categoriesResult.value
      : categoriesResult.reason instanceof AdminGatewayError
        ? categoriesResult.reason
        : (() => {
            throw categoriesResult.reason;
          })();

  if (categoriesWorkspace instanceof AdminGatewayError) {
    return (
      <div className="cp-page">
        <ControlPageHeader
          eyebrow="Taxonomy"
          title="Categories"
          description="Category governance data is currently unavailable."
        />
        <ErrorState title="Categories unavailable" description={categoriesWorkspace.message} />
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
    categoriesWorkspace.categories.find((category) => category.id === params.category) ??
    categoriesWorkspace.categories[0] ??
    null;
  const feedbackStatus =
    params.taxonomyStatus === 'success'
      ? 'success'
      : params.taxonomyStatus === 'error'
        ? 'error'
        : null;

  return (
    <div className="cp-page taxonomy-page">
      <ControlPageHeader
        eyebrow="Taxonomy"
        title="Categories"
        description="Manage storefront categories used across authoring, search, and homepage composition."
        meta={`${categoriesWorkspace.summary.total} categories · ${categoriesWorkspace.summary.visible} visible`}
        actions={
          <Link href="/tours" className="control-secondary-link">
            Open tours
          </Link>
        }
      />

      {feedbackStatus && params.taxonomyMessage ? (
        <p className={`form-alert form-alert-${feedbackStatus}`}>{params.taxonomyMessage}</p>
      ) : null}

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Categories"
          value={categoriesWorkspace.summary.total}
          support="Tour taxonomy records"
          tone="info"
        />
        <MetricBlock
          label="Visible categories"
          value={categoriesWorkspace.summary.visible}
          support="Available in editors"
          tone="success"
        />
        <MetricBlock
          label="Empty categories"
          value={categoriesWorkspace.summary.empty}
          support="Currently assigned to no tours"
          tone={categoriesWorkspace.summary.empty > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Missing imagery"
          value={categoriesWorkspace.summary.missingImage}
          support="Categories without shared media"
          tone={categoriesWorkspace.summary.missingImage > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Uncategorized tours"
          value={categoriesWorkspace.summary.uncategorizedTours}
          support="Tours still missing category assignment"
          tone={categoriesWorkspace.summary.uncategorizedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      <article className="cp-panel taxonomy-pane">
        <ControlSectionHeader
          title="Categories"
          description="Storefront categories for authoring, search, and homepage block composition."
        />

        <form action={createCategoryAction} className="studio-form-grid taxonomy-editor-form">
          <label className="field">
            <span>Name</span>
            <input type="text" name="name" placeholder="Boat Tours" required />
          </label>
          <label className="field">
            <span>Slug</span>
            <input type="text" name="slug" placeholder="boat-tours" />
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
              defaultValue={categoriesWorkspace.categories.length}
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
              hint="Shared media only. Use category imagery that can also survive homepage modules."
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

        {selectedCategory ? (
          <section className="taxonomy-selected-card">
            <ControlSectionHeader
              title={selectedCategory.name}
              description="Edit the selected category and review its storefront posture."
              actions={
                <StatusBadge tone={selectedCategory.isVisible ? 'ready' : 'watch'}>
                  {selectedCategory.isVisible ? 'Visible' : 'Hidden'}
                </StatusBadge>
              }
            />

            <form action={updateCategoryAction} className="studio-form-grid taxonomy-editor-form">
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

            <div className="inspector-actions taxonomy-inline-actions">
              <form action={deleteCategoryAction}>
                <input type="hidden" name="categoryId" value={selectedCategory.id} />
                <ConfirmSubmitButton
                  className="control-secondary-link"
                  pendingLabel="Deleting..."
                  confirmTitle="Delete category draft"
                  confirmDescription={`Delete category "${selectedCategory.name}"? This operation is irreversible.`}
                  confirmLabel="Delete category"
                  cancelLabel="Keep category"
                  typeToConfirm={selectedCategory.name}
                  disabled={(selectedCategory._count?.tours ?? 0) > 0}
                >
                  Delete
                </ConfirmSubmitButton>
              </form>
            </div>
          </section>
        ) : null}

        <ControlDataTable caption="Categories">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Usage</th>
              <th scope="col">Media</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {categoriesWorkspace.categories.map((category) => (
              <tr key={category.id}>
                <td>
                  <Link
                    href={`/taxonomy?category=${category.id}`}
                    className="cp-governance-row-title"
                  >
                    <strong>{category.name}</strong>
                    <span>{category.description ?? category.slug}</span>
                  </Link>
                </td>
                <td>
                  <span className="cp-governance-note">{category._count?.tours ?? 0} tours</span>
                </td>
                <td>
                  <SeverityBadge severity={category.image ? 'info' : 'warning'}>
                    {category.image ? 'Assigned' : 'Missing'}
                  </SeverityBadge>
                </td>
                <td>
                  <StatusBadge tone={category.isVisible ? 'ready' : 'watch'}>
                    {category.isVisible ? 'Visible' : 'Hidden'}
                  </StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </ControlDataTable>
      </article>

      {categoriesWorkspace.summary.uncategorizedTours > 0 ? (
        <section className="cp-panel taxonomy-followup-panel">
          <ControlSectionHeader
            title="Action required"
            description="Tours without categories undermine storefront discovery and reporting consistency."
          />
          <p className="inspector-copy">
            {categoriesWorkspace.summary.uncategorizedTours} tour(s) still need category assignment
            before the catalog is clean.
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
