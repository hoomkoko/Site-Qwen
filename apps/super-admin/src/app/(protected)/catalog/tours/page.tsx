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
import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import { type SuperAdminTourRecord, listSuperAdminTours } from '@/lib/super-admin-data';

import { TourCatalogTable } from './tour-catalog-table';

export const metadata = {
  title: 'Tour Catalog - SeaLand Super Admin',
};

type StatusFilter = 'all' | 'draft' | 'validated' | 'published' | 'qa-blocked';

const STATUS_FILTERS: readonly { label: string; value: StatusFilter }[] = [
  { label: 'All tours', value: 'all' },
  { label: 'Validated', value: 'validated' },
  { label: 'Drafts', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'QA blocked', value: 'qa-blocked' },
];

function applySavedView(records: readonly SuperAdminTourRecord[], view: string) {
  switch (view) {
    case 'ready':
      return records.filter((tour) => tour.readinessScore >= 85 && tour.lifecycle !== 'qa-blocked');
    case 'missing-hero':
      return records.filter((tour) => tour.missingIndicators.includes('Missing hero media'));
    case 'no-default-option':
      return records.filter((tour) => tour.missingIndicators.includes('No default option'));
    case 'unpublished':
      return records.filter((tour) => tour.hasUnpublishedChanges);
    default:
      return records;
  }
}

function filterTours(
  records: readonly SuperAdminTourRecord[],
  query: string,
  status: StatusFilter,
  view: string
) {
  const q = query.trim().toLowerCase();

  return applySavedView(records, view).filter((tour) => {
    const matchesStatus = status === 'all' || tour.lifecycle === status;
    const matchesQuery =
      !q ||
      [tour.title, tour.city, tour.category, tour.statusLabel].some((value) =>
        value.toLowerCase().includes(q)
      );

    return matchesStatus && matchesQuery;
  });
}

interface PageProps {
  searchParams: Promise<{
    query?: string;
    status?: string;
    view?: string;
  }>;
}

const BATCH_FORM_ID = 'tour-batch-form';

export default async function ToursCatalogPage({ searchParams }: PageProps) {
  await requireSuperAdminSession();

  const params = await searchParams;
  const query = params.query ?? '';
  const activeStatus = (params.status as StatusFilter | undefined) ?? 'all';
  const activeView = params.view ?? 'all';

  let allTours: SuperAdminTourRecord[] = [];

  try {
    allTours = await listSuperAdminTours();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Catalog"
            title="Tours workspace"
            description="The workspace shell is available but live catalog data could not be loaded."
          />
          <ErrorState title="Gateway unavailable" description={error.message} />
        </div>
      );
    }

    throw error;
  }

  const filteredTours = filterTours(allTours, query, activeStatus, activeView);

  const publishedCount = allTours.filter((tour) => tour.lifecycle === 'published').length;
  const pendingCount = allTours.filter((tour) => tour.lifecycle === 'validated').length;
  const blockedCount = allTours.filter((tour) => tour.lifecycle === 'qa-blocked').length;

  return (
    <div className="workspace-page cp-tours-page">
      <form id={BATCH_FORM_ID} action={updateToursBatchAction} className="cp-hidden-form" />

      <ControlPageHeader
        eyebrow="Catalog"
        title="Tours workspace"
        description="Manage lifecycle state, readiness, channel posture, and next actions from a dense operational table."
        meta={`${allTours.length.toLocaleString()} tours total${
          activeStatus !== 'all' ? ` | filtered by ${activeStatus}` : ''
        }${activeView !== 'all' ? ` | view ${activeView}` : ''}`}
        actions={
          <>
            <Link href="/governance/releases" className="control-secondary-link">
              Release lane
            </Link>
            <Link href="/catalog/tours/new" className="control-primary-link">
              New tour
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock label="Total tours" value={allTours.length} support="Directory records" />
        <MetricBlock
          label="Published"
          value={publishedCount}
          support="Live on channels"
          tone="success"
        />
        <MetricBlock
          label="Ready to release"
          value={pendingCount}
          support="Validated lifecycle"
          tone="info"
        />
        <MetricBlock
          label="QA blocked"
          value={blockedCount}
          support="Needs operator intervention"
          tone={blockedCount > 0 ? 'danger' : 'default'}
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <div className="cp-tours-toolbar-leading">
            {/* Saved view select — still form-based */}
            <form method="GET" action="/catalog/tours" className="cp-toolbar-filter-form">
              {query && <input type="hidden" name="query" value={query} />}
              {activeStatus !== 'all' && <input type="hidden" name="status" value={activeStatus} />}

              <label className="cp-filter-select-group" htmlFor="tourSavedView">
                <span className="cp-filter-label">View</span>
                <select
                  id="tourSavedView"
                  name="view"
                  defaultValue={activeView}
                  className="cp-toolbar-select"
                >
                  <option value="all">All</option>
                  {defaultTourCatalogSavedViews.map((view) => (
                    <option key={view.id} value={view.id}>
                      {view.label}
                    </option>
                  ))}
                </select>
              </label>

              <button type="submit" className="control-secondary-link cp-toolbar-apply-btn">
                Apply view
              </button>
            </form>

            {/* Lifecycle filter chips — URL-based, no JS required */}
            <nav className="lifecycle-chip-strip" aria-label="Lifecycle filter">
              {STATUS_FILTERS.map((filter) => {
                const href = (() => {
                  const p = new URLSearchParams();
                  if (filter.value !== 'all') p.set('status', filter.value);
                  if (query) p.set('query', query);
                  if (activeView !== 'all') p.set('view', activeView);
                  const qs = p.toString();
                  return qs ? `/catalog/tours?${qs}` : '/catalog/tours';
                })();
                return (
                  <Link
                    key={filter.value}
                    href={href}
                    className="lifecycle-chip"
                    data-active={activeStatus === filter.value ? 'true' : 'false'}
                    aria-current={activeStatus === filter.value ? 'page' : undefined}
                  >
                    {filter.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        }
        trailing={
          <div className="cp-tours-toolbar-trailing">
            <form method="GET" action="/catalog/tours" className="cp-table-search-form">
              {activeStatus !== 'all' && <input type="hidden" name="status" value={activeStatus} />}
              {activeView !== 'all' && <input type="hidden" name="view" value={activeView} />}
              <input
                type="search"
                name="query"
                defaultValue={query}
                placeholder="Search title, city, category"
                aria-label="Search tours"
              />
              <button type="submit" className="control-secondary-link">
                Search
              </button>
            </form>

            <button
              type="button"
              className="control-secondary-link cp-columns-btn"
              aria-label="Columns"
            >
              Columns
            </button>

            {(query || activeStatus !== 'all' || activeView !== 'all') && (
              <Link href="/catalog/tours" className="control-ghost-button">
                Clear
              </Link>
            )}
          </div>
        }
      />

      <TourCatalogTable tours={filteredTours} batchFormId={BATCH_FORM_ID} />
    </div>
  );
}
