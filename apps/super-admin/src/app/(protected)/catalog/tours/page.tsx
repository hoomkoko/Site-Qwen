import { defaultTourCatalogSavedViews } from '@sealand/catalog-types';
import Link from 'next/link';

import { updateToursBatchAction } from '@/app/(protected)/catalog/actions';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import { type SuperAdminTourRecord, listSuperAdminTours } from '@/lib/super-admin-data';

import { TourCatalogTable } from './tour-catalog-table';

export const metadata = {
  title: 'Tour Catalog — SeaLand Super Admin',
};

type StatusFilter = 'all' | 'draft' | 'validated' | 'published' | 'qa-blocked';

const STATUS_FILTERS: readonly { label: string; value: StatusFilter }[] = [
  { label: 'All tours', value: 'all' },
  { label: 'Validated', value: 'validated' },
  { label: 'Drafts', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'QA blocked', value: 'qa-blocked' },
];

function buildToursHref({
  query,
  status,
  view,
}: {
  query?: string;
  status?: string;
  view?: string;
}) {
  const params = new URLSearchParams();
  if (query) params.set('query', query);
  if (status && status !== 'all') params.set('status', status);
  if (view && view !== 'all') params.set('view', view);
  const qs = params.toString();
  return qs ? `/catalog/tours?${qs}` : '/catalog/tours';
}

function applySavedView(records: readonly SuperAdminTourRecord[], view: string) {
  switch (view) {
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
  status: StatusFilter,
  view: string
) {
  const q = query.trim().toLowerCase();
  return applySavedView(records, view).filter((tour) => {
    const matchStatus = status === 'all' || tour.lifecycle === status;
    const matchQuery =
      !q ||
      [tour.title, tour.city, tour.category, tour.statusLabel].some((v) =>
        v.toLowerCase().includes(q)
      );
    return matchStatus && matchQuery;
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
          <div className="page-header">
            <div>
              <h1>Tour Catalog</h1>
              <p className="page-meta">Gateway offline</p>
            </div>
          </div>
          <div className="workspace-panel" style={{ padding: 24 }}>
            <p>
              {error.message} Bring the storefront app online, then refresh to load the real tour
              inventory.
            </p>
          </div>
        </div>
      );
    }
    throw error;
  }

  const filteredTours = filterTours(allTours, query, activeStatus, activeView);

  // KPI counts
  const publishedCount = allTours.filter((t) => t.lifecycle === 'published').length;
  const pendingCount = allTours.filter((t) => t.lifecycle === 'validated').length;
  const blockedCount = allTours.filter((t) => t.lifecycle === 'qa-blocked').length;

  return (
    <div className="workspace-page">
      {/* Batch action form (hidden, used by table checkboxes) */}
      <form id={BATCH_FORM_ID} action={updateToursBatchAction} style={{ display: 'none' }} />

      {/* Page header */}
      <div className="page-header">
        <div>
          <h1>Tour Catalog</h1>
          <p className="page-meta">
            {allTours.length.toLocaleString()} tours total
            {activeStatus !== 'all' && ` · filtered by ${activeStatus}`}
            {activeView !== 'all' && ` · view: ${activeView}`}
          </p>
        </div>
        <div className="page-header-actions">
          <Link href="/catalog/tours/new" className="control-primary-link">
            + New tour
          </Link>
          <Link href="/releases" className="control-secondary-link">
            Release lane
          </Link>
        </div>
      </div>

      {/* KPI strip */}
      <div className="metric-strip" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="metric-tile">
          <p className="metric-label">Total tours</p>
          <p className="metric-value">{allTours.length}</p>
          <p className="metric-sub">In catalog</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">Published</p>
          <p className="metric-value">{publishedCount}</p>
          <p className="metric-sub">Live on storefront</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">Ready to release</p>
          <p className="metric-value">{pendingCount}</p>
          <p className="metric-sub">Validated tours</p>
        </div>
        <div className="metric-tile">
          <p className="metric-label">QA blocked</p>
          <p className="metric-value">{blockedCount}</p>
          <p className="metric-sub">Need attention</p>
        </div>
      </div>

      {/* Filter strip */}
      <div
        className="workspace-panel"
        style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}
      >
        {/* Saved views */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginRight: 4,
            }}
          >
            Views
          </span>
          <Link
            href={buildToursHref({ query, status: activeStatus, view: 'all' })}
            className="filter-chip"
            data-active={activeView === 'all' ? 'true' : 'false'}
          >
            All
          </Link>
          {defaultTourCatalogSavedViews.map((view) => (
            <Link
              key={view.id}
              href={buildToursHref({ query, status: activeStatus, view: view.id })}
              className="filter-chip"
              data-active={activeView === view.id ? 'true' : 'false'}
            >
              {view.label}
            </Link>
          ))}
        </div>

        <div style={{ height: 1, background: 'var(--line)' }} />

        {/* Status + search in a row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.value}
              href={buildToursHref({ query, status: f.value, view: activeView })}
              className="filter-chip"
              data-active={activeStatus === f.value ? 'true' : 'false'}
              aria-current={activeStatus === f.value ? 'page' : undefined}
            >
              {f.label}
            </Link>
          ))}

          <form
            method="GET"
            action="/catalog/tours"
            style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}
          >
            {activeStatus !== 'all' && <input type="hidden" name="status" value={activeStatus} />}
            {activeView !== 'all' && <input type="hidden" name="view" value={activeView} />}
            <input
              type="search"
              name="query"
              defaultValue={query}
              placeholder="Search tours, cities, categories…"
              style={{
                padding: '6px 12px',
                border: '1px solid var(--line)',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.8)',
                fontSize: '0.84rem',
                minWidth: 240,
              }}
            />
            <button type="submit" className="control-secondary-link">
              Search
            </button>
            {(query || activeStatus !== 'all' || activeView !== 'all') && (
              <Link href="/catalog/tours" className="control-ghost-button">
                Clear
              </Link>
            )}
          </form>
        </div>
      </div>

      {/* Data table with drawer (client component) */}
      <TourCatalogTable tours={filteredTours} batchFormId={BATCH_FORM_ID} />
    </div>
  );
}
