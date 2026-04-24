'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
  monthCount?: 1 | 2;
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonths(date: Date, offset: number) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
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

function buildCells(month: Date) {
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDay; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  return cells;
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
  monthCount = 1,
}: DatePickerProps) {
  const [month, setMonth] = useState(() => {
    const d = value ? new Date(value + 'T00:00:00') : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const visibleMonths = useMemo(
    () => Array.from({ length: monthCount }, (_, index) => addMonths(month, index)),
    [month, monthCount]
  );
  const days = availableDays && availableDays.length > 0 ? availableDays : [0, 1, 2, 3, 4, 5, 6];
  const minDate = min ? new Date(min + 'T00:00:00') : null;
  const minMonth = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), 1) : null;
  const canGoPrevious = !minMonth || month > minMonth;

  useEffect(() => {
    if (!onVisibleRangeChange) return;
    const firstMonth = visibleMonths[0];
    const lastMonth = visibleMonths[visibleMonths.length - 1];
    const firstDay = dateKeyForDay(firstMonth, 1);
    const lastDay = dateKeyForDay(
      lastMonth,
      new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0).getDate()
    );
    onVisibleRangeChange(firstDay, lastDay);
  }, [onVisibleRangeChange, visibleMonths]);

  const isAvailable = (visibleMonth: Date, day: number) => {
    const dt = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
    const key = dateKeyForDay(visibleMonth, day);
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
  const hasKnownAvailability = (visibleMonth: Date, day: number) => {
    const key = dateKeyForDay(visibleMonth, day);
    return Boolean(availableDates && Object.prototype.hasOwnProperty.call(availableDates, key));
  };
  const isSelected = (visibleMonth: Date, day: number) => {
    if (!value) return false;
    const sel = new Date(value + 'T00:00:00');
    return (
      sel.getFullYear() === visibleMonth.getFullYear() &&
      sel.getMonth() === visibleMonth.getMonth() &&
      sel.getDate() === day
    );
  };
  const pick = (visibleMonth: Date, day: number) => {
    onChange(dateKeyForDay(visibleMonth, day));
  };

  return (
    <div className={inline ? 'p-4 select-none sm:p-5' : 'p-4 select-none'}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-foreground m-0 text-sm font-black">Select date</p>
          {availabilityLoading ? (
            <p className="text-muted-foreground m-0 mt-0.5 text-xs">Checking availability</p>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canGoPrevious}
            onClick={() => canGoPrevious && setMonth(addMonths(month, -1))}
            className="border-border hover:border-marine/50 bg-card text-foreground flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMonth(addMonths(month, 1))}
            className="border-border hover:border-marine/50 bg-card text-foreground flex h-8 w-8 items-center justify-center rounded-full border transition-colors"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {visibleMonths.map((visibleMonth, monthIndex) => (
          <div
            key={formatDateKey(visibleMonth)}
            className={monthIndex > 0 ? 'hidden sm:block' : undefined}
            data-calendar-month={formatDateKey(visibleMonth).slice(0, 7)}
          >
            <h3 className="text-foreground m-0 mb-3 text-center text-sm font-black">
              {visibleMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
            </h3>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((weekday) => (
                <div
                  key={weekday}
                  className="text-muted-foreground py-1.5 text-[0.68rem] font-bold"
                >
                  {weekday}
                </div>
              ))}
              {buildCells(visibleMonth).map((day, index) =>
                day === null ? (
                  <div key={`empty-${index}`} className="h-9" />
                ) : (
                  <DayButton
                    key={day}
                    day={day}
                    available={isAvailable(visibleMonth, day)}
                    selected={isSelected(visibleMonth, day)}
                    knownAvailability={hasKnownAvailability(visibleMonth, day)}
                    onClick={() => pick(visibleMonth, day)}
                  />
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DayButton({
  day,
  available,
  selected,
  knownAvailability,
  onClick,
}: {
  day: number;
  available: boolean;
  selected: boolean;
  knownAvailability: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={!available}
      onClick={onClick}
      className={[
        'relative mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors',
        selected
          ? 'bg-marine text-white'
          : available
            ? 'text-foreground hover:bg-marine/10'
            : 'text-muted-foreground/40 cursor-not-allowed',
      ]
        .filter(Boolean)
        .join(' ')}
      data-calendar-day={day}
      data-selected={selected ? 'true' : 'false'}
      data-available={available ? 'true' : 'false'}
    >
      {day}
      {knownAvailability && available && !selected ? (
        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--color-success)]" />
      ) : null}
    </button>
  );
}
