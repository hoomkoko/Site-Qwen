'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface RecentBookingsTableProps {
  bookings: any[];
  formatPrice: (price: number) => string;
  onStatusChange: (id: string, status: string) => void;
  onViewAll: () => void;
}

export default function RecentBookingsTable({ bookings, formatPrice, onStatusChange, onViewAll }: RecentBookingsTableProps) {
  return (
    <div className="data-card" style={{ marginTop: '2rem' }}>
      <div className="card-header">
        <h2>Recent Bookings</h2>
        <button className="btn-text" onClick={onViewAll}>View All</button>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr><th>Order / Customer</th><th>Tour</th><th>Date</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {bookings.slice(0, 5).map((b: any) => (
              <tr key={b.id}>
                <td>
                  <strong>{b.orderId || `#${String(b.id).slice(-6)}`}</strong>
                  <br /><small>{b.user?.name || 'Guest'}</small>
                </td>
                <td>{b.tour?.title || 'Unknown'}</td>
                <td>{b.date ? new Date(b.date).toLocaleDateString() : 'N/A'}</td>
                <td>{formatPrice(b.totalPrice || 0)}</td>
                <td>
                  <select
                    className={`status-select-inline ${b.status?.toLowerCase()}`}
                    value={b.status}
                    onChange={e => onStatusChange(b.id, e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center' }}>No bookings found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
