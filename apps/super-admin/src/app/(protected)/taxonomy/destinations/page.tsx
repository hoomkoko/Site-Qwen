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
import { getDestinationGovernanceData, getMediaLibraryData } from '@/lib/super-admin-control-data';

import {
  createDestinationAction,
  deleteDestinationAction,
  updateDestinationAction,
} from '../actions';

export const metadata = {
  title: 'Destinations - SeaLand Admin',
};

export default async function TaxonomyDestinationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    selected?: string;
    destination?: string;
    taxonomyStatus?: string;
    taxonomyMessage?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const params = await searchParams;
  const [destinationsResult, mediaLibraryResult] = await Promise.allSettled([
    getDestinationGovernanceData(),
    getMediaLibraryData(),
  ]);

  const destinationsWorkspace =
    destinationsResult.status === 'fulfilled'
      ? destinationsResult.value
      : destinationsResult.reason instanceof AdminGatewayError
        ? destinationsResult.reason
        : (() => {
            throw destinationsResult.reason;
          })();

  if (destinationsWorkspace instanceof AdminGatewayError) {
    return (
      <div className="cp-page">
        <ControlPageHeader
          eyebrow="Destinations"
          title="Destinations"
          description="Destination governance data is currently unavailable."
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

  const selectedDestinationId = params.destination ?? params.selected;
  const selectedDestination =
    destinationsWorkspace.destinations.find(
      (destination) => destination.id === selectedDestinationId
    ) ??
    destinationsWorkspace.destinations[0] ??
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
        eyebrow="Destinations"
        title="Destinations"
        description="Manage homepage discovery destinations, visibility, ordering, and shared imagery in a dedicated workspace."
        meta={`${destinationsWorkspace.summary.total} destinations · ${destinationsWorkspace.summary.visible} visible on homepage`}
        actions={
          <Link href="/homepage" className="control-secondary-link">
            Homepage ordering
          </Link>
        }
      />

      {feedbackStatus && params.taxonomyMessage ? (
        <p className={`form-alert form-alert-${feedbackStatus}`}>{params.taxonomyMessage}</p>
      ) : null}

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Destinations"
          value={destinationsWorkspace.summary.total}
          support="Homepage discovery records"
          tone="info"
        />
        <MetricBlock
          label="Top destinations"
          value={destinationsWorkspace.summary.visible}
          support="Active and eligible for storefront Top Destinations"
          tone="success"
        />
        <MetricBlock
          label="Inactive"
          value={destinationsWorkspace.summary.inactive}
          support="Hidden from storefront destination surfaces"
          tone={destinationsWorkspace.summary.inactive > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Ordered"
          value={destinationsWorkspace.summary.ordered}
          support="Included in homepage ordering"
          tone="info"
        />
        <MetricBlock
          label="Missing imagery"
          value={destinationsWorkspace.summary.missingImage}
          support="Destinations without shared media"
          tone={destinationsWorkspace.summary.missingImage > 0 ? 'warning' : 'default'}
        />
      </section>

      <article className="cp-panel taxonomy-pane">
        <ControlSectionHeader
          title="Destinations"
          description="Homepage discovery destinations and ordering controls, managed independently from categories."
        />

        <form action={createDestinationAction} className="studio-form-grid taxonomy-editor-form">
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
            <span>Status</span>
            <select name="status" defaultValue="active">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="field">
            <span>Top Destinations</span>
            <select name="topState" defaultValue="visible">
              <option value="visible">Show on storefront</option>
              <option value="hidden">Do not show</option>
            </select>
          </label>
          <label className="field">
            <span>Tour count label</span>
            <input type="text" name="tourCount" placeholder="18 tours" />
          </label>
          <label className="field field-span-full">
            <span>Description / metadata note</span>
            <textarea
              name="description"
              rows={3}
              placeholder="Short internal or SEO note for this destination"
            />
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
              description="Edit destination visibility, ordering, and imagery in its own workspace."
              actions={
                <StatusBadge tone={selectedDestination.homepageVisible ? 'ready' : 'watch'}>
                  {selectedDestination.homepageVisible ? 'Top destination' : 'Not top'}
                </StatusBadge>
              }
            />

            <form
              action={updateDestinationAction}
              className="studio-form-grid taxonomy-editor-form"
            >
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
                <span>Status</span>
                <select
                  name="status"
                  defaultValue={selectedDestination.isActive ? 'active' : 'inactive'}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <label className="field">
                <span>Top Destinations</span>
                <select
                  name="topState"
                  defaultValue={selectedDestination.isTop ? 'visible' : 'hidden'}
                >
                  <option value="visible">Show on storefront</option>
                  <option value="hidden">Do not show</option>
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
              <label className="field field-span-full">
                <span>Description / metadata note</span>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={selectedDestination.description ?? ''}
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
              <th scope="col">Status</th>
              <th scope="col">Top</th>
            </tr>
          </thead>
          <tbody>
            {destinationsWorkspace.destinations.map((destination) => (
              <tr key={destination.id}>
                <td>
                  <Link
                    href={`/taxonomy/destinations?destination=${destination.id}`}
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
                  <StatusBadge tone={destination.isActive ? 'ready' : 'watch'}>
                    {destination.isActive ? 'Active' : 'Inactive'}
                  </StatusBadge>
                </td>
                <td>
                  <StatusBadge tone={destination.homepageVisible ? 'ready' : 'watch'}>
                    {destination.homepageVisible ? 'Shown' : 'Hidden'}
                  </StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </ControlDataTable>
      </article>
    </div>
  );
}
