import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { ConfirmSubmitButton } from '@/components/ui';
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
import {
  getCategoryGovernanceData,
  getDestinationGovernanceData,
  getMediaLibraryData,
} from '@/lib/super-admin-control-data';
import {
  createCategoryAction,
  createDestinationAction,
  deleteCategoryAction,
  deleteDestinationAction,
  updateCategoryAction,
  updateDestinationAction,
} from './actions';

export const metadata = {
  title: 'Taxonomy - SeaLand Admin',
};

export default async function TaxonomyPage({
  searchParams,
}: {
  searchParams: Promise<{
    taxonomyStatus?: string;
    taxonomyMessage?: string;
    pane?: string;
    category?: string;
    destination?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const params = await searchParams;
  const [categoriesResult, destinationsResult, mediaLibraryResult] = await Promise.allSettled([
    getCategoryGovernanceData(),
    getDestinationGovernanceData(),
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
  const destinationsWorkspace =
    destinationsResult.status === 'fulfilled'
      ? destinationsResult.value
      : destinationsResult.reason instanceof AdminGatewayError
        ? destinationsResult.reason
        : (() => {
            throw destinationsResult.reason;
          })();

  if (categoriesWorkspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Taxonomy"
          title="Categories and destinations"
          description="Taxonomy data is currently unavailable."
        />
        <ErrorState title="Categories unavailable" description={categoriesWorkspace.message} />
      </div>
    );
  }

  if (destinationsWorkspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Taxonomy"
          title="Categories and destinations"
          description="Taxonomy data is currently unavailable."
        />
        <ErrorState title="Destinations unavailable" description={destinationsWorkspace.message} />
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
  const selectedDestination =
    destinationsWorkspace.destinations.find(
      (destination) => destination.id === params.destination
    ) ??
    destinationsWorkspace.destinations[0] ??
    null;
  const feedbackStatus =
    params.taxonomyStatus === 'success'
      ? 'success'
      : params.taxonomyStatus === 'error'
        ? 'error'
        : null;
  const activePane = params.pane === 'destinations' ? 'destinations' : 'categories';

  return (
    <div className="workspace-page taxonomy-page">
      <ControlPageHeader
        eyebrow="Taxonomy"
        title="Categories and destinations"
        description="Operate both storefront taxonomies from one split workspace so tour mapping and homepage discovery stay aligned."
        meta={`${categoriesWorkspace.summary.total} categories · ${destinationsWorkspace.summary.total} destinations`}
        actions={
          <>
            <Link href="/tours" className="control-secondary-link">
              Open tours
            </Link>
            <Link href="/homepage" className="control-secondary-link">
              Homepage ordering
            </Link>
          </>
        }
      />

      {feedbackStatus && params.taxonomyMessage ? (
        <p className={`form-alert form-alert-${feedbackStatus}`}>{params.taxonomyMessage}</p>
      ) : null}

      <section className="workspace-panel taxonomy-pane-switcher" aria-label="Taxonomy panes">
        <div className="taxonomy-pane-switcher-copy">
          <span className="panel-kicker">Split workspace</span>
          <strong>{activePane === 'categories' ? 'Categories first' : 'Destinations first'}</strong>
        </div>
        <div className="ts-section-filter-list">
          <Link
            href={`/taxonomy${selectedCategory ? `?category=${selectedCategory.id}` : ''}${selectedDestination ? `${selectedCategory ? '&' : '?'}destination=${selectedDestination.id}` : ''}`}
            className="ts-section-filter-chip"
            data-active={activePane === 'categories' ? 'true' : undefined}
          >
            Categories
          </Link>
          <Link
            href={`/taxonomy?pane=destinations${selectedCategory ? `&category=${selectedCategory.id}` : ''}${selectedDestination ? `&destination=${selectedDestination.id}` : ''}`}
            className="ts-section-filter-chip"
            data-active={activePane === 'destinations' ? 'true' : undefined}
          >
            Destinations
          </Link>
        </div>
      </section>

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
          label="Destinations"
          value={destinationsWorkspace.summary.total}
          support="Homepage discovery records"
          tone="info"
        />
        <MetricBlock
          label="Homepage destinations"
          value={destinationsWorkspace.summary.visible}
          support="Visible on homepage"
          tone="success"
        />
        <MetricBlock
          label="Missing imagery"
          value={
            categoriesWorkspace.summary.missingImage + destinationsWorkspace.summary.missingImage
          }
          support="Taxonomy records without shared media"
          tone={
            categoriesWorkspace.summary.missingImage + destinationsWorkspace.summary.missingImage >
            0
              ? 'warning'
              : 'default'
          }
        />
        <MetricBlock
          label="Uncategorized tours"
          value={categoriesWorkspace.summary.uncategorizedTours}
          support="Tours still missing category assignment"
          tone={categoriesWorkspace.summary.uncategorizedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      <section className="taxonomy-split-layout" data-priority={activePane}>
        <article className="workspace-panel taxonomy-pane">
          <ControlSectionHeader
            title="Categories"
            description="Storefront categories for authoring, search, and homepage block composition."
          />

          <form action={createCategoryAction} className="studio-form-grid taxonomy-editor-form">
            <input type="hidden" name="returnTo" value="split-pane" />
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
                <input type="hidden" name="returnTo" value="split-pane" />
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
                  <input type="hidden" name="returnTo" value="split-pane" />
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
                      href={`/taxonomy?category=${category.id}${selectedDestination ? `&destination=${selectedDestination.id}` : ''}`}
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

        <article className="workspace-panel taxonomy-pane">
          <ControlSectionHeader
            title="Destinations"
            description="Homepage discovery destinations and ordering controls, managed beside category governance."
          />

          <form action={createDestinationAction} className="studio-form-grid taxonomy-editor-form">
            <input type="hidden" name="returnTo" value="split-pane" />
            <label className="field">
              <span>Name</span>
              <input type="text" name="name" placeholder="Bodrum" required />
            </label>
            <label className="field">
              <span>Language key / slug</span>
              <input type="text" name="langKey" placeholder="bodrum" />
            </label>
            <label className="field">
              <span>Order index</span>
              <input
                type="number"
                name="orderIndex"
                min="0"
                defaultValue={destinationsWorkspace.destinations.length}
              />
            </label>
            <label className="field">
              <span>Visibility</span>
              <select name="visibility" defaultValue="visible">
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
            <label className="field">
              <span>Tour count label</span>
              <input type="text" name="tourCount" placeholder="18 tours" />
            </label>
            <div className="field field-span-full">
              <MediaPickerField
                name="image"
                label="Destination image"
                defaultValue=""
                assets={mediaAssets}
                hint="Use the same shared media assets the homepage preview consumes."
              />
            </div>
            <div className="field-span-full inspector-actions">
              <button type="submit" className="control-primary-link">
                Create destination
              </button>
            </div>
          </form>

          {selectedDestination ? (
            <section className="taxonomy-selected-card">
              <ControlSectionHeader
                title={selectedDestination.name}
                description="Edit destination visibility, ordering, and imagery without leaving taxonomy."
                actions={
                  <StatusBadge tone={selectedDestination.homepageVisible ? 'ready' : 'watch'}>
                    {selectedDestination.homepageVisible ? 'Homepage visible' : 'Hidden'}
                  </StatusBadge>
                }
              />

              <form
                action={updateDestinationAction}
                className="studio-form-grid taxonomy-editor-form"
              >
                <input type="hidden" name="returnTo" value="split-pane" />
                <input type="hidden" name="destinationId" value={selectedDestination.id} />
                <label className="field">
                  <span>Name</span>
                  <input type="text" name="name" defaultValue={selectedDestination.name} required />
                </label>
                <label className="field">
                  <span>Language key / slug</span>
                  <input
                    type="text"
                    name="langKey"
                    defaultValue={selectedDestination.langKey ?? selectedDestination.slug}
                  />
                </label>
                <label className="field">
                  <span>Order index</span>
                  <input
                    type="number"
                    name="orderIndex"
                    min="0"
                    defaultValue={selectedDestination.orderIndex ?? 0}
                  />
                </label>
                <label className="field">
                  <span>Visibility</span>
                  <select
                    name="visibility"
                    defaultValue={selectedDestination.homepageVisible ? 'visible' : 'hidden'}
                  >
                    <option value="visible">Visible</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </label>
                <label className="field">
                  <span>Tour count label</span>
                  <input
                    type="text"
                    name="tourCount"
                    defaultValue={selectedDestination.tourCount ?? ''}
                  />
                </label>
                <div className="field field-span-full">
                  <MediaPickerField
                    name="image"
                    label="Destination image"
                    defaultValue={selectedDestination.image ?? ''}
                    assets={mediaAssets}
                  />
                </div>
                <div className="field-span-full inspector-actions">
                  <button type="submit" className="control-primary-link">
                    Save destination
                  </button>
                </div>
              </form>
              <div className="inspector-actions taxonomy-inline-actions">
                <form action={deleteDestinationAction}>
                  <input type="hidden" name="returnTo" value="split-pane" />
                  <input type="hidden" name="destinationId" value={selectedDestination.id} />
                  <ConfirmSubmitButton
                    className="control-secondary-link"
                    pendingLabel="Deleting..."
                    confirmTitle="Delete destination draft"
                    confirmDescription={`Delete destination "${selectedDestination.name}"? This operation is irreversible.`}
                    confirmLabel="Delete destination"
                    cancelLabel="Keep destination"
                    typeToConfirm={selectedDestination.name}
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </div>
            </section>
          ) : null}

          <ControlDataTable caption="Destinations">
            <thead>
              <tr>
                <th scope="col">Destination</th>
                <th scope="col">Order</th>
                <th scope="col">Media</th>
                <th scope="col">Homepage</th>
              </tr>
            </thead>
            <tbody>
              {destinationsWorkspace.destinations.map((destination) => (
                <tr key={destination.id}>
                  <td>
                    <Link
                      href={`/taxonomy?destination=${destination.id}${selectedCategory ? `&category=${selectedCategory.id}` : ''}`}
                      className="cp-governance-row-title"
                    >
                      <strong>{destination.name}</strong>
                      <span>{destination.langKey ?? destination.slug}</span>
                    </Link>
                  </td>
                  <td>
                    <span className="cp-governance-note">
                      {destination.homepageOrder ?? destination.orderIndex ?? '—'}
                    </span>
                  </td>
                  <td>
                    <SeverityBadge severity={destination.image ? 'info' : 'warning'}>
                      {destination.image ? 'Assigned' : 'Missing'}
                    </SeverityBadge>
                  </td>
                  <td>
                    <StatusBadge tone={destination.homepageVisible ? 'ready' : 'watch'}>
                      {destination.homepageVisible ? 'Visible' : 'Hidden'}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </ControlDataTable>
        </article>
      </section>

      {categoriesWorkspace.summary.uncategorizedTours > 0 ? (
        <section className="workspace-panel taxonomy-followup-panel">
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
