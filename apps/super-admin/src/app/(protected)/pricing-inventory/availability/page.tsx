import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getAvailabilityWorkspaceData } from '@/lib/super-admin-control-data';

function toneForAvailability(status: 'available' | 'limited' | 'soldout' | 'blocked') {
  if (status === 'available') return 'ready';
  if (status === 'limited') return 'watch';
  return 'blocked';
}

export default async function AvailabilityPage({
  searchParams,
}: {
  searchParams: Promise<{ tour?: string }>;
}) {
  const params = await searchParams;
  const workspace = await getAvailabilityWorkspaceData({ tourId: params.tour }).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Pricing & Inventory · Availability</span>
            <h1>Availability control</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect
            inventory posture across upcoming booking windows.
          </p>
        </section>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Pricing & Inventory · Availability</span>
            <h1>Availability control</h1>
          </div>
          <p className="workspace-copy">
            No tours are available for availability analysis yet. Create catalog inventory first.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Pricing & Inventory · Availability</span>
          <h1>Availability control</h1>
        </div>
        <p className="workspace-copy">
          Option and booking windows are tracked through a rolling 14-day posture view for each
          tour.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/pricing-inventory/availability" className="catalog-search-form">
          <select name="tour" defaultValue={workspace.selectedTour.id}>
            {workspace.tours.map((tour) => (
              <option key={tour.id} value={tour.id}>
                {tour.title}
              </option>
            ))}
          </select>
          <button type="submit">Load</button>
        </form>

        <div className="tour-studio-header-links">
          <Link
            href={`/catalog/tours/${workspace.selectedTour.id}`}
            className="control-secondary-link"
          >
            Open selected tour
          </Link>
          <Link href="/catalog/options" className="control-primary-link">
            Open options
          </Link>
        </div>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Window</span>
          <strong>
            {workspace.window.from} → {workspace.window.to}
          </strong>
          <small>Rolling availability horizon for the selected tour.</small>
        </article>
        <article className="metric-tile">
          <span>Available days</span>
          <strong>{workspace.statusCounts.available}</strong>
          <small>Days with healthy slot availability.</small>
        </article>
        <article className="metric-tile">
          <span>Limited days</span>
          <strong>{workspace.statusCounts.limited}</strong>
          <small>Days approaching low-inventory threshold.</small>
        </article>
        <article className="metric-tile">
          <span>Sold out / blocked</span>
          <strong>{workspace.statusCounts.soldout + workspace.statusCounts.blocked}</strong>
          <small>Days requiring inventory intervention before release pushes.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Selected tour</span>
            <h2>{workspace.selectedTour.title}</h2>
          </div>
          <StatusBadge tone={workspace.selectedTour.lifecycle}>
            {workspace.selectedTour.lifecycle}
          </StatusBadge>
        </div>

        <div className="stack-list">
          {workspace.rows.map((row) => (
            <div key={row.date} className="stack-row">
              <div className="stack-row-copy">
                <strong>{row.dayLabel}</strong>
                <span>
                  {row.availableSlots} open · {row.bookedSlots} booked · {row.heldSlots} held
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={toneForAvailability(row.status)}>{row.status}</StatusBadge>
                <small>
                  {row.loadPct}% load
                  {row.note ? ` · ${row.note}` : ''}
                </small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
