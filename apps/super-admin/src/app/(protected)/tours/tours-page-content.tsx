import { defaultTourCatalogSavedViews } from '@sealand/catalog-types';
import Link from 'next/link';

import { updateToursBatchAction } from '@/app/(protected)/tours/actions';
import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
  TableToolbar,
} from '@/components/ui/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { type SuperAdminTourRecord, listSuperAdminTours } from '@/lib/super-admin-data';

import { TourCatalogTable } from './tour-catalog-table';

export const metadata = {
  title: 'Tours - SeaLand',
};

type LifecycleFilter = 'all' | 'draft' | 'validated' | 'published';
type VisibilityFilter = 'all' | 'visible' | 'hidden' | 'limited';
type MediaHealthFilter = 'all' | 'healthy' | 'warning' | 'issue';
type ReadinessFilter = 'all' | 'strong' | 'moderate' | 'weak';

const LIFECYCLE_FILTERS: readonly { label: string; value: LifecycleFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Published', value: 'published' },
  { label: 'Validated', value: 'validated' },
  { label: 'Draft', value: 'draft' },
];

function applySavedView(records: readonly SuperAdminTourRecord[], view: string) {
  switch (view) {
    case 'live':
      return records.filter((t) => t.lifecycle === 'published');
    case 'draft':
      return records.filter((t) => t.lifecycle === 'draft');
    case 'needs-attention':
      return records.filter(
        (t) => t.readinessScore < 60 || t.mediaHealth === 'issue' || t.missingIndicators.length > 1
      );
    case 'media-issues':
      return records.filter((t) => t.mediaHealth !== 'healthy');
    case 'strong-performers':
      return records.filter((t) => t.bookingsCount >= 5 && t.readinessScore >= 75);
    case 'ready':
      return records.filter((t) => t.readinessScore >= 85);
    case 'missing-hero':
      return records.filter((t) => t.missingIndicators.includes('Missing hero media'));
    case 'no-default-option':
      return records.filter((t) => t.missingIndicators.includes('No default option'));
    case 'unpublished':
      return records.filter((t) => t.hasUnpublishedChanges);
    default:
      return records;
  }
}

function filterTours(
  records: readonly SuperAdminTourRecord[],
  query: string,
  lifecycle: LifecycleFilter,
  visibility: VisibilityFilter,
  mediaHealth: MediaHealthFilter,
  readiness: ReadinessFilter,
  view: string
) {
  const q = query.trim().toLowerCase();

  return applySavedView(records, view).filter((tour) => {
    const matchesLifecycle = lifecycle === 'all' || tour.lifecycle === lifecycle;
    const matchesVisibility = visibility === 'all' || tour.visibility === visibility;
    const matchesMediaHealth = mediaHealth === 'all' || tour.mediaHealth === mediaHealth;
    const matchesReadiness =
      readiness === 'all' ||
      (readiness === 'strong' && tour.readinessScore >= 85) ||
      (readiness === 'moderate' && tour.readinessScore >= 60 && tour.readinessScore < 85) ||
      (readiness === 'weak' && tour.readinessScore < 60);
    const matchesQuery =
      !q ||
      [tour.title, tour.city, tour.category, tour.statusLabel].some((v) =>
        v.toLowerCase().includes(q)
      );

    return (
      matchesLifecycle &&
      matchesVisibility &&
      matchesMediaHealth &&
      matchesReadiness &&
      matchesQuery
    );
  });
}

interface PageProps {
  searchParams: Promise<{
    query?: string;
    lifecycle?: string;
    visibility?: string;
    mediaHealth?: string;
    readiness?: string;
    view?: string;
    trash?: string;
  }>;
}

const BATCH_FORM_ID = 'tour-batch-form';

export default async function ToursCatalogPageContent({ searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('tours');

  const params = await searchParams;
  const query = params.query ?? '';
  const activeLifecycle = (params.lifecycle as LifecycleFilter | undefined) ?? 'all';
  const activeVisibility = (params.visibility as VisibilityFilter | undefined) ?? 'all';
  const activeMediaHealth = (params.mediaHealth as MediaHealthFilter | undefined) ?? 'all';
  const activeReadiness = (params.readiness as ReadinessFilter | undefined) ?? 'all';
  const activeView = params.view ?? 'all';
  const isTrashView = params.trash === '1';

  let allTours: SuperAdminTourRecord[] = [];

  try {
    allTours = await listSuperAdminTours();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="cp-page">
          <ControlPageHeader
            eyebrow="Tours"
            title="Tours"
            description="The workspace is available but live catalog data could not be loaded."
          />
          <ErrorState title="Gateway unavailable" description={error.message} />
        </div>
      );
    }

    throw error;
  }

  const activeTours = allTours.filter((tour) => !tour.isTrashed);
  const trashTours = allTours.filter((tour) => tour.isTrashed);
  const scopedTours = isTrashView ? trashTours : activeTours;

  const filteredTours = filterTours(
    scopedTours,
    query,
    activeLifecycle,
    activeVisibility,
    activeMediaHealth,
    activeReadiness,
    activeView
  );

  const publishedCount = activeTours.filter((t) => t.lifecycle === 'published').length;
  const draftCount = activeTours.filter((t) => t.lifecycle === 'draft').length;
  const needsAttentionCount = activeTours.filter(
    (t) => t.mediaHealth === 'issue' || t.readinessScore < 60 || t.missingIndicators.length > 1
  ).length;
  const mediaIssuesCount = activeTours.filter((t) => t.mediaHealth !== 'healthy').length;

  const hasActiveFilters =
    query ||
    activeLifecycle !== 'all' ||
    activeVisibility !== 'all' ||
    activeMediaHealth !== 'all' ||
    activeReadiness !== 'all' ||
    activeView !== 'all';

  return (
    <div className="cp-page cp-tours-page">
      <form id={BATCH_FORM_ID} action={updateToursBatchAction} className="cp-hidden-form" />

      <ControlPageHeader
        eyebrow="Tours"
        title="Tours"
        description="Manage status, visibility, pricing, readiness, and media health from one operational catalog table."
        meta={`${activeTours.length.toLocaleString()} active tours${
          trashTours.length ? ` | ${trashTours.length.toLocaleString()} in trash` : ''
        }${
          filteredTours.length !== scopedTours.length ? ` | ${filteredTours.length} in view` : ''
        }`}
        actions={
          <Link href="/tours/new" className="control-primary-link">
            New tour
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Active tours"
          value={activeTours.length}
          support="Visible in the catalog workspace"
        />
        <MetricBlock
          label="Published"
          value={publishedCount}
          support="Live on storefront"
          tone="success"
        />
        <MetricBlock label="Drafts" value={draftCount} support="In progress" tone="info" />
        <MetricBlock
          label="Needs attention"
          value={needsAttentionCount}
          support="Low readiness, multiple indicators, or media issues"
          tone={needsAttentionCount > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Media issues"
          value={mediaIssuesCount}
          support="Missing or broken assets"
          tone={mediaIssuesCount > 0 ? 'warning' : 'default'}
        />
      </section>

      <nav className="tour-trash-switcher" aria-label="Tour catalog scope">
        <Link
          href="/tours"
          className="tour-trash-switcher-link"
          aria-current={!isTrashView ? 'page' : undefined}
        >
          Active catalog
        </Link>
        <Link
          href="/tours?trash=1"
          className="tour-trash-switcher-link"
          aria-current={isTrashView ? 'page' : undefined}
        >
          Trash
          <span>{trashTours.length}</span>
        </Link>
      </nav>

      <TableToolbar
        sticky
        leading={
          <div className="cp-tours-toolbar-leading">
            {/* Saved view select remains form-based so links stay shareable. */}
            <form method="GET" action="/tours" className="cp-toolbar-filter-form">
              {query && <input type="hidden" name="query" value={query} />}
              {isTrashView && <input type="hidden" name="trash" value="1" />}

              <label className="cp-filter-select-group" htmlFor="tourSavedView">
                <span className="cp-filter-label">View</span>
                <select
                  id="tourSavedView"
                  name="view"
                  defaultValue={activeView}
                  className="cp-toolbar-select"
                >
                  {defaultTourCatalogSavedViews.map((view) => (
                    <option key={view.id} value={view.id}>
                      {view.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cp-filter-select-group" htmlFor="tourLifecycle">
                <span className="cp-filter-label">Status</span>
                <select
                  id="tourLifecycle"
                  name="lifecycle"
                  defaultValue={activeLifecycle}
                  className="cp-toolbar-select"
                >
                  {LIFECYCLE_FILTERS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cp-filter-select-group" htmlFor="tourVisibility">
                <span className="cp-filter-label">Visibility</span>
                <select
                  id="tourVisibility"
                  name="visibility"
                  defaultValue={activeVisibility}
                  className="cp-toolbar-select"
                >
                  <option value="all">All</option>
                  <option value="visible">Visible</option>
                  <option value="limited">Limited</option>
                  <option value="hidden">Hidden</option>
                </select>
              </label>

              <label className="cp-filter-select-group" htmlFor="tourMediaHealth">
                <span className="cp-filter-label">Media health</span>
                <select
                  id="tourMediaHealth"
                  name="mediaHealth"
                  defaultValue={activeMediaHealth}
                  className="cp-toolbar-select"
                >
                  <option value="all">All</option>
                  <option value="healthy">Healthy</option>
                  <option value="warning">Warning</option>
                  <option value="issue">Issue</option>
                </select>
              </label>

              <label className="cp-filter-select-group" htmlFor="tourReadiness">
                <span className="cp-filter-label">Readiness</span>
                <select
                  id="tourReadiness"
                  name="readiness"
                  defaultValue={activeReadiness}
                  className="cp-toolbar-select"
                >
                  <option value="all">All</option>
                  <option value="strong">Strong (85%+)</option>
                  <option value="moderate">Moderate (60-84%)</option>
                  <option value="weak">Weak (&lt;60%)</option>
                </select>
              </label>

              <button type="submit" className="control-secondary-link cp-toolbar-apply-btn">
                Apply
              </button>
            </form>
          </div>
        }
        trailing={
          <div className="cp-tours-toolbar-trailing">
            <form method="GET" action="/tours" className="cp-table-search-form">
              {isTrashView && <input type="hidden" name="trash" value="1" />}
              {activeLifecycle !== 'all' && (
                <input type="hidden" name="lifecycle" value={activeLifecycle} />
              )}
              {activeVisibility !== 'all' && (
                <input type="hidden" name="visibility" value={activeVisibility} />
              )}
              {activeMediaHealth !== 'all' && (
                <input type="hidden" name="mediaHealth" value={activeMediaHealth} />
              )}
              {activeReadiness !== 'all' && (
                <input type="hidden" name="readiness" value={activeReadiness} />
              )}
              {activeView !== 'all' && <input type="hidden" name="view" value={activeView} />}
              <input
                type="search"
                name="query"
                defaultValue={query}
                placeholder="Search by title, city, category..."
                aria-label="Search tours"
              />
              <button type="submit" className="control-secondary-link">
                Search
              </button>
            </form>

            {hasActiveFilters && (
              <Link
                href={isTrashView ? '/tours?trash=1' : '/tours'}
                className="control-ghost-button"
              >
                Clear filters
              </Link>
            )}
          </div>
        }
      />

      <TourCatalogTable
        tours={filteredTours}
        batchFormId={BATCH_FORM_ID}
        isTrashView={isTrashView}
      />
    </div>
  );
}
