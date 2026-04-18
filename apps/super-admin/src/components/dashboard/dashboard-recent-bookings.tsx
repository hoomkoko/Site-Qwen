import Link from 'next/link';

import type { BookingRecord } from '@/lib/super-admin-bookings-data';
import { bookingNetAmount } from '@/lib/super-admin-analytics';

function formatTRY(value: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value);
}

export function DashboardRecentBookings({ bookings }: { bookings: BookingRecord[] }) {
  if (bookings.length === 0) {
    return (
      <section className="ds-recent-bookings" aria-label="Recent bookings">
        <div className="ds-section-header">
          <h2>Recent bookings</h2>
          <Link href="/bookings" className="panel-link">
            All bookings
          </Link>
        </div>
        <p className="ds-section-empty">No bookings in the current range.</p>
      </section>
    );
  }

  return (
    <section className="ds-recent-bookings" aria-label="Recent bookings">
      <div className="ds-section-header">
        <h2>Recent bookings</h2>
        <Link href="/bookings" className="panel-link">
          All bookings
        </Link>
      </div>
      <div className="data-table-wrapper">
        <table className="data-table ds-recent-bookings-table" aria-label="Recent bookings">
          <caption className="sr-only">Recent bookings table</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 88 }}>
                Ref
              </th>
              <th scope="col" style={{ width: 160 }}>
                Customer
              </th>
              <th scope="col" style={{ width: 160 }}>
                Tour
              </th>
              <th scope="col" style={{ width: 80 }}>
                Amount
              </th>
              <th scope="col" style={{ width: 88 }}>
                Payment
              </th>
              <th scope="col" style={{ width: 88 }}>
                Status
              </th>
              <th scope="col" style={{ width: 96 }}>
                Date
              </th>
              <th scope="col" style={{ width: 60 }}>
                Open
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.slice(0, 12).map((b) => (
              <tr key={b.id}>
                <td>
                  <span className="ds-booking-ref">{b.reference}</span>
                </td>
                <td>
                  <div>
                    <strong>{b.customerName}</strong>
                    <span className="ds-table-meta">{b.customerEmail}</span>
                  </div>
                </td>
                <td>
                  <span className="ds-table-title">{b.tourTitle}</span>
                </td>
                <td>
                  <strong>{formatTRY(bookingNetAmount(b))}</strong>
                </td>
                <td>
                  <span className="ds-table-meta">{b.paymentStatus}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{b.status}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{b.createdAtLabel}</span>
                </td>
                <td>
                  <Link href={`/bookings/${b.id}`} className="control-secondary-link">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
