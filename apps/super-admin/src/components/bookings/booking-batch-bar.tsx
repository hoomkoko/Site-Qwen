'use client';

import type { BookingRecord } from '@/lib/super-admin-bookings-data';

import {
  batchConfirmBookingsFormAction,
  batchFlagBookingsFormAction,
} from '@/app/(protected)/bookings/actions';

export function BookingBatchBar({
  selected,
  onClear,
}: {
  selected: BookingRecord[];
  onClear: () => void;
}) {
  if (selected.length === 0) return null;

  const confirmable = selected.filter((b) => b.status === 'pending');
  const flaggable = selected.filter((b) => !b.flagged);

  return (
    <div className="batch-action-bar" role="toolbar" aria-label="Batch actions">
      <span className="batch-action-count">{selected.length} selected</span>
      <div className="batch-action-sep" />
      <form action={batchConfirmBookingsFormAction}>
        {confirmable.map((b) => (
          <input key={b.id} type="hidden" name="bookingId" value={b.id} />
        ))}
        <button type="submit" className="batch-action-btn" disabled={confirmable.length === 0}>
          Confirm selected ({confirmable.length})
        </button>
      </form>
      <form action={batchFlagBookingsFormAction}>
        {flaggable.map((b) => (
          <input key={b.id} type="hidden" name="bookingId" value={b.id} />
        ))}
        <input type="hidden" name="flagged" value="true" />
        <button type="submit" className="batch-action-btn" disabled={flaggable.length === 0}>
          Flag selected ({flaggable.length})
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
