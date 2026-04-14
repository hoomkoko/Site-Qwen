import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
  SeverityBadge,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getAvailabilityWorkspaceData } from '@/lib/super-admin-control-data';

function toneForAvailability(status: 'available' | 'limited' | 'soldout' | 'blocked') {
  if (status === 'available') return 'ready';
  if (status === 'limited') return 'watch';
  if (status === 'soldout') return 'blocked';
  return 'blocked';
}

function toSeverity(status: 'available' | 'limited' | 'soldout' | 'blocked') {
  if (status === 'available') return 'info' as const;
  if (status === 'limited') return 'warning' as const;
  return 'blocker' as const;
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
        <ControlPageHeader
          eyebrow="Pricing & Inventory / Availability"
          title="Availability workspace"
          description="Availability windows are currently unavailable."
        />
        <ErrorState title="Availability data unavailable" description={workspace.message} />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Pricing & Inventory / Availability"
          title="Availability workspace"
          description="No tours are currently available for inventory posture analysis."
        />
        <EmptyState
          title="No inventory windows found"
          description="Create tour inventory first, then return to monitor capacity posture."
        />
      </div>
    );
  }

  const riskRows = workspace.rows.filter((row) => row.status !== 'available');
  const blockedRows = workspace.rows.filter((row) => row.status === 'blocked').length;
  const soldOutRows = workspace.rows.filter((row) => row.status === 'soldout').length;
  const limitedRows = workspace.rows.filter((row) => row.status === 'limited').length;
  const averageLoad =
    workspace.rows.length > 0
      ? Math.round(
          workspace.rows.reduce((sum, row) => sum + row.loadPct, 0) / workspace.rows.length
        )
      : 0;
  const mostConstrained =
    workspace.rows.find((row) => row.status === 'blocked') ??
    workspace.rows.find((row) => row.status === 'soldout') ??
    workspace.rows.find((row) => row.status === 'limited') ??
    workspace.rows[0];

  return (
    <div className="workspace-page cp-availability-page">
      <ControlPageHeader
        eyebrow="Pricing & Inventory / Availability"
        title="Availability workspace"
        description="Monitor a calendar-first inventory posture, isolate constrained dates, and move quickly from detection to corrective action."
        meta={`${workspace.selectedTour.title} | ${workspace.window.from} -> ${workspace.window.to}`}
        actions={
          <>
            <Link
              href={`/catalog/tours/${workspace.selectedTour.id}`}
              className="control-secondary-link"
            >
              Open tour
            </Link>
            <Link href="/catalog/options" className="control-secondary-link">
              Options workspace
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Available days"
          value={workspace.statusCounts.available}
          support="Healthy bookable windows"
          tone="success"
        />
        <MetricBlock
          label="Limited days"
          value={limitedRows}
          support="Approaching low inventory"
          tone={limitedRows > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Sold out / blocked"
          value={soldOutRows + blockedRows}
          support="Requires intervention before release"
          tone={soldOutRows + blockedRows > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Average load"
          value={`${averageLoad}%`}
          support="Across rolling window"
          tone="info"
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <form action="/pricing-inventory/availability" className="cp-governance-toolbar-form">
            <div className="cp-governance-filter-field">
              <label htmlFor="availability-tour">Tour context</label>
              <select id="availability-tour" name="tour" defaultValue={workspace.selectedTour.id}>
                {workspace.tours.map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.title}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Load window
            </button>
          </form>
        }
        trailing={
          <div className="cp-governance-toolbar-actions">
            <StatusBadge tone={workspace.selectedTour.lifecycle}>
              {workspace.selectedTour.lifecycle}
            </StatusBadge>
            <Link href="/pricing-inventory/pricing-rules" className="control-secondary-link">
              Pricing rules
            </Link>
          </div>
        }
      />

      <section className="workspace-panel cp-availability-alert-rail">
        <ControlSectionHeader
          title="Inventory attention rail"
          description="Constrained dates are elevated to blocker, warning, and watch states."
        />
        {riskRows.length > 0 ? (
          <ul className="cp-availability-alert-list">
            {riskRows.slice(0, 8).map((row) => (
              <li key={row.date}>
                <div>
                  <strong>{row.dayLabel}</strong>
                  <span>
                    {row.availableSlots} open | {row.bookedSlots} booked | {row.heldSlots} held
                  </span>
                </div>
                <SeverityBadge severity={toSeverity(row.status)}>{row.status}</SeverityBadge>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No constrained dates"
            description="Current availability window is fully healthy."
          />
        )}
      </section>

      <section className="workspace-grid cp-availability-main-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Calendar posture"
            description="Dense day cells preserve scan speed while keeping load and note context visible."
          />
          <div className="cp-availability-calendar">
            {workspace.rows.map((row) => (
              <article key={row.date} className="cp-availability-day" data-status={row.status}>
                <header>
                  <strong>{row.dayLabel}</strong>
                  <StatusBadge tone={toneForAvailability(row.status)}>{row.status}</StatusBadge>
                </header>
                <dl>
                  <div>
                    <dt>Load</dt>
                    <dd>{row.loadPct}%</dd>
                  </div>
                  <div>
                    <dt>Open</dt>
                    <dd>{row.availableSlots}</dd>
                  </div>
                  <div>
                    <dt>Booked</dt>
                    <dd>{row.bookedSlots}</dd>
                  </div>
                  <div>
                    <dt>Held</dt>
                    <dd>{row.heldSlots}</dd>
                  </div>
                </dl>
                {row.note ? <p>{row.note}</p> : null}
              </article>
            ))}
          </div>
        </article>

        <aside className="workspace-panel cp-availability-inspector">
          <ControlSectionHeader
            title="Constrained date inspector"
            description="Most constrained date is surfaced for immediate operational action."
          />
          <div className="cp-availability-inspector-stack">
            <div>
              <span>Date</span>
              <strong>{mostConstrained?.dayLabel ?? 'N/A'}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{mostConstrained?.status ?? 'n/a'}</strong>
            </div>
            <div>
              <span>Open slots</span>
              <strong>{mostConstrained?.availableSlots ?? 0}</strong>
            </div>
            <div>
              <span>Load</span>
              <strong>{mostConstrained?.loadPct ?? 0}%</strong>
            </div>
            <div>
              <span>Blackout posture</span>
              <strong>
                {mostConstrained?.status === 'blocked' ? 'Blocked window' : 'No full blackout'}
              </strong>
            </div>
            <div>
              <span>Alert</span>
              <strong>
                {mostConstrained?.status === 'blocked' || mostConstrained?.status === 'soldout'
                  ? 'Escalate inventory'
                  : mostConstrained?.status === 'limited'
                    ? 'Watch and rebalance'
                    : 'Stable'}
              </strong>
            </div>
          </div>
          {mostConstrained?.note ? (
            <p className="cp-governance-note">{mostConstrained.note}</p>
          ) : null}
          <div className="inspector-actions">
            <Link href="/catalog/options" className="control-secondary-link">
              Review option capacity
            </Link>
            <Link href="/governance/releases" className="control-secondary-link">
              Check release impact
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
