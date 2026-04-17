import Link from 'next/link';
import { notFound } from 'next/navigation';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import {
  getBookingDetail,
  type BookingIssueSeverity,
  type BookingStatus,
  type CancellationStatus,
} from '@/lib/super-admin-bookings-data';

import {
  cancelBookingAction,
  confirmBookingAction,
  flagBookingAction,
  resendConfirmationAction,
} from '../actions';

interface PageProps {
  params: Promise<{ bookingId: string }>;
}

function StatusChip({ status }: { status: BookingStatus }) {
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

function CancellationChip({ status }: { status: CancellationStatus }) {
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

export default async function BookingDetailPage({ params }: PageProps) {
  await requireSuperAdminSession();
  const { bookingId } = await params;

  let booking;
  try {
    booking = await getBookingDetail(bookingId);
  } catch {
    notFound();
  }

  const idle = { status: 'idle' as const, message: '' };
  async function confirmBookingFormAction(formData: FormData) {
    'use server';
    await confirmBookingAction(idle, formData);
  }

  async function resendConfirmationFormAction(formData: FormData) {
    'use server';
    await resendConfirmationAction(idle, formData);
  }

  async function flagBookingFormAction(formData: FormData) {
    'use server';
    await flagBookingAction(idle, formData);
  }

  async function cancelBookingFormAction(formData: FormData) {
    'use server';
    await cancelBookingAction(idle, formData);
  }

  return (
    <div className="workspace-page cp-booking-detail-page">
      <div className="booking-detail-back-row">
        <Link href="/bookings" className="control-ghost-button booking-detail-back-link">
          Back to bookings
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="booking-detail-title">{booking.tourTitle}</h1>
          <div className="booking-detail-reference-row">
            <span className="booking-reference-code">{booking.reference}</span>
            <StatusChip status={booking.status} />
            {booking.flagged && <span className="booking-flag-badge">Flagged for review</span>}
          </div>
        </div>
        <div className="page-header-actions">
          {booking.status === 'pending' && (
            <form action={confirmBookingFormAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="control-primary-link">
                Confirm booking
              </button>
            </form>
          )}
          <form action={resendConfirmationFormAction}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <button type="submit" className="control-secondary-link">
              Resend confirmation
            </button>
          </form>
          <form action={flagBookingFormAction}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <input type="hidden" name="flagged" value={String(!booking.flagged)} />
            <button type="submit" className="control-ghost-button">
              {booking.flagged ? 'Remove flag' : 'Flag for review'}
            </button>
          </form>
        </div>
      </div>

      <div className="booking-detail-layout">
        <div className="booking-detail-main">
          <section className="workspace-panel booking-card">
            <h2 className="booking-card-title">Booking summary</h2>
            <div className="booking-summary-grid">
              <article className="booking-summary-item">
                <p className="booking-summary-label">Status</p>
                <StatusChip status={booking.status} />
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Payment</p>
                <p className="booking-summary-value booking-payment-text">
                  {booking.paymentStatus}
                </p>
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Total</p>
                <p className="booking-summary-value booking-summary-value-strong">
                  {booking.formattedTotal}
                </p>
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Cancellation</p>
                <CancellationChip status={booking.cancellationStatus} />
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Option</p>
                <p className="booking-summary-value">{booking.optionLabel}</p>
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Tour date</p>
                <p className="booking-summary-value">{booking.tourDateLabel}</p>
              </article>
              <article className="booking-summary-item">
                <p className="booking-summary-label">Participants</p>
                <p className="booking-summary-value">{booking.headcount} pax</p>
              </article>
            </div>

            {booking.participants.length > 0 && (
              <div className="booking-breakdown">
                <p className="booking-breakdown-title">Price breakdown</p>
                <div className="booking-breakdown-list">
                  {booking.participants.map((participant, index) => (
                    <div key={index} className="booking-breakdown-row">
                      <span className="booking-breakdown-type">
                        {participant.type} x {participant.count}
                      </span>
                      <span className="booking-breakdown-amount">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: booking.currency,
                          maximumFractionDigits: 0,
                        }).format(participant.unitPrice * participant.count)}
                      </span>
                    </div>
                  ))}
                  <div className="booking-breakdown-total-row">
                    <span>Total</span>
                    <span>{booking.formattedTotal}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="workspace-panel booking-card">
            <h2 className="booking-card-title booking-card-title-small">Issue triage</h2>
            {booking.issues.length > 0 ? (
              <div className="booking-detail-issue-list">
                {booking.issues.map((issue) => (
                  <article key={issue.code} className="booking-detail-issue-card">
                    <div className="booking-detail-issue-head">
                      <SeverityBadge severity={toSeverity(issue.severity)}>
                        {issue.title}
                      </SeverityBadge>
                    </div>
                    <p className="booking-detail-issue-copy">{issue.detail}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="booking-detail-issue-empty">
                No active booking issues. This reservation is operationally healthy.
              </p>
            )}
          </section>

          {booking.timeline.length > 0 && (
            <section className="workspace-panel booking-card">
              <h2 className="booking-card-title booking-card-title-small">Activity timeline</h2>
              <div className="version-timeline">
                {booking.timeline.map((event) => (
                  <div key={event.id} className="version-timeline-item">
                    <div className="booking-timeline-event">{event.event}</div>
                    <div className="booking-timeline-meta">
                      {event.actor} | {event.timestamp}
                    </div>
                    {event.note && <div className="booking-timeline-note">{event.note}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="booking-detail-rail">
          <section className="workspace-panel booking-rail-card">
            <h3 className="booking-rail-heading">Customer</h3>
            <div className="booking-customer-block">
              <div>
                <p className="booking-customer-name booking-customer-name-strong">
                  {booking.customerName}
                </p>
                <a href={`mailto:${booking.customerEmail}`} className="booking-email-link">
                  {booking.customerEmail}
                </a>
              </div>
              {booking.customerPhone && (
                <p className="booking-customer-contact">{booking.customerPhone}</p>
              )}
              {booking.customerCountry && (
                <p className="booking-customer-contact">{booking.customerCountry}</p>
              )}
              {booking.specialRequests && (
                <div className="booking-special-requests">
                  <p className="booking-special-requests-label">Special requests</p>
                  <p className="booking-special-requests-value">{booking.specialRequests}</p>
                </div>
              )}
            </div>
          </section>

          <section className="workspace-panel booking-rail-card">
            <h3 className="booking-rail-heading">Actions</h3>
            <div className="booking-rail-actions">
              {booking.status !== 'cancelled' && booking.status !== 'refunded' && (
                <form action={cancelBookingFormAction}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <button type="submit" className="control-ghost-button booking-danger-action">
                    Cancel booking
                  </button>
                </form>
              )}
              <Link
                href={`/catalog/tours/${booking.tourId}`}
                className="control-ghost-button booking-full-width-link"
              >
                View tour in catalog
              </Link>
              <Link
                href="/bookings?issueState=actionable"
                className="control-ghost-button booking-full-width-link"
              >
                Open action queue
              </Link>
            </div>
          </section>

          <section className="workspace-panel booking-rail-card">
            <h3 className="booking-rail-heading">Metadata</h3>
            <div className="booking-metadata-list">
              <div className="booking-metadata-row">
                <span>Booking ID</span>
                <code>{booking.id}</code>
              </div>
              <div className="booking-metadata-row">
                <span>Channel</span>
                <span className="booking-channel-text">{booking.channel}</span>
              </div>
              <div className="booking-metadata-row">
                <span>Created</span>
                <span>{booking.createdAtLabel}</span>
              </div>
              {booking.meetingPoint && (
                <div className="booking-metadata-block">
                  <span>Meeting point</span>
                  <p>{booking.meetingPoint}</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
