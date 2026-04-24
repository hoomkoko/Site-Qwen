'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';

import { EmptyState } from '@/components/ui';
import type { BookingDetail, BookingRecord } from '@/lib/super-admin-bookings-data';

import { BookingBatchBar } from './booking-batch-bar';
import {
  BookingIssueBadge,
  BookingStatusChip,
  CancellationStatusChip,
  SlaBadge,
} from './booking-chips';
import { BookingDetailDrawer } from './booking-detail-drawer';
import { BookingRowActions } from './booking-row-actions';

// ─── Density toggle ──────────────────────────────────────────────────────────

type Density = 'compact' | 'comfortable';

function DensityToggle({
  density,
  onChange,
}: {
  density: Density;
  onChange: (d: Density) => void;
}) {
  return (
    <div className="density-toggle" role="radiogroup" aria-label="Table density">
      <button
        type="button"
        className="density-toggle-btn"
        role="radio"
        aria-checked={density === 'compact'}
        data-active={density === 'compact' ? 'true' : 'false'}
        onClick={() => onChange('compact')}
      >
        Compact
      </button>
      <button
        type="button"
        className="density-toggle-btn"
        role="radio"
        aria-checked={density === 'comfortable'}
        data-active={density === 'comfortable' ? 'true' : 'false'}
        onClick={() => onChange('comfortable')}
      >
        Comfortable
      </button>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function buildPageHref(page: number, baseQuery: string) {
  const params = new URLSearchParams(baseQuery);
  if (page > 1) params.set('page', String(page));
  else params.delete('page');
  const qs = params.toString();
  return `/bookings${qs ? `?${qs}` : ''}`;
}

function DataTablePagination({
  page,
  totalPages,
  total,
  showing,
  baseQuery,
}: {
  page: number;
  totalPages: number;
  total: number;
  showing: number;
  baseQuery: string;
}) {
  const maxVisible = 5;
  const start = Math.max(
    1,
    Math.min(page - Math.floor(maxVisible / 2), totalPages - maxVisible + 1)
  );
  const pageNumbers = Array.from({ length: Math.min(totalPages, maxVisible) }, (_, i) => start + i);

  return (
    <div className="table-pagination">
      <span aria-live="polite" aria-atomic="true">
        Showing {showing} of {total} booking{total !== 1 ? 's' : ''}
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
        {pageNumbers.map((pn) => (
          <a
            key={pn}
            href={buildPageHref(pn, baseQuery)}
            className="pagination-btn"
            data-active={pn === page ? 'true' : 'false'}
            aria-current={pn === page ? 'page' : undefined}
          >
            {pn}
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
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────

export interface BookingsDataTableProps {
  bookings: BookingRecord[];
  total: number;
  page: number;
  totalPages: number;
  baseQuery: string;
  renderedAtMs: number;
}

const PAYMENT_STATUS_LABELS: Record<BookingRecord['paymentStatus'], string> = {
  failed: 'Failed',
  paid: 'Paid',
  partial: 'Partial',
  pending: 'Pending',
  refunded: 'Refunded',
};

const CANCELLATION_STATUS_LABELS: Record<BookingRecord['cancellationStatus'], string> = {
  active: 'Active',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export function BookingsDataTable({
  bookings,
  total,
  page,
  totalPages,
  baseQuery,
  renderedAtMs,
}: BookingsDataTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerBooking, setDrawerBooking] = useState<BookingDetail | null>(null);
  const [density, setDensity] = useState<Density>('comfortable');
  const hasActiveFilters = baseQuery.trim().length > 0;

  const selectedBookings = bookings.filter((b) => selectedIds.has(b.id));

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

  return (
    <>
      <div className="data-table-toolbar-row">
        <BookingBatchBar selected={selectedBookings} onClear={() => setSelectedIds(new Set())} />
        <DensityToggle density={density} onChange={setDensity} />
      </div>

      <div className="data-table-wrapper">
        <table
          className="data-table bookings-data-table"
          data-density={density}
          aria-label="Bookings"
        >
          <caption className="sr-only">
            Bookings operations table with issue state, SLA, status, and quick actions
          </caption>
          <thead>
            <tr>
              <th scope="col" className="col-check">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all bookings"
                />
              </th>
              <th scope="col">Reference</th>
              <th scope="col" className="col-title">
                Tour
              </th>
              <th scope="col">Customer</th>
              <th scope="col" className="col-issue">
                Issue state
              </th>
              <th scope="col">SLA</th>
              <th scope="col" className="col-status">
                Status
              </th>
              <th scope="col" className="col-amount">
                Total
              </th>
              <th scope="col" className="col-date">
                Tour date
              </th>
              <th scope="col" className="col-date">
                Booked
              </th>
              <th scope="col" className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 && (
              <tr>
                <td colSpan={11}>
                  <EmptyState
                    title={
                      hasActiveFilters ? 'No bookings match these filters' : 'No bookings found yet'
                    }
                    description={
                      hasActiveFilters
                        ? 'Adjust or clear filters to bring bookings back into view.'
                        : 'New bookings will appear here once channels start sending traffic.'
                    }
                    action={
                      hasActiveFilters ? (
                        <Link href="/bookings" className="control-ghost-button">
                          Clear filters
                        </Link>
                      ) : (
                        <Link href="/dashboard" className="control-secondary-link">
                          Go to dashboard
                        </Link>
                      )
                    }
                  />
                </td>
              </tr>
            )}
            {bookings.map((booking) => (
              <tr
                key={booking.id}
                className="booking-row"
                data-selected={selectedIds.has(booking.id) ? 'true' : 'false'}
                onClick={() => openDrawer(booking)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDrawer(booking);
                  }
                }}
                tabIndex={0}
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
                <td className="col-issue">
                  <div className="booking-issue-cell">
                    <BookingIssueBadge issue={booking.topIssue} />
                    <span className="booking-issue-meta">
                      <span>{PAYMENT_STATUS_LABELS[booking.paymentStatus]}</span>
                      <span className="booking-issue-meta-separator" aria-hidden="true">
                        |
                      </span>
                      <span>{CANCELLATION_STATUS_LABELS[booking.cancellationStatus]}</span>
                    </span>
                  </div>
                </td>
                <td>
                  <SlaBadge booking={booking} nowMs={renderedAtMs} />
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
                <td className="col-actions" onClick={(e) => e.stopPropagation()}>
                  <BookingRowActions booking={booking} onViewDetail={openDrawer} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <DataTablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          showing={bookings.length}
          baseQuery={baseQuery}
        />
      </div>

      <BookingDetailDrawer booking={drawerBooking} onClose={() => setDrawerBooking(null)} />
    </>
  );
}
