import { defaultTourCatalogSavedViews } from '@sealand/catalog-types';
import Link from 'next/link';

import { updateTourQuickAction, updateToursBatchAction } from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { type SuperAdminTourRecord, listSuperAdminTours } from '@/lib/super-admin-data';

type StatusFilter = 'all' | 'draft' | 'validated' | 'published' | 'qa-blocked';

const filters: readonly { label: string; value: StatusFilter }[] = [
  { label: 'All tours', value: 'all' },
  { label: 'Validated', value: 'validated' },
  { label: 'Drafts', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'QA blocked', value: 'qa-blocked' },
];

const availableColumns = [
  { id: 'status', label: 'Status' },
  { id: 'quality', label: 'Quality' },
  { id: 'missing', label: 'Missing content' },
  { id: 'publish', label: 'Publish' },
  { id: 'channel', label: 'Channel' },
  { id: 'owner', label: 'Owner' },
  { id: 'location', label: 'Location' },
  { id: 'category', label: 'Category' },
  { id: 'updated', label: 'Updated' },
] as const;

function buildToursHref({
  query,
  status,
  tour,
  view,
  columns,
}: {
  query?: string;
  status?: string;
  tour?: string;
  view?: string;
  columns?: string[];
}) {
  const params = new URLSearchParams();

  if (query) params.set('query', query);
  if (status && status !== 'all') params.set('status', status);
  if (tour) params.set('tour', tour);
  if (view && view !== 'all') params.set('view', view);
  if (columns?.length) params.set('columns', columns.join(','));

  const queryString = params.toString();
  return queryString ? `/catalog/tours?${queryString}` : '/catalog/tours';
}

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
  const normalizedQuery = query.trim().toLowerCase();

  return applySavedView(records, view).filter((tour) => {
    const matchesStatus = status === 'all' ? true : tour.lifecycle === status;
    const matchesQuery = normalizedQuery
      ? [
          tour.title,
          tour.city,
          tour.category,
          tour.statusLabel,
          tour.publishStatus,
          tour.channelMappingStatus,
        ].some((value) => value.toLowerCase().includes(normalizedQuery))
      : true;

    return matchesStatus && matchesQuery;
  });
}

function toggleColumn(columns: string[], column: string) {
  if (columns.includes(column)) {
    return columns.filter((value) => value !== column);
  }

  return [...columns, column];
}

export default async function ToursCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    query?: string;
    status?: string;
    tour?: string;
    view?: string;
    columns?: string;
  }>;
}) {
  const params = await searchParams;
  const query = params.query ?? '';
  const activeStatus = (params.status as StatusFilter | undefined) ?? 'all';
  const activeView = params.view ?? 'all';
  const visibleColumns = params.columns?.split(',').filter(Boolean) ?? [
    'status',
    'quality',
    'missing',
    'publish',
    'updated',
  ];
  let allTours: SuperAdminTourRecord[] = [];

  try {
    allTours = await listSuperAdminTours();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <section className="workspace-header">
            <div>
              <span className="eyebrow">Catalog · Tours</span>
              <h1>Tour catalog workspace</h1>
            </div>
            <p className="workspace-copy">
              {error.message} Bring the storefront app online, then refresh to load the real tour
              inventory.
            </p>
          </section>
        </div>
      );
    }

    throw error;
  }

  const filteredTours = filterTours(allTours, query, activeStatus, activeView);
  const selectedTour =
    filteredTours.find((tour) => tour.id === params.tour) ?? filteredTours[0] ?? allTours[0];

  if (!selectedTour) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Catalog · Tours</span>
            <h1>Tour catalog workspace</h1>
          </div>
          <p className="workspace-copy">
            The admin gateway is connected, but there are no tour records available yet.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · Tours</span>
          <h1>Tour catalog workspace</h1>
        </div>
        <p className="workspace-copy">
          Operate tour readiness like a release system: use saved views, watch missing-content
          indicators, and push strategic records safely toward preview and publish.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/catalog/tours" className="catalog-search-form">
          <input
            type="text"
            name="query"
            defaultValue={query}
            placeholder="Search tours, cities, categories, publish posture"
          />
          <input type="hidden" name="status" value={activeStatus} />
          <input type="hidden" name="view" value={activeView} />
          <input type="hidden" name="columns" value={visibleColumns.join(',')} />
          <button type="submit">Search</button>
        </form>

        <div className="tour-studio-header-links">
          <Link href="/catalog/tours/new" className="control-primary-link">
            New tour
          </Link>
          <Link href="/governance/releases" className="control-secondary-link">
            Release lane
          </Link>
        </div>
      </section>

      <section className="workspace-panel studio-section">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Saved views</span>
            <h2>Strategic catalog slices</h2>
          </div>
        </div>

        <div className="filter-pills">
          {defaultTourCatalogSavedViews.map((view) => (
            <Link
              key={view.id}
              href={buildToursHref({
                query,
                status: activeStatus,
                view: view.id,
                columns: visibleColumns,
              })}
              className="filter-pill"
              data-active={activeView === view.id ? 'true' : 'false'}
            >
              {view.label}
            </Link>
          ))}
        </div>

        <div className="filter-pills">
          {filters.map((filter) => (
            <Link
              key={filter.value}
              href={buildToursHref({
                query,
                status: filter.value,
                view: activeView,
                columns: visibleColumns,
              })}
              className="filter-pill"
              data-active={activeStatus === filter.value ? 'true' : 'false'}
            >
              {filter.label}
            </Link>
          ))}
        </div>

        <div className="filter-pills">
          {availableColumns.map((column) => {
            const nextColumns = toggleColumn(visibleColumns, column.id);

            return (
              <Link
                key={column.id}
                href={buildToursHref({
                  query,
                  status: activeStatus,
                  view: activeView,
                  tour: selectedTour.id,
                  columns: nextColumns,
                })}
                className="filter-pill"
                data-active={visibleColumns.includes(column.id) ? 'true' : 'false'}
              >
                {column.label}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="catalog-workspace-grid">
        <article className="workspace-panel tours-list-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Live list</span>
              <h2>{filteredTours.length} tours in view</h2>
            </div>
            <form id="tour-batch-actions" action={updateToursBatchAction} className="inline-form">
              <select name="action" defaultValue="archive">
                <option value="archive">Archive selected</option>
                <option value="unarchive">Unarchive selected</option>
                <option value="mark-draft">Mark selected draft</option>
                <option value="mark-active">Mark selected active</option>
              </select>
              <button type="submit" className="control-secondary-link">
                Run bulk action
              </button>
            </form>
          </div>

          <div className="tour-table">
            {filteredTours.map((tour) => {
              const isSelected = selectedTour.id === tour.id;

              return (
                <article
                  key={tour.id}
                  className="tour-row"
                  data-selected={isSelected ? 'true' : 'false'}
                >
                  <Link
                    href={buildToursHref({
                      query,
                      status: activeStatus,
                      view: activeView,
                      columns: visibleColumns,
                      tour: tour.id,
                    })}
                  >
                    <div className="tour-row-main">
                      <div>
                        <strong>{tour.title}</strong>
                        <span>
                          {tour.city} · {tour.category} · owner {tour.ownerLabel}
                        </span>
                      </div>
                      <StatusBadge tone={tour.lifecycle}>{tour.lifecycle}</StatusBadge>
                    </div>

                    <div className="tour-row-detail">
                      <span>{tour.optionsCount} options</span>
                      <span>{tour.priceBand}</span>
                      <span>{tour.updatedLabel}</span>
                    </div>

                    <div className="meter-row">
                      <span>Readiness</span>
                      <div className="meter-track">
                        <div
                          className="meter-fill"
                          style={{ width: `${tour.readinessScore}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      <strong>{tour.readinessScore}</strong>
                    </div>

                    <div className="pill-row">
                      {visibleColumns.includes('status') ? (
                        <span className="filter-pill">{tour.statusLabel}</span>
                      ) : null}
                      {visibleColumns.includes('publish') ? (
                        <span className="filter-pill">{tour.publishStatus}</span>
                      ) : null}
                      {visibleColumns.includes('channel') ? (
                        <span className="filter-pill">{tour.channelMappingStatus}</span>
                      ) : null}
                      {visibleColumns.includes('owner') ? (
                        <span className="filter-pill">Owner: {tour.ownerLabel}</span>
                      ) : null}
                      {visibleColumns.includes('location') ? (
                        <span className="filter-pill">Location: {tour.city}</span>
                      ) : null}
                      {visibleColumns.includes('category') ? (
                        <span className="filter-pill">Category: {tour.category}</span>
                      ) : null}
                      {tour.hasScheduledRelease ? (
                        <span className="filter-pill">Scheduled release</span>
                      ) : null}
                    </div>

                    {visibleColumns.includes('missing') && tour.missingIndicators.length ? (
                      <ul className="support-list">
                        {tour.missingIndicators.slice(0, 3).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                  </Link>

                  <div className="inspector-actions">
                    <label className="studio-checkbox">
                      <input
                        form="tour-batch-actions"
                        type="checkbox"
                        name="tourId"
                        value={tour.id}
                      />
                      <span>Select for bulk action</span>
                    </label>
                    <Link href={`/catalog/tours/${tour.id}`} className="control-primary-link">
                      Open studio
                    </Link>
                    <form action={updateTourQuickAction} className="inline-form">
                      <input type="hidden" name="tourId" value={tour.id} />
                      <input type="hidden" name="action" value="duplicate" />
                      <button type="submit" className="control-secondary-link">
                        Duplicate
                      </button>
                    </form>
                    <form action={updateTourQuickAction} className="inline-form">
                      <input type="hidden" name="tourId" value={tour.id} />
                      <input
                        type="hidden"
                        name="action"
                        value={tour.statusLabel === 'Inactive' ? 'unarchive' : 'archive'}
                      />
                      <button type="submit" className="control-secondary-link">
                        {tour.statusLabel === 'Inactive' ? 'Unarchive' : 'Archive'}
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        </article>

        <aside className="workspace-panel inspector-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Inspector</span>
              <h2>{selectedTour.title}</h2>
            </div>
            <StatusBadge tone={selectedTour.lifecycle}>{selectedTour.lifecycle}</StatusBadge>
          </div>

          <p className="inspector-copy">{selectedTour.nextAction}</p>

          <div className="inspector-section">
            <span className="inspector-label">Release context</span>
            <div className="readiness-grid">
              {selectedTour.readiness.map((item) => (
                <div key={item.label} className="readiness-cell">
                  <span>{item.label}</span>
                  <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                </div>
              ))}
            </div>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Publish safety</span>
            <div className="studio-fact-stack">
              <div>
                <span>Publish status</span>
                <strong>{selectedTour.publishStatus}</strong>
              </div>
              <div>
                <span>Channel mapping</span>
                <strong>{selectedTour.channelMappingStatus}</strong>
              </div>
              <div>
                <span>Updated</span>
                <strong>{selectedTour.updatedLabel}</strong>
              </div>
            </div>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Highlights</span>
            <ul className="support-list">
              {selectedTour.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Missing-content indicators</span>
            <ul className="support-list">
              {selectedTour.missingIndicators.length ? (
                selectedTour.missingIndicators.map((indicator) => (
                  <li key={indicator}>{indicator}</li>
                ))
              ) : (
                <li>No major missing-content indicators are open.</li>
              )}
            </ul>
          </div>

          <div className="inspector-actions">
            <Link href={`/catalog/tours/${selectedTour.id}`} className="control-primary-link">
              Open tour studio
            </Link>
            <Link
              href={`/catalog/tours/${selectedTour.id}/preview`}
              className="control-secondary-link"
            >
              Open preview
            </Link>
            <Link
              href={`/catalog/options?tour=${selectedTour.id}`}
              className="control-secondary-link"
            >
              Open options studio
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
