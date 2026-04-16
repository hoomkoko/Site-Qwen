import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import {
  bookingNetAmount,
  buildStorefrontFunnelStages,
  calculateNetRevenueAfterCancellation,
  inferStorefrontFunnelCounts,
} from '@/lib/super-admin-analytics';
import { listBookings } from '@/lib/super-admin-bookings-data';

export const metadata = {
  title: 'Reporting - SeaLand Admin',
};

function formatTRY(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

function ConversionFunnel({ stages }: { stages: ReturnType<typeof buildStorefrontFunnelStages> }) {
  const maxVal = Math.max(...stages.map((stage) => stage.count), 1);
  return (
    <div className="rp-funnel">
      {stages.map((stage, index) => (
        <div key={stage.key} className="rp-funnel-stage">
          <div className="rp-funnel-bar-wrap">
            <div
              className="rp-funnel-bar"
              style={{ width: `${Math.round((stage.count / maxVal) * 100)}%` }}
              aria-label={`${stage.label}: ${stage.count.toLocaleString()}`}
            />
          </div>
          <div className="rp-funnel-meta">
            <span className="rp-funnel-label">{stage.label}</span>
            <span className="rp-funnel-count">{stage.count.toLocaleString()}</span>
            {index === 0 ? (
              <span className="rp-funnel-drop">Entry stage</span>
            ) : (
              <span className="rp-funnel-drop">
                Drop-off: {stage.dropOffFromPrevious?.toLocaleString() ?? 0} (
                {stage.dropOffPctFromPrevious ?? 0}%)
                <br />
                Conversion: {stage.conversionPctFromPrevious ?? 0}% from previous
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function ReportingPage({
  searchParams,
}: {
  searchParams: Promise<{ dateFrom?: string; dateTo?: string }>;
}) {
  const params = await searchParams;

  let bookingsResult = {
    bookings: [] as Awaited<ReturnType<typeof listBookings>>['bookings'],
    pagination: { total: 0, page: 1, limit: 50, totalPages: 1 },
  };

  try {
    bookingsResult = await listBookings({
      page: 1,
      limit: 120,
      status: '',
      query: '',
      channel: '',
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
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

  const netRevenue = calculateNetRevenueAfterCancellation(bookings);
  const paidBookings = bookings.filter((booking) => booking.status === 'confirmed').length;
  const cancelledBookings = bookings.filter((booking) => booking.status === 'cancelled').length;
  const cancellationRate = bookings.length
    ? Math.round((cancelledBookings / bookings.length) * 100)
    : 0;

  const funnelCounts = inferStorefrontFunnelCounts(bookings);
  const funnelStages = buildStorefrontFunnelStages(funnelCounts);
  const overallConversion = funnelCounts.homepageVisit
    ? Math.round((funnelCounts.paidBooking / funnelCounts.homepageVisit) * 100)
    : 0;

  const byChannel = bookings.reduce<Record<string, number>>((accumulator, booking) => {
    const channelKey = booking.channel || 'direct';
    accumulator[channelKey] = (accumulator[channelKey] ?? 0) + bookingNetAmount(booking);
    return accumulator;
  }, {});
  const channelRows = Object.entries(byChannel)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 8);

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Reporting"
        title="Revenue & Reports"
        description="Net revenue after cancellation, storefront conversion funnel, and channel contribution."
        meta={`${bookings.length.toLocaleString()} bookings in view`}
        actions={
          <Link href="/bookings" className="control-secondary-link">
            All bookings
          </Link>
        }
      />

      <section className="metric-strip cp-metric-strip" aria-label="Reporting KPIs">
        <MetricBlock
          label="Net revenue"
          value={formatTRY(netRevenue)}
          support="Primary metric: cancellation-adjusted net revenue"
          tone="success"
        />
        <MetricBlock
          label="Paid bookings"
          value={paidBookings}
          support="Paid booking stage count"
          tone="info"
        />
        <MetricBlock
          label="Cancellation rate"
          value={`${cancellationRate}%`}
          support={`${cancelledBookings} cancelled of ${bookings.length}`}
          tone={cancellationRate > 15 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Overall conversion"
          value={`${overallConversion}%`}
          support="Homepage visit -> paid booking"
          tone={overallConversion < 3 ? 'warning' : 'default'}
        />
      </section>

      <section className="workspace-panel rp-funnel-panel">
        <ControlSectionHeader
          title="Storefront conversion funnel"
          description="Homepage visit, tour page view, add to cart, checkout, paid booking."
        />
        <ConversionFunnel stages={funnelStages} />
      </section>

      {channelRows.length > 0 && (
        <section className="workspace-panel">
          <ControlSectionHeader
            title="Revenue by channel"
            description="Secondary metric: channel-level booking amount share."
          />
          <div className="data-table-wrapper">
            <table className="data-table" aria-label="Revenue by channel">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Amount</th>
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
                        {netRevenue !== 0
                          ? `${Math.round((amount / Math.max(Math.abs(netRevenue), 1)) * 100)}%`
                          : '-'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
