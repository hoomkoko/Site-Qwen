'use client';

import { useState } from 'react';

import type { BookingRecord } from '@/lib/super-admin-bookings-data';

import {
  cancelBookingFormAction,
  confirmBookingFormAction,
  flagBookingFormAction,
  resendConfirmationFormAction,
  undoConfirmationFormAction,
} from '@/app/(protected)/bookings/actions';

export function BookingRowActions({
  booking,
  onViewDetail,
}: {
  booking: BookingRecord;
  onViewDetail: (booking: BookingRecord) => void;
}) {
  const [open, setOpen] = useState(false);
  const primaryLabel = booking.issues.length > 0 ? 'Review issue' : 'View detail';

  return (
    <div className="row-action-menu">
      <button
        type="button"
        className="row-action-primary"
        onClick={(e) => {
          e.stopPropagation();
          onViewDetail(booking);
        }}
      >
        {primaryLabel}
      </button>
      <button
        type="button"
        className="row-action-trigger"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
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
          onClick={(e) => e.stopPropagation()}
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
            {primaryLabel}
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
