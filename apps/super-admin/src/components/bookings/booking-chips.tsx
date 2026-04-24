import { SeverityBadge } from '@/components/ui/control-plane-primitives';
import type {
  BookingIssue,
  BookingIssueSeverity,
  BookingRecord,
  BookingStatus,
  CancellationStatus,
} from '@/lib/super-admin-bookings-data';

export function BookingStatusChip({ status }: { status: BookingStatus }) {
  const labels: Record<BookingStatus, string> = {
    confirmed: 'Confirmed',
    pending: 'Pending',
    cancelled: 'Cancelled',
    completed: 'Completed',
    refunded: 'Refunded',
  };
  return (
    <span className="booking-status" data-status={status}>
      {labels[status]}
    </span>
  );
}

export function CancellationStatusChip({ status }: { status: CancellationStatus }) {
  const labels: Record<CancellationStatus, string> = {
    active: 'Active',
    cancelled: 'Cancelled',
    refunded: 'Refunded',
  };
  return (
    <span className="booking-cancellation-chip" data-status={status}>
      {labels[status]}
    </span>
  );
}

function toSeverity(issue: BookingIssueSeverity): 'blocker' | 'warning' | 'info' {
  if (issue === 'issue') return 'blocker';
  return issue;
}

export function BookingIssueBadge({ issue }: { issue: BookingIssue | null }) {
  if (!issue) {
    return <span className="booking-issue-empty">Clear</span>;
  }
  return <SeverityBadge severity={toSeverity(issue.severity)}>{issue.title}</SeverityBadge>;
}

// ─── SLA Badge ────────────────────────────────────────────────────────────────
// Time-based urgency indicator for bookings that need attention.

type SlaLevel = 'critical' | 'overdue' | 'due-soon' | 'on-track';

const SLA_THRESHOLDS = {
  pending: { critical: 8 * 60, overdue: 4 * 60, dueSoon: 2 * 60 },
  confirmed: { critical: 48 * 60, overdue: 24 * 60, dueSoon: 12 * 60 },
} as const;

function computeSla(
  booking: BookingRecord,
  nowMs: number
): { level: SlaLevel; label: string } | null {
  if (booking.status !== 'pending' && booking.status !== 'confirmed') return null;
  if (booking.issues.length === 0 && booking.status === 'confirmed') return null;

  const thresholds = SLA_THRESHOLDS[booking.status];
  const ageMinutes = Math.round((nowMs - new Date(booking.createdAt).getTime()) / 60000);

  if (ageMinutes >= thresholds.critical) {
    return { level: 'critical', label: 'SLA critical' };
  }
  if (ageMinutes >= thresholds.overdue) {
    return { level: 'overdue', label: 'SLA overdue' };
  }
  if (ageMinutes >= thresholds.dueSoon) {
    return { level: 'due-soon', label: 'SLA due soon' };
  }
  return { level: 'on-track', label: 'On track' };
}

export function SlaBadge({ booking, nowMs }: { booking: BookingRecord; nowMs: number }) {
  const sla = computeSla(booking, nowMs);
  if (!sla) return null;

  return (
    <span className="sla-badge" data-sla={sla.level} aria-label={sla.label}>
      {sla.label}
    </span>
  );
}
