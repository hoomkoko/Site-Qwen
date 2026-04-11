'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type DayStatus = 'available' | 'limited' | 'soldout' | 'blocked';

interface AvailabilityDay {
  date: string;
  availableSlots: number;
  status: DayStatus;
  note?: string | null;
}

interface AvailabilityCalendarProps {
  tourId: string;
  value?: string;
  minDate?: string;
  onChange: (date: string) => void;
}

const STATUS_STYLES: Record<DayStatus, { bg: string; text: string; ring?: string }> = {
  available: { bg: 'bg-teal-50 hover:bg-teal-100', text: 'text-teal-800' },
  limited: {
    bg: 'bg-amber-50 hover:bg-amber-100',
    text: 'text-amber-800',
    ring: 'ring-1 ring-amber-300',
  },
  soldout: { bg: 'bg-red-50', text: 'text-red-400 line-through' },
  blocked: { bg: 'bg-gray-100', text: 'text-gray-300' },
};

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function AvailabilityCalendar({
  tourId,
  value,
  minDate,
  onChange,
}: AvailabilityCalendarProps) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [availability, setAvailability] = useState<Map<string, AvailabilityDay>>(new Map());
  const [loading, setLoading] = useState(false);

  const fetchAvailability = useCallback(
    async (m: Date) => {
      setLoading(true);
      try {
        const from = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-01`;
        const lastDay = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
        const to = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${lastDay}`;
        const res = await fetch(`/api/tours/${tourId}/availability?from=${from}&to=${to}`);
        if (!res.ok) return;
        const data = await res.json();
        const map = new Map<string, AvailabilityDay>();
        for (const day of data.data?.availability ?? []) {
          map.set(day.date, day);
        }
        setAvailability(map);
      } catch {
        // keep previous data on failure
      } finally {
        setLoading(false);
      }
    },
    [tourId]
  );

  useEffect(() => {
    fetchAvailability(month);
  }, [month, fetchAvailability]);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const minDateObj = minDate ? new Date(minDate + 'T00:00:00') : today;

  const cells: (number | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const dateKey = (day: number) =>
    `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const isSelected = (day: number) => value === dateKey(day);
  const isPast = (day: number) => new Date(month.getFullYear(), month.getMonth(), day) < minDateObj;
  const statusFor = (day: number): DayStatus =>
    availability.get(dateKey(day))?.status ?? 'available';
  const isSelectable = (day: number) =>
    !isPast(day) && !['soldout', 'blocked'].includes(statusFor(day));

  const prevMonth = () => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1));
  const nextMonth = () => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1));

  const monthLabel = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const isPrevDisabled = month <= new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          disabled={isPrevDisabled}
          className="flex size-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-gray-700">
          {loading ? <span className="opacity-50">{monthLabel}</span> : monthLabel}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="flex size-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100"
          aria-label="Next month"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="mb-1 grid grid-cols-7 text-center">
        {DAY_LABELS.map((d) => (
          <span
            key={d}
            className="py-1 text-[0.65rem] font-bold tracking-wide text-gray-400 uppercase"
          >
            {d}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />;
          const status = statusFor(day);
          const past = isPast(day);
          const selectable = isSelectable(day);
          const selected = isSelected(day);
          const styles = STATUS_STYLES[status];
          const day_ = availability.get(dateKey(day));

          return (
            <button
              key={day}
              type="button"
              disabled={!selectable}
              onClick={() => selectable && onChange(dateKey(day))}
              title={
                day_?.note ??
                (status === 'limited' ? `${day_?.availableSlots ?? '?'} spots left` : undefined)
              }
              className={[
                'relative flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium transition-all',
                past
                  ? 'cursor-not-allowed opacity-30'
                  : selectable
                    ? 'cursor-pointer'
                    : 'cursor-not-allowed',
                selected
                  ? 'bg-teal ring-teal scale-105 text-white! shadow-sm ring-2'
                  : !past
                    ? `${styles.bg} ${styles.text} ${styles.ring ?? ''}`
                    : 'text-gray-300',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {day}
              {status === 'limited' && !selected && !past && (
                <span className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-amber-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-50 pt-3 text-[0.65rem] text-gray-500">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-sm bg-teal-100" /> Available
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-sm bg-amber-100 ring-1 ring-amber-300" />{' '}
          Limited
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-sm bg-red-100" /> Sold out
        </span>
      </div>
    </div>
  );
}
