'use client';

import { useCallback, useState } from 'react';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/workspace/drawer';
import type {
  BookingDetail,
  BookingIssue,
  BookingIssueSeverity,
  BookingRecord,
  BookingStatus,
  CancellationStatus,
} from '@/lib/super-admin-bookings-data';

import {
  batchConfirmBookingsFormAction,
  batchFlagBookingsFormAction,
  cancelBookingFormAction,
  confirmBookingFormAction,
  flagBookingFormAction,
  resendConfirmationFormAction,
  undoConfirmationFormAction,
} from './actions';

function BookingStatusChip({ status }: { status: BookingStatus }) {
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

function CancellationStatusChip({ status }: { status: CancellationStatus }) {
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

function BookingIssueBadge({ issue }: { issue: BookingIssue | null }) {
  if (!issue) {
    return <span className="booking-issue-empty">Clear</span>;
  }

  return <SeverityBadge severity={toSeverity(issue.severity)}>{issue.title}</SeverityBadge>;
}

function BatchBar({ selected, onClear }: { selected: BookingRecord[]; onClear: () => void }) {
  if (selected.length === 0) return null;

  const confirmable = selected.filter((booking) => booking.status === 'pending');
  const flaggable = selected.filter((booking) => !booking.flagged);

  return (
    <div className="batch-action-bar">
      <span className="batch-action-count">{selected.length} selected</span>
      <div className="batch-action-sep" />
      <form action={batchConfirmBookingsFormAction}>
        {confirmable.map((booking) => (
          <input key={booking.id} type="hidden" name="bookingId" value={booking.id} />
        ))}
        <button type="submit" className="batch-action-btn" disabled={confirmable.length === 0}>
          Confirm selected
        </button>
      </form>
      <form action={batchFlagBookingsFormAction}>
        {flaggable.map((booking) => (
          <input key={booking.id} type="hidden" name="bookingId" value={booking.id} />
        ))}
        <input type="hidden" name="flagged" value="true" />
        <button type="submit" className="batch-action-btn" disabled={flaggable.length === 0}>
          Flag selected
        </button>
      </form>
      <button
        type="button"
        className="batch-clear-btn"
        onClick={onClear}
        aria-label="Clear selection"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M1 1L11 11M11 1L1 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

function RowActionMenu({
  booking,
  onViewDetail,
}: {
  booking: BookingRecord;
  onViewDetail: (booking: BookingRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="row-action-menu">
      <button
        type="button"
        className="row-action-trigger"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        aria-label="Row actions"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        ...
      </button>
      {open && (
        <div
          className="row-action-popover"
          role="menu"
          onClick={(event) => event.stopPropagation()}
          onMouseLeave={() => setOpen(false)}
        >
          <button
            type="button"
            className="row-action-item"
            role="menuitem"
            onClick={() => {
              onViewDetail(booking);
              setOpen(false);
            }}
          >
            <span>View detail</span>
          </button>
          <div className="row-action-sep" />
          {booking.status === 'pending' && (
            <form action={confirmBookingFormAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="row-action-item" role="menuitem">
                Confirm booking
              </button>
            </form>
          )}
          {booking.status === 'confirmed' && (
            <form action={undoConfirmationFormAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="row-action-item" role="menuitem">
                Undo confirmation
              </button>
            </form>
          )}
          <form action={resendConfirmationFormAction}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <button type="submit" className="row-action-item" role="menuitem">
              Resend email
            </button>
          </form>
          <form action={flagBookingFormAction}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <input type="hidden" name="flagged" value={String(!booking.flagged)} />
            <button type="submit" className="row-action-item" role="menuitem">
              {booking.flagged ? 'Remove flag' : 'Flag for review'}
            </button>
          </form>
          {booking.status !== 'cancelled' && (
            <>
              <div className="row-action-sep" />
              <form action={cancelBookingFormAction}>
                <input type="hidden" name="bookingId" value={booking.id} />
                <button
                  type="submit"
                  className="row-action-item"
                  role="menuitem"
                  data-tone="danger"
                >
                  Cancel booking
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function BookingDrawer({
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
          <div className="drawer-fact booking-drawer-special">
            <div className="drawer-fact-label">Special requests</div>
            <div className="drawer-fact-value booking-drawer-special-value">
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

function buildPageHref(page: number, baseQuery: string) {
  const params = new URLSearchParams(baseQuery);
  if (page > 1) params.set('page', String(page));
  else params.delete('page');
  const qs = params.toString();
  return `/bookings${qs ? `?${qs}` : ''}`;
}

export interface BookingsTableProps {
  bookings: BookingRecord[];
  total: number;
  page: number;
  totalPages: number;
  baseQuery: string;
}

export function BookingsTable({
  bookings,
  total,
  page,
  totalPages,
  baseQuery,
}: BookingsTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerBooking, setDrawerBooking] = useState<BookingDetail | null>(null);
  const selectedBookings = bookings.filter((booking) => selectedIds.has(booking.id));

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === bookings.length ? new Set() : new Set(bookings.map((booking) => booking.id))
    );
  }, [bookings]);

  const openDrawer = useCallback(async (booking: BookingRecord) => {
    setDrawerBooking({
      ...booking,
      timeline: [],
      customerPhone: '',
      customerCountry: '',
      meetingPoint: '',
      specialRequests: booking.notes,
    } as BookingDetail);

    try {
      const response = await fetch(`/api/admin/bookings/${booking.id}`);
      if (response.ok) {
        const data = await response.json();
        setDrawerBooking((prev) => (prev ? { ...prev, ...data } : prev));
      }
    } catch {
      // Keep optimistic payload when detail request fails.
    }
  }, []);

  const allSelected = selectedIds.size === bookings.length && bookings.length > 0;
  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1);

  return (
    <>
      <BatchBar selected={selectedBookings} onClear={() => setSelectedIds(new Set())} />

      <div className="data-table-wrapper">
        <table className="data-table" aria-label="Bookings">
          <thead>
            <tr>
              <th className="col-check">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all bookings"
                />
              </th>
              <th>Reference</th>
              <th className="col-title">Tour</th>
              <th>Customer</th>
              <th>Issue state</th>
              <th className="col-status">Status</th>
              <th className="col-amount">Total</th>
              <th className="col-date">Tour date</th>
              <th className="col-date">Booked</th>
              <th className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 && (
              <tr>
                <td colSpan={10}>
                  <div className="data-table-empty">No bookings found.</div>
                </td>
              </tr>
            )}
            {bookings.map((booking) => (
              <tr
                key={booking.id}
                className="booking-row"
                data-selected={selectedIds.has(booking.id) ? 'true' : 'false'}
                onClick={() => openDrawer(booking)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openDrawer(booking);
                  }
                }}
                tabIndex={0}
              >
                <td className="col-check" onClick={(event) => event.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(booking.id)}
                    onChange={() => toggleSelect(booking.id)}
                    aria-label={`Select booking ${booking.reference}`}
                  />
                </td>
                <td className="col-id">
                  <span className="booking-reference-code">{booking.reference}</span>
                  {booking.flagged && <span className="booking-flag-badge">Flagged</span>}
                </td>
                <td className="col-title">
                  <div className="booking-tour-cell">
                    <span className="booking-tour-title">{booking.tourTitle}</span>
                    <span className="booking-tour-option">{booking.optionLabel}</span>
                  </div>
                </td>
                <td>
                  <div className="booking-customer-cell">
                    <span className="booking-customer-name">{booking.customerName}</span>
                    <span className="booking-customer-email">{booking.customerEmail}</span>
                  </div>
                </td>
                <td>
                  <div className="booking-issue-cell">
                    <BookingIssueBadge issue={booking.topIssue} />
                    <span className="booking-issue-meta">
                      {booking.paymentStatus} | {booking.cancellationStatus}
                    </span>
                  </div>
                </td>
                <td className="col-status">
                  <div className="booking-state-stack">
                    <BookingStatusChip status={booking.status} />
                    <CancellationStatusChip status={booking.cancellationStatus} />
                  </div>
                </td>
                <td className="col-amount">{booking.formattedTotal}</td>
                <td className="col-date">{booking.tourDateLabel}</td>
                <td className="col-date">{booking.createdAtLabel}</td>
                <td className="col-actions" onClick={(event) => event.stopPropagation()}>
                  <RowActionMenu booking={booking} onViewDetail={openDrawer} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="table-pagination">
          <span>
            Showing {bookings.length} of {total} booking{total !== 1 ? 's' : ''}
          </span>
          <div className="pagination-controls">
            {page > 1 ? (
              <a
                href={buildPageHref(page - 1, baseQuery)}
                className="pagination-btn"
                aria-label="Previous page"
              >
                {'<'}
              </a>
            ) : (
              <span className="pagination-btn" aria-disabled="true">
                {'<'}
              </span>
            )}

            {pageNumbers.map((pageNumber) => (
              <a
                key={pageNumber}
                href={buildPageHref(pageNumber, baseQuery)}
                className="pagination-btn"
                data-active={pageNumber === page ? 'true' : 'false'}
                aria-current={pageNumber === page ? 'page' : undefined}
              >
                {pageNumber}
              </a>
            ))}

            {page < totalPages ? (
              <a
                href={buildPageHref(page + 1, baseQuery)}
                className="pagination-btn"
                aria-label="Next page"
              >
                {'>'}
              </a>
            ) : (
              <span className="pagination-btn" aria-disabled="true">
                {'>'}
              </span>
            )}
          </div>
        </div>
      </div>

      <BookingDrawer booking={drawerBooking} onClose={() => setDrawerBooking(null)} />
    </>
  );
}
