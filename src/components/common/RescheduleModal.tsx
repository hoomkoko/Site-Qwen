'use client';

import React, { useState } from 'react';
import { Calendar, X, AlertCircle } from 'lucide-react';
import { bookingsApi, ApiBooking } from '@/lib/api-client';
import { toast } from '@/components/Toast';

interface RescheduleModalProps {
  booking: ApiBooking;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RescheduleModal({ booking, onClose, onSuccess }: RescheduleModalProps) {
  const [newDate, setNewDate] = useState('');
  const [loading, setLoading] = useState(false);

  const tourTitle = booking.tour?.title || 'Tour';
  const currentDate = booking.bookingDate
    ? new Date(booking.bookingDate).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Not set';

  // Minimum date: tomorrow
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split('T')[0];

  const handleSubmit = async () => {
    if (!newDate) {
      toast('Please select a new date.', 'warning');
      return;
    }
    setLoading(true);
    try {
      await bookingsApi.reschedule(booking.id, newDate);
      toast('Booking rescheduled successfully!', 'success');
      onSuccess();
    } catch {
      toast('Failed to reschedule booking.', 'error');
    }
    setLoading(false);
  };

  return (
    <div
      className="prof-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="prof-modal">
        <div className="prof-modal-header">
          <h3>
            <Calendar size={18} /> Reschedule Booking
          </h3>
          <button onClick={onClose} className="prof-modal-close">
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '1.5rem' }}>
          <p style={{ fontWeight: 700, color: 'var(--secondary)', marginBottom: '1rem' }}>
            {tourTitle}
          </p>

          {/* Current date */}
          <div
            className="prof-reschedule-current"
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
            }}
          >
            <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 4 }}>Current Date</p>
            <p style={{ fontWeight: 600, color: '#475569', margin: 0 }}>{currentDate}</p>
          </div>

          {/* New date picker */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#475569',
                marginBottom: 6,
              }}
            >
              New Date *
            </label>
            <input
              type="date"
              value={newDate}
              min={minDateStr}
              onChange={(e) => setNewDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1.5px solid #e2e8f0',
                borderRadius: 10,
                fontSize: '0.88rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Warning */}
          <div
            style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: 10,
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <AlertCircle size={15} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
            <p style={{ fontSize: '0.78rem', color: '#92400e', margin: 0, lineHeight: 1.5 }}>
              Rescheduling is subject to availability. You will be notified if the selected date is
              not available.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="prof-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              className="prof-btn-primary"
              onClick={handleSubmit}
              disabled={loading || !newDate}
            >
              {loading ? 'Rescheduling...' : 'Confirm Reschedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
