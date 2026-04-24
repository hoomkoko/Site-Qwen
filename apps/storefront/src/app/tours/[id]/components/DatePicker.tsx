'use client';

import React, { useEffect, useState } from 'react';

interface DatePickerProps {
  value: string;
  min: string;
  max?: string | null;
  blackoutDates?: Array<{ startDate: string; endDate: string | null }>;
  onChange: (d: string) => void;
  availableDays?: number[];
  availableDates?: Record<string, boolean>;
  requireKnownAvailability?: boolean;
  availabilityLoading?: boolean;
  onVisibleRangeChange?: (from: string, to: string) => void;
  inline?: boolean;
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateKeyForDay(month: Date, day: number) {
  return formatDateKey(new Date(month.getFullYear(), month.getMonth(), day));
}

function isBlackoutDate(
  dateKey: string,
  blackoutDates: Array<{ startDate: string; endDate: string | null }>
) {
  return blackoutDates.some((blackout) => {
    const endDate = blackout.endDate || blackout.startDate;
    return dateKey >= blackout.startDate && dateKey <= endDate;
  });
}

export function DatePicker({
  value,
  min,
  max,
  blackoutDates = [],
  onChange,
  availableDays,
  availableDates,
  requireKnownAvailability = false,
  availabilityLoading = false,
  onVisibleRangeChange,
  inline,
}: DatePickerProps) {
  const [month, setMonth] = useState(() => {
    const d = value ? new Date(value + 'T00:00:00') : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const days = availableDays && availableDays.length > 0 ? availableDays : [0, 1, 2, 3, 4, 5, 6];
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const minDate = min ? new Date(min + 'T00:00:00') : null;
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  useEffect(() => {
    if (!onVisibleRangeChange) return;
    const firstDay = dateKeyForDay(month, 1);
    const lastDay = dateKeyForDay(month, daysInMonth);
    onVisibleRangeChange(firstDay, lastDay);
  }, [daysInMonth, month, onVisibleRangeChange]);

  const isAvailable = (day: number) => {
    const dt = new Date(month.getFullYear(), month.getMonth(), day);
    const key = dateKeyForDay(month, day);
    if (minDate && key < min) return false;
    if (max && key > max) return false;
    if (isBlackoutDate(key, blackoutDates)) return false;
    if (!days.includes(dt.getDay())) return false;
    if (!availableDates) return true;
    if (Object.prototype.hasOwnProperty.call(availableDates, key)) {
      return availableDates[key] === true;
    }
    return requireKnownAvailability ? false : !availabilityLoading;
  };
  const isSelected = (day: number) => {
    if (!value) return false;
    const sel = new Date(value + 'T00:00:00');
    return (
      sel.getFullYear() === month.getFullYear() &&
      sel.getMonth() === month.getMonth() &&
      sel.getDate() === day
    );
  };
  const pick = (day: number) => {
    const m = String(month.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    onChange(`${month.getFullYear()}-${m}-${d}`);
  };

  return (
    <div style={{ padding: inline ? 0 : '1rem', userSelect: 'none' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.75rem',
        }}
      >
        <button
          type="button"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '1.2rem',
            padding: '0.25rem 0.5rem',
          }}
        >
          {'<'}
        </button>
        <strong style={{ fontSize: '0.95rem' }}>
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          {availabilityLoading ? (
            <span style={{ marginLeft: '0.4rem', color: '#94a3b8', fontSize: '0.72rem' }}>
              Checking
            </span>
          ) : null}
        </strong>
        <button
          type="button"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '1.2rem',
            padding: '0.25rem 0.5rem',
          }}
        >
          {'>'}
        </button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 2,
          textAlign: 'center',
          fontSize: '0.78rem',
        }}
      >
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} style={{ fontWeight: 700, color: '#94a3b8', padding: '0.3rem 0' }}>
            {d}
          </div>
        ))}
        {cells.map((day, i) =>
          day === null ? (
            <div key={`e${i}`} />
          ) : (
            <button
              key={day}
              type="button"
              disabled={!isAvailable(day)}
              onClick={() => isAvailable(day) && pick(day)}
              style={{
                padding: '0.45rem',
                borderRadius: '50%',
                border: 'none',
                cursor: isAvailable(day) ? 'pointer' : 'default',
                background: isSelected(day) ? 'var(--primary)' : 'transparent',
                color: isSelected(day) ? 'white' : isAvailable(day) ? '#1e293b' : '#cbd5e1',
                fontWeight: isSelected(day) ? 700 : 500,
                fontSize: '0.82rem',
                transition: 'all 0.15s',
              }}
            >
              {day}
            </button>
          )
        )}
      </div>
    </div>
  );
}
