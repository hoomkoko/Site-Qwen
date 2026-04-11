import Link from 'next/link';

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

function buildToursHref({
  query,
  status,
  tour,
}: {
  query?: string;
  status?: string;
  tour?: string;
}) {
  const params = new URLSearchParams();

  if (query) params.set('query', query);
  if (status && status !== 'all') params.set('status', status);
  if (tour) params.set('tour', tour);

  const queryString = params.toString();
  return queryString ? `/catalog/tours?${queryString}` : '/catalog/tours';
}

function filterTours(
  records: readonly SuperAdminTourRecord[],
  query: string,
  status: StatusFilter
) {
  const normalizedQuery = query.trim().toLowerCase();

  return records.filter((tour) => {
    const matchesStatus = status === 'all' ? true : tour.lifecycle === status;
    const matchesQuery = normalizedQuery
      ? [tour.title, tour.city, tour.category, tour.statusLabel].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        )
      : true;

    return matchesStatus && matchesQuery;
  });
}

export default async function ToursCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    query?: string;
    status?: string;
    tour?: string;
  }>;
}) {
  const params = await searchParams;
  const query = params.query ?? '';
  const activeStatus = (params.status as StatusFilter | undefined) ?? 'all';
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

  const filteredTours = filterTours(allTours, query, activeStatus);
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
          Operate tour readiness like a release system: filter the catalog, inspect one record, and
          decide whether it is safe to preview, validate, or publish.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/catalog/tours" className="catalog-search-form">
          <input
            type="text"
            name="query"
            defaultValue={query}
            placeholder="Search tours, cities, categories"
          />
          <input type="hidden" name="status" value={activeStatus} />
          <button type="submit">Search</button>
        </form>

        <div className="filter-pills">
          {filters.map((filter) => (
            <Link
              key={filter.value}
              href={buildToursHref({ query, status: filter.value })}
              className="filter-pill"
              data-active={activeStatus === filter.value ? 'true' : 'false'}
            >
              {filter.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="catalog-workspace-grid">
        <article className="workspace-panel tours-list-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Live list</span>
              <h2>{filteredTours.length} tour records in view</h2>
            </div>
            <Link href="/releases" className="panel-link">
              Review release queue
            </Link>
          </div>

          <div className="tour-table">
            {filteredTours.map((tour) => {
              const isSelected = selectedTour.id === tour.id;

              return (
                <Link
                  key={tour.id}
                  href={buildToursHref({ query, status: activeStatus, tour: tour.id })}
                  className="tour-row"
                  data-selected={isSelected ? 'true' : 'false'}
                >
                  <div className="tour-row-main">
                    <div>
                      <strong>{tour.title}</strong>
                      <span>
                        {tour.city} · {tour.category}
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
                </Link>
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
            <span className="inspector-label">Readiness checklist</span>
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
            <span className="inspector-label">Highlights</span>
            <ul className="support-list">
              {selectedTour.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Release context</span>
            <div className="inspector-facts">
              <div>
                <span>Status</span>
                <strong>{selectedTour.statusLabel}</strong>
              </div>
              <div>
                <span>Updated</span>
                <strong>{selectedTour.updatedLabel}</strong>
              </div>
              <div>
                <span>Price band</span>
                <strong>{selectedTour.priceBand}</strong>
              </div>
              <div>
                <span>Demand signals</span>
                <strong>
                  {selectedTour.bookingsCount} bookings · {selectedTour.wishlistCount} wishlists
                </strong>
              </div>
            </div>
          </div>

          <div className="inspector-actions">
            <Link href="/releases" className="control-primary-link">
              Open release workspace
            </Link>
            <Link href="/audit" className="control-secondary-link">
              Review audit trail
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
