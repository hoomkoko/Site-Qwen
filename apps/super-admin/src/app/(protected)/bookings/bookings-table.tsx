'use client';

import { useCallback, useState } from 'react';

import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/workspace/drawer';
import type { BookingDetail, BookingRecord, BookingStatus } from '@/lib/super-admin-bookings-data';

import {
  cancelBookingAction,
  confirmBookingAction,
  flagBookingAction,
  resendConfirmationAction,
} from './actions';

// ─── Status chip ──────────────────────────────────────────────────────────────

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

// ─── Batch Action Bar ─────────────────────────────────────────────────────────

function BatchBar({
  count,
  onClear,
  onConfirm,
}: {
  count: number;
  onClear: () => void;
  onConfirm: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="batch-action-bar">
      <span className="batch-action-count">{count} selected</span>
      <div className="batch-action-sep" />
      <button type="button" className="batch-action-btn" onClick={onConfirm}>
        Confirm selected
      </button>
      <button type="button" className="batch-action-btn" data-tone="danger">
        Cancel selected
      </button>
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

// ─── Row Action Menu ──────────────────────────────────────────────────────────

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
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-label="Row actions"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        ···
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
            <span>View detail</span>
          </button>
          <div className="row-action-sep" />
          {booking.status === 'pending' && (
            <form action={confirmBookingAction.bind(null, { status: 'idle', message: '' })}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="row-action-item" role="menuitem">
                Confirm booking
              </button>
            </form>
          )}
          <form action={resendConfirmationAction.bind(null, { status: 'idle', message: '' })}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <button type="submit" className="row-action-item" role="menuitem">
              Resend email
            </button>
          </form>
          <form action={flagBookingAction.bind(null, { status: 'idle', message: '' })}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <input type="hidden" name="flagged" value={String(!booking.flagged)} />
            <button type="submit" className="row-action-item" role="menuitem">
              {booking.flagged ? 'Remove flag' : 'Flag for review'}
            </button>
          </form>
          {booking.status !== 'cancelled' && (
            <>
              <div className="row-action-sep" />
              <form action={cancelBookingAction.bind(null, { status: 'idle', message: '' })}>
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

// ─── Booking Drawer ───────────────────────────────────────────────────────────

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
      subtitle={`${booking.reference} · ${booking.tourDateLabel}`}
      footer={
        <div style={{ display: 'flex', gap: 8, flex: 1 }}>
          {booking.status === 'pending' && (
            <form
              action={confirmBookingAction.bind(null, { status: 'idle', message: '' })}
              style={{ flex: 1 }}
            >
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="control-primary-link" style={{ width: '100%' }}>
                Confirm booking
              </button>
            </form>
          )}
          <form
            action={resendConfirmationAction.bind(null, { status: 'idle', message: '' })}
            style={{ flex: 1 }}
          >
            <input type="hidden" name="bookingId" value={booking.id} />
            <button type="submit" className="control-secondary-link" style={{ width: '100%' }}>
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
            value={
              <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                {booking.paymentStatus}
              </span>
            }
          />
          <DrawerFact label="Total" value={booking.formattedTotal} />
          <DrawerFact
            label="Participants"
            value={`${booking.headcount} person${booking.headcount !== 1 ? 's' : ''}`}
          />
        </DrawerFactGrid>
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
            value={<span style={{ textTransform: 'capitalize' }}>{booking.channel}</span>}
          />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Customer">
        <DrawerFactGrid>
          <DrawerFact label="Name" value={booking.customerName} />
          <DrawerFact
            label="Email"
            value={
              <a
                href={`mailto:${booking.customerEmail}`}
                style={{ color: 'var(--accent)', textDecoration: 'none' }}
              >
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
          <div className="drawer-fact" style={{ gridColumn: '1 / -1', marginTop: 8 }}>
            <div className="drawer-fact-label">Special requests</div>
            <div className="drawer-fact-value" style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
              {booking.specialRequests}
            </div>
          </div>
        )}
      </DrawerSection>

      {booking.timeline.length > 0 && (
        <DrawerSection label="Timeline">
          <div className="version-timeline">
            {booking.timeline.map((ev) => (
              <div key={ev.id} className="version-timeline-item">
                <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{ev.event}</div>
                <div style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                  {ev.actor} · {ev.timestamp}
                </div>
                {ev.note && (
                  <div style={{ color: 'var(--muted)', fontSize: '0.78rem', marginTop: 2 }}>
                    {ev.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </DrawerSection>
      )}
    </Drawer>
  );
}

// ─── Main table component ─────────────────────────────────────────────────────

export interface BookingsTableProps {
  bookings: BookingRecord[];
  total: number;
  page: number;
  totalPages: number;
}

export function BookingsTable({ bookings, total, page, totalPages }: BookingsTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerBooking, setDrawerBooking] = useState<BookingDetail | null>(null);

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
      prev.size === bookings.length ? new Set() : new Set(bookings.map((b) => b.id))
    );
  }, [bookings]);

  const openDrawer = useCallback(async (booking: BookingRecord) => {
    // Optimistically load with available data while full detail loads
    setDrawerBooking({
      ...booking,
      timeline: [],
      customerPhone: '',
      customerCountry: '',
      meetingPoint: '',
      specialRequests: booking.notes,
    } as BookingDetail);

    // Fetch full detail
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`);
      if (res.ok) {
        const data = await res.json();
        setDrawerBooking((prev) => (prev ? { ...prev, ...data } : prev));
      }
    } catch {
      // keep the partial data already shown
    }
  }, []);

  const allSelected = selectedIds.size === bookings.length && bookings.length > 0;

  return (
    <>
      <BatchBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        onConfirm={() => {
          /* handled via form action */
        }}
      />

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
                <td colSpan={9}>
                  <div className="data-table-empty">No bookings found.</div>
                </td>
              </tr>
            )}
            {bookings.map((booking) => (
              <tr
                key={booking.id}
                data-selected={selectedIds.has(booking.id) ? 'true' : 'false'}
                onClick={() => openDrawer(booking)}
                style={{ cursor: 'pointer' }}
              >
                <td className="col-check" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(booking.id)}
                    onChange={() => toggleSelect(booking.id)}
                    aria-label={`Select booking ${booking.reference}`}
                  />
                </td>
                <td className="col-id">
                  <span
                    style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--muted)' }}
                  >
                    {booking.reference}
                  </span>
                  {booking.flagged && (
                    <span title="Flagged for review" style={{ marginLeft: 4, color: '#f59e0b' }}>
                      ⚑
                    </span>
                  )}
                </td>
                <td className="col-title">
                  <div
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '100%',
                    }}
                  >
                    <span style={{ fontWeight: 500 }}>{booking.tourTitle}</span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.76rem',
                        color: 'var(--muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {booking.optionLabel}
                    </span>
                  </div>
                </td>
                <td>
                  <div style={{ lineHeight: 1.3 }}>
                    <span style={{ fontWeight: 500, display: 'block' }}>
                      {booking.customerName}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                      {booking.customerEmail}
                    </span>
                  </div>
                </td>
                <td className="col-status">
                  <BookingStatusChip status={booking.status} />
                </td>
                <td className="col-amount">{booking.formattedTotal}</td>
                <td className="col-date">{booking.tourDateLabel}</td>
                <td className="col-date">{booking.createdAtLabel}</td>
                <td className="col-actions" onClick={(e) => e.stopPropagation()}>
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
            <a
              href={`?page=${page - 1}`}
              className="pagination-btn"
              aria-label="Previous page"
              aria-disabled={page <= 1}
              style={page <= 1 ? { pointerEvents: 'none', opacity: 0.4 } : undefined}
            >
              ‹
            </a>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const p = i + 1;
              return (
                <a
                  key={p}
                  href={`?page=${p}`}
                  className="pagination-btn"
                  data-active={p === page ? 'true' : 'false'}
                  aria-current={p === page ? 'page' : undefined}
                >
                  {p}
                </a>
              );
            })}
            <a
              href={`?page=${page + 1}`}
              className="pagination-btn"
              aria-label="Next page"
              aria-disabled={page >= totalPages}
              style={page >= totalPages ? { pointerEvents: 'none', opacity: 0.4 } : undefined}
            >
              ›
            </a>
          </div>
        </div>
      </div>

      <BookingDrawer booking={drawerBooking} onClose={() => setDrawerBooking(null)} />
    </>
  );
}
