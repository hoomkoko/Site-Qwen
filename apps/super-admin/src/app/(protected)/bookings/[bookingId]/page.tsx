import Link from 'next/link';
import { notFound } from 'next/navigation';

import {
  ControlEditorHeader,
  ControlEditorPageLayout,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { buildSuperAdminBreadcrumbs } from '@/components/shell/super-admin-route-inventory';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import {
  getBookingDetail,
  type BookingIssueSeverity,
  type BookingStatus,
  type CancellationStatus,
} from '@/lib/super-admin-bookings-data';

import {
  cancelBookingFormAction,
  confirmBookingFormAction,
  flagBookingFormAction,
  resendConfirmationFormAction,
  undoConfirmationFormAction,
} from '../actions';

interface PageProps {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ tab?: string }>;
}

const DETAIL_TABS = [
  { id: 'summary', label: 'Summary' },
  { id: 'customer', label: 'Customer' },
  { id: 'payments', label: 'Payments' },
  { id: 'communications', label: 'Communications' },
  { id: 'audit', label: 'Audit' },
] as const;

type BookingDetailTab = (typeof DETAIL_TABS)[number]['id'];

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

function TabLink({
  bookingId,
  tab,
  activeTab,
  label,
}: {
  bookingId: string;
  tab: BookingDetailTab;
  activeTab: BookingDetailTab;
  label: string;
}) {
  return (
    <Link
      href={`/bookings/${bookingId}?tab=${tab}`}
      className="ui-tab"
      data-active={activeTab === tab ? 'true' : undefined}
      role="tab"
      aria-selected={activeTab === tab}
    >
      {label}
    </Link>
  );
}

export default async function BookingDetailPage({ params, searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('bookings');
  const { bookingId } = await params;
  const query = await searchParams;
  const activeTab: BookingDetailTab = DETAIL_TABS.some((tab) => tab.id === query.tab)
    ? (query.tab as BookingDetailTab)
    : 'summary';

  let booking;
  try {
    booking = await getBookingDetail(bookingId);
  } catch {
    notFound();
  }

  return (
    <ControlEditorPageLayout
      header={
        <div className="cp-booking-detail-page">
          <div className="booking-detail-back-row">
            <Link href="/bookings" className="control-ghost-button booking-detail-back-link">
              Back to bookings
            </Link>
          </div>
          <ControlEditorHeader
            breadcrumbs={buildSuperAdminBreadcrumbs(`/bookings/${booking.id}`)}
            eyebrow="Bookings / Resolve"
            title={booking.tourTitle}
            description={`Reference ${booking.reference} · ${booking.customerName} · ${booking.tourDateLabel}`}
            status={
              <div className="booking-detail-reference-row">
                <StatusChip status={booking.status} />
                {booking.flagged ? (
                  <span className="booking-flag-badge">Flagged for review</span>
                ) : null}
                <CancellationChip status={booking.cancellationStatus} />
              </div>
            }
            actions={
              <>
                {booking.status === 'pending' && (
                  <form action={confirmBookingFormAction}>
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <button type="submit" className="control-primary-link">
                      Confirm booking
                    </button>
                  </form>
                )}
                {booking.status === 'confirmed' && (
                  <form action={undoConfirmationFormAction}>
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <button type="submit" className="control-primary-link">
                      Undo confirmation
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
              </>
            }
          />
        </div>
      }
      tabs={
        <nav className="cp-page-tabs" aria-label="Booking detail sections">
          <div className="ui-tab-list cp-page-tab-list" role="tablist">
            {DETAIL_TABS.map((tab) => (
              <TabLink
                key={tab.id}
                bookingId={booking.id}
                tab={tab.id}
                activeTab={activeTab}
                label={tab.label}
              />
            ))}
          </div>
        </nav>
      }
    >
      <div className="booking-detail-layout">
        <div className="booking-detail-main">
          {activeTab === 'summary' && (
            <>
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
            </>
          )}

          {activeTab === 'customer' && (
            <section className="workspace-panel booking-card">
              <h2 className="booking-card-title">Customer</h2>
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
                {booking.meetingPoint && (
                  <div className="booking-special-requests">
                    <p className="booking-special-requests-label">Meeting point</p>
                    <p className="booking-special-requests-value">{booking.meetingPoint}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {activeTab === 'payments' && (
            <section className="workspace-panel booking-card">
              <h2 className="booking-card-title">Payments</h2>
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
              <div className="booking-summary-grid booking-summary-grid--two-up">
                <article className="booking-summary-item">
                  <p className="booking-summary-label">Payment status</p>
                  <p className="booking-summary-value booking-payment-text">
                    {booking.paymentStatus}
                  </p>
                </article>
                <article className="booking-summary-item">
                  <p className="booking-summary-label">Cancellation status</p>
                  <CancellationChip status={booking.cancellationStatus} />
                </article>
                <article className="booking-summary-item">
                  <p className="booking-summary-label">Channel</p>
                  <p className="booking-summary-value booking-channel-text">{booking.channel}</p>
                </article>
                <article className="booking-summary-item">
                  <p className="booking-summary-label">Created</p>
                  <p className="booking-summary-value">{booking.createdAtLabel}</p>
                </article>
              </div>
            </section>
          )}

          {activeTab === 'communications' && (
            <>
              <section className="workspace-panel booking-card">
                <h2 className="booking-card-title">Communications</h2>
                <div className="booking-rail-actions booking-communications-actions">
                  <form action={resendConfirmationFormAction}>
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <button
                      type="submit"
                      className="control-secondary-link booking-full-width-link"
                    >
                      Resend confirmation
                    </button>
                  </form>
                  <a
                    href={`mailto:${booking.customerEmail}`}
                    className="control-ghost-button booking-full-width-link"
                  >
                    Email customer
                  </a>
                  {booking.customerPhone ? (
                    <a
                      href={`tel:${booking.customerPhone}`}
                      className="control-ghost-button booking-full-width-link"
                    >
                      Call customer
                    </a>
                  ) : null}
                </div>
              </section>
              {booking.timeline.length > 0 && (
                <section className="workspace-panel booking-card">
                  <h2 className="booking-card-title booking-card-title-small">
                    Communication timeline
                  </h2>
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
            </>
          )}

          {activeTab === 'audit' && (
            <>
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
              <section className="workspace-panel booking-card">
                <h2 className="booking-card-title booking-card-title-small">Metadata</h2>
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
                  <div className="booking-metadata-row">
                    <span>Updated</span>
                    <span>{new Date(booking.updatedAt).toLocaleString('en-GB')}</span>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        <div className="booking-detail-rail">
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
                href={`/tours/${booking.tourId}`}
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
        </div>
      </div>
    </ControlEditorPageLayout>
  );
}
