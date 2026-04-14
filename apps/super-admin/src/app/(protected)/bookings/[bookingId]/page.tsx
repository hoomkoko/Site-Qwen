import Link from 'next/link';
import { notFound } from 'next/navigation';

import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import { getBookingDetail, type BookingStatus } from '@/lib/super-admin-bookings-data';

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
    <div className="workspace-page">
      {/* Breadcrumb / back */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <Link href="/bookings" className="control-ghost-button" style={{ fontSize: '0.84rem' }}>
          ← Bookings
        </Link>
      </div>

      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 style={{ marginBottom: 4 }}>{booking.tourTitle}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'monospace', fontSize: '0.84rem', color: 'var(--muted)' }}>
              {booking.reference}
            </span>
            <StatusChip status={booking.status} />
            {booking.flagged && (
              <span
                style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 600 }}
                title="Flagged for review"
              >
                ⚑ Flagged
              </span>
            )}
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

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
        {/* Left: main content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Booking summary card */}
          <div className="workspace-panel" style={{ padding: 20 }}>
            <h2 className="panel-head" style={{ fontSize: '1rem', marginBottom: 16 }}>
              Booking summary
            </h2>
            <div
              className="studio-fact-grid"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}
            >
              <div className="studio-fact-grid" style={{ display: 'contents' }}>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Status
                  </p>
                  <StatusChip status={booking.status} />
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Payment
                  </p>
                  <p style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                    {booking.paymentStatus}
                  </p>
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Total
                  </p>
                  <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>{booking.formattedTotal}</p>
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Option
                  </p>
                  <p style={{ fontWeight: 500 }}>{booking.optionLabel}</p>
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Tour date
                  </p>
                  <p style={{ fontWeight: 500 }}>{booking.tourDateLabel}</p>
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.72)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--muted)',
                      marginBottom: 4,
                    }}
                  >
                    Participants
                  </p>
                  <p style={{ fontWeight: 500 }}>{booking.headcount} pax</p>
                </div>
              </div>
            </div>

            {/* Participant breakdown */}
            {booking.participants.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <p
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: 'var(--muted)',
                    marginBottom: 6,
                  }}
                >
                  PRICE BREAKDOWN
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {booking.participants.map((p, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.875rem',
                        padding: '6px 0',
                        borderBottom: '1px solid var(--line)',
                      }}
                    >
                      <span style={{ textTransform: 'capitalize' }}>
                        {p.type} × {p.count}
                      </span>
                      <span style={{ fontWeight: 600 }}>
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: booking.currency,
                          maximumFractionDigits: 0,
                        }).format(p.unitPrice * p.count)}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.9rem',
                      padding: '8px 0',
                      fontWeight: 700,
                    }}
                  >
                    <span>Total</span>
                    <span>{booking.formattedTotal}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Timeline */}
          {booking.timeline.length > 0 && (
            <div className="workspace-panel" style={{ padding: 20 }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 12 }}>
                Activity timeline
              </h2>
              <div className="version-timeline">
                {booking.timeline.map((ev) => (
                  <div key={ev.id} className="version-timeline-item">
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ev.event}</div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                      {ev.actor} · {ev.timestamp}
                    </div>
                    {ev.note && (
                      <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 2 }}>
                        {ev.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: customer + actions sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Customer */}
          <div className="workspace-panel" style={{ padding: 16 }}>
            <h3
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--muted)',
                marginBottom: 12,
              }}
            >
              Customer
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <p style={{ fontWeight: 700, fontSize: '0.95rem' }}>{booking.customerName}</p>
                <a
                  href={`mailto:${booking.customerEmail}`}
                  style={{ fontSize: '0.82rem', color: 'var(--accent)', textDecoration: 'none' }}
                >
                  {booking.customerEmail}
                </a>
              </div>
              {booking.customerPhone && (
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  {booking.customerPhone}
                </p>
              )}
              {booking.customerCountry && (
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  {booking.customerCountry}
                </p>
              )}
              {booking.specialRequests && (
                <div
                  style={{
                    marginTop: 4,
                    padding: '8px 10px',
                    background: 'rgba(245,158,11,0.08)',
                    border: '1px solid rgba(245,158,11,0.2)',
                    borderRadius: 8,
                  }}
                >
                  <p
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#92650a',
                      marginBottom: 2,
                    }}
                  >
                    SPECIAL REQUESTS
                  </p>
                  <p style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>{booking.specialRequests}</p>
                </div>
              )}
            </div>
          </div>

          {/* Operational actions */}
          <div className="workspace-panel" style={{ padding: 16 }}>
            <h3
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--muted)',
                marginBottom: 12,
              }}
            >
              Actions
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {booking.status !== 'cancelled' && booking.status !== 'refunded' && (
                <form action={cancelBookingFormAction}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <button
                    type="submit"
                    className="control-ghost-button"
                    style={{ width: '100%', color: '#b91c1c' }}
                  >
                    Cancel booking
                  </button>
                </form>
              )}
              <Link
                href={`/catalog/tours/${booking.tourId}`}
                className="control-ghost-button"
                style={{ textAlign: 'center' }}
              >
                View tour in catalog →
              </Link>
            </div>
          </div>

          {/* Booking metadata */}
          <div className="workspace-panel" style={{ padding: 16 }}>
            <h3
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--muted)',
                marginBottom: 12,
              }}
            >
              Metadata
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)' }}>Booking ID</span>
                <code style={{ fontSize: '0.76rem' }}>{booking.id}</code>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)' }}>Channel</span>
                <span style={{ textTransform: 'capitalize' }}>{booking.channel}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)' }}>Created</span>
                <span>{booking.createdAtLabel}</span>
              </div>
              {booking.meetingPoint && (
                <div>
                  <span style={{ color: 'var(--muted)' }}>Meeting point</span>
                  <p style={{ marginTop: 2, fontWeight: 500 }}>{booking.meetingPoint}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
