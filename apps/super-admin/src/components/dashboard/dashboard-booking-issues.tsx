import Link from 'next/link';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type {
  BookingRecord,
  BookingIssue,
  BookingIssueSeverity,
} from '@/lib/super-admin-bookings-data';

function toDashboardSeverity(issue: BookingIssueSeverity): 'blocker' | 'warning' | 'info' {
  if (issue === 'issue') return 'blocker';
  return issue;
}

function ageLabel(iso?: string | null) {
  if (!iso) return '-';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '-';
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 60) return `${Math.max(0, mins)}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

interface BookingIssueEntry extends BookingIssue {
  booking: BookingRecord;
}

export function DashboardBookingIssues({ issues }: { issues: BookingIssueEntry[] }) {
  if (issues.length === 0) {
    return (
      <section className="ds-booking-issues" aria-label="Booking issues">
        <div className="ds-section-header">
          <h2>Booking issues</h2>
          <Link href="/bookings" className="panel-link">
            Open booking operations
          </Link>
        </div>
        <p className="ds-section-empty">Booking operations are currently healthy.</p>
      </section>
    );
  }

  return (
    <section className="ds-booking-issues" aria-label="Booking issues">
      <div className="ds-section-header">
        <h2>Booking issues ({issues.length})</h2>
        <Link href="/bookings" className="panel-link">
          Open booking operations
        </Link>
      </div>
      <div className="data-table-wrapper">
        <table className="data-table ds-issues-table" aria-label="Booking issues">
          <caption className="sr-only">Booking issues table</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 90 }}>
                Ref
              </th>
              <th scope="col">Customer</th>
              <th scope="col" style={{ width: 140 }}>
                Issue
              </th>
              <th scope="col" style={{ width: 120 }}>
                Status
              </th>
              <th scope="col" style={{ width: 56 }}>
                Age
              </th>
              <th scope="col" style={{ width: 80 }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {issues.slice(0, 10).map((entry) => (
              <tr key={entry.booking.id}>
                <td>
                  <span className="ds-booking-ref">{entry.booking.reference}</span>
                </td>
                <td>
                  <div>
                    <strong>{entry.booking.customerName}</strong>
                    <span className="ds-table-meta">{entry.booking.customerEmail}</span>
                  </div>
                </td>
                <td>
                  <SeverityBadge severity={toDashboardSeverity(entry.severity)}>
                    {entry.title}
                  </SeverityBadge>
                </td>
                <td>
                  <span className="ds-table-meta">{entry.detail}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{ageLabel(entry.booking.createdAt)}</span>
                </td>
                <td>
                  <Link href={`/bookings/${entry.booking.id}`} className="control-secondary-link">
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
