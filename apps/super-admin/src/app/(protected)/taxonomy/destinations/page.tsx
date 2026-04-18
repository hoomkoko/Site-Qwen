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
import { getDestinationGovernanceData, getMediaLibraryData } from '@/lib/super-admin-control-data';
import {
  createDestinationAction,
  deleteDestinationAction,
  updateDestinationAction,
} from '@/app/(protected)/taxonomy/actions';

export const metadata = {
  title: 'Taxonomy Destinations - SeaLand Admin',
};

export default async function TaxonomyDestinationsPage({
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
    getDestinationGovernanceData(),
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
          eyebrow="Taxonomy / Destinations"
          title="Destinations"
          description="Destination data is currently unavailable."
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

  const selectedDestination =
    workspace.destinations.find((destination) => destination.id === params.selected) ??
    workspace.destinations[0] ??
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
        title="Destinations"
        description="Manage destination visibility, homepage placement, and assigned media from one operational workspace."
        meta={`${workspace.destinations.length} destinations`}
        actions={
          <Link href="/taxonomy/categories" className="control-secondary-link">
            Categories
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
          support="Destination records"
          tone="info"
        />
        <MetricBlock
          label="Visible on homepage"
          value={workspace.summary.visible}
          support="Shown in homepage discovery"
          tone="success"
        />
        <MetricBlock
          label="Ordered"
          value={workspace.summary.ordered}
          support="Placed in homepage order"
          tone="default"
        />
        <MetricBlock
          label="Missing image"
          value={workspace.summary.missingImage}
          support="Need assigned media"
          tone={workspace.summary.missingImage > 0 ? 'warning' : 'default'}
        />
      </section>

      <section className="workspace-grid workspace-grid-two-up">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Create destination"
            description="Add a new discovery destination and decide whether it goes live on the homepage immediately."
          />
          <form action={createDestinationAction} className="studio-form-grid">
            <label className="field">
              <span>Name</span>
              <input type="text" name="name" placeholder="e.g. Bodrum" required />
            </label>
            <label className="field">
              <span>Language key / slug</span>
              <input type="text" name="langKey" placeholder="e.g. bodrum" />
            </label>
            <label className="field">
              <span>Order index</span>
              <input
                type="number"
                name="orderIndex"
                min="0"
                defaultValue={workspace.destinations.length}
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
                label="Destination image"
                defaultValue=""
                assets={mediaAssets}
                hint="Assign shared media for destination cards and homepage discovery."
              />
            </div>
            <label className="field">
              <span>Tour count label</span>
              <input type="text" name="tourCount" placeholder="e.g. 18 tours" />
            </label>
            <div className="field-span-full inspector-actions">
              <button type="submit" className="control-primary-link">
                Create destination
              </button>
            </div>
          </form>
        </article>

        <aside className="workspace-panel">
          <ControlSectionHeader
            title={selectedDestination ? 'Selected destination' : 'Destination details'}
            description="Edit media, homepage placement, and discovery metadata for the selected destination."
          />
          {selectedDestination ? (
            <>
              <form action={updateDestinationAction} className="studio-form-grid">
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
                <div className="field field-span-full">
                  <MediaPickerField
                    name="image"
                    label="Destination image"
                    defaultValue={selectedDestination.image ?? ''}
                    assets={mediaAssets}
                    hint="Shared media only. Broken or detached destination imagery should be repaired from the media library."
                  />
                </div>
                <label className="field">
                  <span>Tour count label</span>
                  <input
                    type="text"
                    name="tourCount"
                    defaultValue={selectedDestination.tourCount ?? ''}
                  />
                </label>
                <div className="field-span-full inspector-actions">
                  <button type="submit" className="control-primary-link">
                    Save destination
                  </button>
                </div>
              </form>

              <div className="stack-list">
                <div className="stack-row">
                  <div className="stack-row-copy">
                    <strong>Homepage placement</strong>
                    <span>
                      {selectedDestination.homepageVisible
                        ? `Visible in position ${selectedDestination.homepageOrder ?? 'untracked'}`
                        : 'Hidden from homepage discovery'}
                    </span>
                  </div>
                </div>
                <div className="stack-row">
                  <div className="stack-row-copy">
                    <strong>Usage references</strong>
                    <span>
                      {selectedDestination.usageReferences.length
                        ? selectedDestination.usageReferences.join(', ')
                        : 'No mapped placement references.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="inspector-actions">
                <form action={deleteDestinationAction}>
                  <input type="hidden" name="destinationId" value={selectedDestination.id} />
                  <button type="submit" className="control-secondary-link">
                    Delete destination
                  </button>
                </form>
              </div>
            </>
          ) : (
            <p className="inspector-copy">
              Create a destination or pick one from the table to edit it.
            </p>
          )}
        </aside>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`All destinations (${workspace.destinations.length})`}
          description="This table reflects the same destination ordering and visibility the homepage editor consumes."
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
            </tr>
          </thead>
          <tbody>
            {workspace.destinations.map((destination) => (
              <tr key={destination.id}>
                <td>
                  <Link
                    href={`/taxonomy/destinations?selected=${destination.id}`}
                    className="cp-governance-row-title"
                  >
                    <strong>{destination.name}</strong>
                    <span>{destination.langKey ?? 'No language key'}</span>
                  </Link>
                </td>
                <td>
                  <span className="cp-governance-note">{destination.slug}</span>
                </td>
                <td>
                  <span className="cp-governance-note">
                    {destination.homepageOrder ?? destination.orderIndex ?? '—'}
                  </span>
                </td>
                <td>
                  <StatusBadge tone={destination.homepageVisible ? 'ready' : 'watch'}>
                    {destination.homepageVisible ? 'Visible' : 'Hidden'}
                  </StatusBadge>
                </td>
                <td>
                  <StatusBadge tone={destination.homepageOrder ? 'ready' : 'watch'}>
                    {destination.homepageOrder
                      ? `Position ${destination.homepageOrder}`
                      : 'Unordered'}
                  </StatusBadge>
                </td>
                <td>
                  <SeverityBadge severity={destination.image ? 'info' : 'warning'}>
                    {destination.image ? 'Assigned' : 'Missing image'}
                  </SeverityBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </ControlDataTable>
      </section>
    </div>
  );
}
