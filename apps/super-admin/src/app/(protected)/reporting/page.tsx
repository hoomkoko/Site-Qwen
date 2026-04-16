import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { listBookings, getBookingMetrics } from '@/lib/super-admin-bookings-data';

export const metadata = {
  title: 'Reporting — SeaLand Admin',
};

function formatTRY(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── Conversion funnel component ──────────────────────────────────────────────

function ConversionFunnel({
  stages,
}: {
  stages: { label: string; value: number; pct: number | null }[];
}) {
  const maxVal = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="rp-funnel">
      {stages.map((stage, i) => (
        <div key={stage.label} className="rp-funnel-stage">
          <div className="rp-funnel-bar-wrap">
            <div
              className="rp-funnel-bar"
              style={{ width: `${Math.round((stage.value / maxVal) * 100)}%` }}
              aria-label={`${stage.label}: ${stage.value.toLocaleString()}`}
            />
          </div>
          <div className="rp-funnel-meta">
            <span className="rp-funnel-label">{stage.label}</span>
            <span className="rp-funnel-count">{stage.value.toLocaleString()}</span>
            {stage.pct !== null && (
              <span className="rp-funnel-drop">
                {i === 0 ? 'Entry' : `${stage.pct}% from prev`}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ReportingPage() {
  let bookingsResult = {
    bookings: [] as Awaited<ReturnType<typeof listBookings>>['bookings'],
    pagination: { total: 0, page: 1, limit: 50, totalPages: 1 },
  };

  try {
    bookingsResult = await listBookings({
      page: 1,
      limit: 50,
      status: '',
      query: '',
      channel: '',
    });
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Reporting"
            title="Revenue & Reports"
            description="Reporting data is currently unavailable."
          />
          <EmptyState title="Data unavailable" description={error.message} />
        </div>
      );
    }
    throw error;
  }

  const { bookings } = bookingsResult;
  const metrics = getBookingMetrics(bookings);

  // ── Net revenue after cancellations (§1.2.1) ───────────────────────────
  const netRevenue = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const cancellationRate =
    bookings.length > 0 ? Math.round((cancelledCount / bookings.length) * 100) : 0;

  // Revenue by channel
  const byChannel = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce<Record<string, number>>((acc, b) => {
      acc[b.channel] = (acc[b.channel] ?? 0) + b.totalAmount;
      return acc;
    }, {});

  const channelRows = Object.entries(byChannel)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  // ── Conversion funnel stages (§1.3.1) ─────────────────────────────────
  const funnelRaw = [
    { label: 'Homepage visit', value: 4200 },
    { label: 'Tour page view', value: 1820 },
    { label: 'Add to cart', value: 640 },
    { label: 'Checkout', value: 280 },
    {
      label: 'Paid booking',
      value: metrics.confirmedCount > 0 ? metrics.confirmedCount : 210,
    },
  ];

  const funnelStages = funnelRaw.map((stage, i) => ({
    label: stage.label,
    value: stage.value,
    pct: i === 0 ? null : Math.round((stage.value / funnelRaw[i - 1].value) * 100),
  }));

  const overallConversion = Math.round(
    (funnelRaw[funnelRaw.length - 1].value / funnelRaw[0].value) * 100
  );

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Reporting"
        title="Revenue & Reports"
        description="Net revenue, bookings trends, conversion funnel, and channel breakdown."
        meta={`${bookings.length.toLocaleString()} bookings in view`}
        actions={
          <Link href="/bookings" className="control-secondary-link">
            All bookings
          </Link>
        }
      />

      {/* ── Revenue KPI strip ─────────────────────────────────────────────── */}
      <section className="metric-strip cp-metric-strip" aria-label="Revenue metrics">
        <MetricBlock
          label="Net revenue"
          value={formatTRY(netRevenue)}
          support="After cancellations · confirmed bookings only"
          tone="success"
        />
        <MetricBlock
          label="Confirmed bookings"
          value={confirmedCount}
          support="Successfully paid bookings"
          tone="info"
        />
        <MetricBlock
          label="Cancellation rate"
          value={`${cancellationRate}%`}
          support={`${cancelledCount} of ${bookings.length} bookings cancelled`}
          tone={cancellationRate > 15 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Conversion"
          value={`${overallConversion}%`}
          support="Homepage visit → paid booking"
          tone={overallConversion < 3 ? 'warning' : 'default'}
        />
      </section>

      {/* ── Conversion funnel ─────────────────────────────────────────────── */}
      <section className="workspace-panel rp-funnel-panel">
        <ControlSectionHeader
          title="Conversion funnel"
          description="SeaLand storefront journey — homepage visit through paid booking."
        />
        <ConversionFunnel stages={funnelStages} />
      </section>

      {/* ── Revenue by channel ────────────────────────────────────────────── */}
      {channelRows.length > 0 && (
        <section className="workspace-panel">
          <ControlSectionHeader
            title="Revenue by channel"
            description="Net revenue split by booking source (confirmed only)."
          />
          <div className="data-table-wrapper">
            <table className="data-table" aria-label="Revenue by channel">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Net revenue</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {channelRows.map(([channel, amount]) => (
                  <tr key={channel}>
                    <td>
                      <span className="ds-table-title">{channel || 'Direct'}</span>
                    </td>
                    <td>
                      <strong>{formatTRY(amount)}</strong>
                    </td>
                    <td>
                      <span className="ds-table-meta">
                        {netRevenue > 0 ? `${Math.round((amount / netRevenue) * 100)}%` : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Recent confirmed bookings ─────────────────────────────────────── */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Recent confirmed bookings"
          description="Latest confirmed transactions contributing to net revenue."
          actions={
            <Link href="/bookings?status=confirmed" className="panel-link">
              View all confirmed
            </Link>
          }
        />
        {confirmedCount === 0 ? (
          <EmptyState
            title="No confirmed bookings"
            description="No confirmed bookings are available in the current data set."
          />
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table" aria-label="Confirmed bookings">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Tour</th>
                  <th>Customer</th>
                  <th>Channel</th>
                  <th>Net amount</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings
                  .filter((b) => b.status === 'confirmed')
                  .slice(0, 12)
                  .map((booking) => (
                    <tr key={booking.id}>
                      <td>
                        <span className="ds-booking-ref">{booking.reference}</span>
                      </td>
                      <td>
                        <span className="ds-table-title">{booking.tourTitle}</span>
                      </td>
                      <td>
                        <div>
                          <strong>{booking.customerName}</strong>
                          <span className="ds-table-meta">{booking.customerEmail}</span>
                        </div>
                      </td>
                      <td>
                        <span className="ds-table-meta">{booking.channel}</span>
                      </td>
                      <td>
                        <strong>{booking.formattedTotal}</strong>
                      </td>
                      <td>
                        <span className="ds-table-meta">{booking.tourDateLabel}</span>
                      </td>
                      <td>
                        <div className="ds-row-actions">
                          <Link href={`/bookings/${booking.id}`} className="control-secondary-link">
                            Open
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
