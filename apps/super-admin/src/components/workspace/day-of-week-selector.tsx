'use client';

import { useState } from 'react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
type Day = (typeof DAYS)[number];

const WEEKDAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKENDS: Day[] = ['Sat', 'Sun'];

function parseRaw(raw: string): Day[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,\n]/)
    .map((s) => {
      const trimmed = s.trim();
      const prefix = trimmed.charAt(0).toUpperCase() + trimmed.slice(1, 3).toLowerCase();
      return DAYS.includes(prefix as Day) ? (prefix as Day) : null;
    })
    .filter((d): d is Day => d !== null);
}

function serializeDays(days: Day[]): string {
  return days.join(', ');
}

interface DayOfWeekSelectorProps {
  name: string;
  label?: string;
  defaultValue?: string; // comma or newline separated day names
  hint?: string;
  onChange?: () => void;
}

export function DayOfWeekSelector({
  name,
  label = 'Recurring days',
  defaultValue = '',
  hint,
  onChange,
}: DayOfWeekSelectorProps) {
  const [selected, setSelected] = useState<Set<Day>>(() => new Set(parseRaw(defaultValue)));

  function toggle(day: Day) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(day)) {
        next.delete(day);
      } else {
        next.add(day);
      }
      return next;
    });
    onChange?.();
  }

  function selectGroup(days: Day[]) {
    setSelected((prev) => {
      const next = new Set(prev);
      const allSelected = days.every((d) => next.has(d));
      if (allSelected) {
        days.forEach((d) => next.delete(d));
      } else {
        days.forEach((d) => next.add(d));
      }
      return next;
    });
    onChange?.();
  }

  // Maintain DAYS order in serialized output
  const orderedSelected = DAYS.filter((d) => selected.has(d));

  return (
    <div className="day-selector-field">
      {label && <span className="day-selector-label">{label}</span>}
      {hint && <p className="field-hint">{hint}</p>}
      <input type="hidden" name={name} value={serializeDays(orderedSelected)} />
      <div className="day-selector-grid">
        {DAYS.map((day) => (
          <label key={day} className="day-selector-item">
            <input
              type="checkbox"
              className="day-selector-checkbox"
              checked={selected.has(day)}
              onChange={() => toggle(day)}
            />
            <span
              className="day-selector-chip"
              data-selected={selected.has(day) ? 'true' : 'false'}
            >
              {day}
            </span>
          </label>
        ))}
      </div>
      <div className="day-selector-shortcuts">
        <button
          type="button"
          className="day-selector-shortcut"
          data-active={WEEKDAYS.every((d) => selected.has(d)) ? 'true' : 'false'}
          onClick={() => selectGroup(WEEKDAYS)}
        >
          Weekdays
        </button>
        <button
          type="button"
          className="day-selector-shortcut"
          data-active={WEEKENDS.every((d) => selected.has(d)) ? 'true' : 'false'}
          onClick={() => selectGroup(WEEKENDS)}
        >
          Weekends
        </button>
        <button
          type="button"
          className="day-selector-shortcut"
          onClick={() => {
            setSelected(new Set(DAYS));
            onChange?.();
          }}
        >
          All days
        </button>
        <button
          type="button"
          className="day-selector-shortcut"
          onClick={() => {
            setSelected(new Set());
            onChange?.();
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
