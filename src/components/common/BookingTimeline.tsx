'use client';

import React from 'react';
import { CheckCircle, Clock, Star, MessageSquare, AlertCircle } from 'lucide-react';

const TIMELINE_STEPS = [
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'upcoming', label: 'Upcoming', icon: Clock },
  { key: 'completed', label: 'Completed', icon: Star },
  { key: 'reviewed', label: 'Reviewed', icon: MessageSquare },
];

export function getTimelineStatus(booking: { status: string; createdAt: string }): string {
  const s = booking.status?.toUpperCase();
  if (s === 'CANCELLED' || s === 'FAILED') return 'cancelled';
  if (s === 'PENDING') return 'confirmed';
  if (s === 'PAID') return 'upcoming';
  return 'confirmed';
}

export default function BookingTimeline({ status }: { status: string }) {
  if (status === 'cancelled') {
    return (
      <div className="bk-timeline bk-timeline--cancelled">
        <AlertCircle size={13} /> Booking Cancelled
      </div>
    );
  }

  const activeIdx = TIMELINE_STEPS.findIndex(s => s.key === status);

  return (
    <div className="bk-timeline">
      {TIMELINE_STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx < activeIdx;
        const current = idx === activeIdx;
        return (
          <React.Fragment key={step.key}>
            <div className={`bk-tl-step${done ? ' done' : current ? ' current' : ''}`}>
              <div className="bk-tl-dot">
                <Icon size={10} strokeWidth={done || current ? 2.5 : 1.5} />
              </div>
              <span className="bk-tl-label">{step.label}</span>
            </div>
            {idx < TIMELINE_STEPS.length - 1 && (
              <div className={`bk-tl-line${done ? ' done' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
