'use client';
import { useState } from 'react';

interface Props {
  value: string;
  min: string;
  onChange: (d: string) => void;
  availableDays?: number[];
  inline?: boolean;
}

export function DatePicker({ value, min, onChange, availableDays, inline }: Props) {
  const [month, setMonth] = useState(() => {
    const d = value ? new Date(value + 'T00:00:00') : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const days      = availableDays || [0, 1, 2, 3, 4, 5, 6];
  const daysInM   = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay  = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const minDate   = min ? new Date(min + 'T00:00:00') : null;
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInM; d++) cells.push(d);

  const isAvailable = (day: number) => {
    const dt = new Date(month.getFullYear(), month.getMonth(), day);
    if (minDate && dt < minDate) return false;
    return days.includes(dt.getDay());
  };
  const isSelected = (day: number) => {
    if (!value) return false;
    const sel = new Date(value + 'T00:00:00');
    return sel.getFullYear() === month.getFullYear() &&
           sel.getMonth()    === month.getMonth() &&
           sel.getDate()     === day;
  };
  const pick = (day: number) => {
    const m = String(month.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    onChange(`${month.getFullYear()}-${m}-${d}`);
  };

  const prevMonth = () => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1));
  const nextMonth = () => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1));

  return (
    <div className="pdp-datepicker" style={{ padding: inline ? 0 : '1rem', userSelect: 'none' }}>
      <div className="pdp-datepicker__header">
        <button type="button" className="pdp-datepicker__nav" onClick={prevMonth} aria-label="Previous month">&#8249;</button>
        <strong className="pdp-datepicker__month">
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </strong>
        <button type="button" className="pdp-datepicker__nav" onClick={nextMonth} aria-label="Next month">&#8250;</button>
      </div>
      <div className="pdp-datepicker__grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
          <div key={d} className="pdp-datepicker__weekday">{d}</div>
        ))}
        {cells.map((day, i) =>
          day === null ? <div key={`e${i}`} /> : (
            <button key={day} type="button"
              className={`pdp-datepicker__day${isSelected(day) ? ' pdp-datepicker__day--selected' : ''}${!isAvailable(day) ? ' pdp-datepicker__day--disabled' : ''}`}
              disabled={!isAvailable(day)}
              onClick={() => isAvailable(day) && pick(day)}
              aria-pressed={isSelected(day)}
              aria-label={`${day} ${month.toLocaleDateString('en-GB', { month: 'long' })}`}
            >
              {day}
            </button>
          )
        )}
      </div>
    </div>
  );
}
