'use client';

import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/ui';
import type { BookingDetail } from '@/lib/super-admin-bookings-data';

import {
  confirmBookingFormAction,
  resendConfirmationFormAction,
  undoConfirmationFormAction,
} from '@/app/(protected)/bookings/actions';

import { BookingIssueBadge, BookingStatusChip, CancellationStatusChip } from './booking-chips';

export function BookingDetailDrawer({
  booking,
  onClose,
}: {
  booking: BookingDetail | null;
  onClose: () => void;
}) {
  if (!booking) return null;

  return (
    <Drawer
      open={true}
      onClose={onClose}
      title={booking.tourTitle}
      subtitle={`${booking.reference} | ${booking.tourDateLabel}`}
      width="560px"
      footer={
        <div className="booking-drawer-footer">
          {booking.status === 'pending' && (
            <form action={confirmBookingFormAction} className="booking-drawer-footer-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="control-primary-link booking-drawer-footer-btn">
                Confirm booking
              </button>
            </form>
          )}
          {booking.status === 'confirmed' && (
            <form action={undoConfirmationFormAction} className="booking-drawer-footer-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="control-primary-link booking-drawer-footer-btn">
                Undo confirmation
              </button>
            </form>
          )}
          <form action={resendConfirmationFormAction} className="booking-drawer-footer-form">
            <input type="hidden" name="bookingId" value={booking.id} />
            <button type="submit" className="control-secondary-link booking-drawer-footer-btn">
              Resend email
            </button>
          </form>
        </div>
      }
    >
      <DrawerSection label="Booking status">
        <DrawerFactGrid>
          <DrawerFact label="Status" value={<BookingStatusChip status={booking.status} />} />
          <DrawerFact
            label="Payment"
            value={<span className="booking-payment-text">{booking.paymentStatus}</span>}
          />
          <DrawerFact label="Total" value={booking.formattedTotal} />
          <DrawerFact
            label="Cancellation"
            value={<CancellationStatusChip status={booking.cancellationStatus} />}
          />
          <DrawerFact
            label="Participants"
            value={`${booking.headcount} person${booking.headcount !== 1 ? 's' : ''}`}
          />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Issue triage">
        {booking.issues.length > 0 ? (
          <div className="booking-issue-list">
            {booking.issues.map((issue) => (
              <div key={`${booking.id}-${issue.code}`} className="booking-issue-card">
                <div className="booking-issue-card-head">
                  <BookingIssueBadge issue={issue} />
                </div>
                <p className="booking-issue-detail">{issue.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="booking-issue-empty-copy">
            No open booking issues. Payment, cancellation, and support states look healthy.
          </p>
        )}
      </DrawerSection>

      <DrawerSection label="Tour details">
        <DrawerFactGrid>
          <DrawerFact label="Option" value={booking.optionLabel} />
          <DrawerFact label="Date" value={booking.tourDateLabel} />
          {booking.meetingPoint && (
            <DrawerFact label="Meeting point" value={booking.meetingPoint} />
          )}
          <DrawerFact
            label="Channel"
            value={<span className="booking-channel-text">{booking.channel}</span>}
          />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Customer">
        <DrawerFactGrid>
          <DrawerFact label="Name" value={booking.customerName} />
          <DrawerFact
            label="Email"
            value={
              <a href={`mailto:${booking.customerEmail}`} className="booking-email-link">
                {booking.customerEmail}
              </a>
            }
          />
          {booking.customerPhone && <DrawerFact label="Phone" value={booking.customerPhone} />}
          {booking.customerCountry && (
            <DrawerFact label="Country" value={booking.customerCountry} />
          )}
        </DrawerFactGrid>
        {booking.specialRequests && (
          <div className="ui-drawer-fact booking-drawer-special">
            <div className="ui-drawer-fact-label">Special requests</div>
            <div className="ui-drawer-fact-value booking-drawer-special-value">
              {booking.specialRequests}
            </div>
          </div>
        )}
      </DrawerSection>

      {booking.timeline.length > 0 && (
        <DrawerSection label="Timeline">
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
        </DrawerSection>
      )}
    </Drawer>
  );
}
