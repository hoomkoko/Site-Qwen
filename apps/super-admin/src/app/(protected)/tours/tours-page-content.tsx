import { defaultTourCatalogSavedViews } from '@sealand/catalog-types';
import Link from 'next/link';

import { updateToursBatchAction } from '@/app/(protected)/catalog/actions';
import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { type SuperAdminTourRecord, listSuperAdminTours } from '@/lib/super-admin-data';

import { TourCatalogTable } from '../catalog/tours/tour-catalog-table';

export const metadata = {
  title: 'Tours - SeaLand',
};

type LifecycleFilter = 'all' | 'draft' | 'validated' | 'published' | 'qa-blocked';
type VisibilityFilter = 'all' | 'visible' | 'hidden' | 'limited';
type MediaHealthFilter = 'all' | 'healthy' | 'warning' | 'issue';
type ReadinessFilter = 'all' | 'strong' | 'moderate' | 'weak';

const LIFECYCLE_FILTERS: readonly { label: string; value: LifecycleFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Published', value: 'published' },
  { label: 'Validated', value: 'validated' },
  { label: 'Draft', value: 'draft' },
  { label: 'QA blocked', value: 'qa-blocked' },
];

function applySavedView(records: readonly SuperAdminTourRecord[], view: string) {
  switch (view) {
    case 'live':
      return records.filter((t) => t.lifecycle === 'published');
    case 'draft':
      return records.filter((t) => t.lifecycle === 'draft');
    case 'needs-attention':
      return records.filter(
        (t) =>
          t.readinessScore < 60 ||
          t.mediaHealth === 'issue' ||
          t.lifecycle === 'qa-blocked' ||
          t.missingIndicators.length > 1
      );
    case 'media-issues':
      return records.filter((t) => t.mediaHealth !== 'healthy');
    case 'strong-performers':
      return records.filter((t) => t.bookingsCount >= 5 && t.readinessScore >= 75);
    case 'ready':
      return records.filter((t) => t.readinessScore >= 85 && t.lifecycle !== 'qa-blocked');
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

  let allTours: SuperAdminTourRecord[] = [];

  try {
    allTours = await listSuperAdminTours();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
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

  const filteredTours = filterTours(
    allTours,
    query,
    activeLifecycle,
    activeVisibility,
    activeMediaHealth,
    activeReadiness,
    activeView
  );

  const publishedCount = allTours.filter((t) => t.lifecycle === 'published').length;
  const draftCount = allTours.filter((t) => t.lifecycle === 'draft').length;
  const needsAttentionCount = allTours.filter(
    (t) => t.lifecycle === 'qa-blocked' || t.mediaHealth === 'issue' || t.readinessScore < 60
  ).length;
  const mediaIssuesCount = allTours.filter((t) => t.mediaHealth !== 'healthy').length;

  const hasActiveFilters =
    query ||
    activeLifecycle !== 'all' ||
    activeVisibility !== 'all' ||
    activeMediaHealth !== 'all' ||
    activeReadiness !== 'all' ||
    activeView !== 'all';

  return (
    <div className="workspace-page cp-tours-page">
      <form id={BATCH_FORM_ID} action={updateToursBatchAction} className="cp-hidden-form" />

      <ControlPageHeader
        eyebrow="Tours"
        title="Tours"
        description="Manage your catalog — status, visibility, pricing, readiness, and media health from one operational table."
        meta={`${allTours.length.toLocaleString()} tours total${
          filteredTours.length !== allTours.length ? ` | ${filteredTours.length} in view` : ''
        }`}
        actions={
          <Link href="/tours/new" className="control-primary-link">
            Create new tour
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock label="Total tours" value={allTours.length} support="All catalog records" />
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
          support="Low readiness, QA blocked, or media issues"
          tone={needsAttentionCount > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Media issues"
          value={mediaIssuesCount}
          support="Missing or broken assets"
          tone={mediaIssuesCount > 0 ? 'warning' : 'default'}
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <div className="cp-tours-toolbar-leading">
            {/* Saved view select — still form-based */}
            <form method="GET" action="/tours" className="cp-toolbar-filter-form">
              {query && <input type="hidden" name="query" value={query} />}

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
                  <option value="moderate">Moderate (60–84%)</option>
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
                placeholder="Search by title, city, category…"
                aria-label="Search tours"
              />
              <button type="submit" className="control-secondary-link">
                Search
              </button>
            </form>

            {hasActiveFilters && (
              <Link href="/tours" className="control-ghost-button">
                Clear filters
              </Link>
            )}
          </div>
        }
      />

      <TourCatalogTable tours={filteredTours} batchFormId={BATCH_FORM_ID} />
    </div>
  );
}
