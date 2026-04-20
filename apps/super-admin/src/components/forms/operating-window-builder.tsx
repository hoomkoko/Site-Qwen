'use client';

import { useCallback } from 'react';

import { WEEKDAY_CODES, WEEKDAY_LABELS, type WeekdayCode } from '@/lib/availability-rule-engine';

const DAYS = WEEKDAY_CODES;
type Day = WeekdayCode;

export interface OperatingWindow {
  label: string;
  startTime: string;
  endTime: string;
  daysOfWeek: Day[];
  note: string;
}

interface OperatingWindowBuilderProps {
  name: string;
  value: OperatingWindow[];
  onChange: (windows: OperatingWindow[]) => void;
}

function emptyWindow(): OperatingWindow {
  return { label: '', startTime: '', endTime: '', daysOfWeek: [], note: '' };
}

function WindowCard({
  window: win,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  window: OperatingWindow;
  index: number;
  total: number;
  onChange: (updated: OperatingWindow) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const toggleDay = (day: Day) => {
    const next = win.daysOfWeek.includes(day)
      ? win.daysOfWeek.filter((d) => d !== day)
      : [...win.daysOfWeek, day];
    onChange({ ...win, daysOfWeek: next });
  };

  const setQuick = (preset: 'weekdays' | 'weekends' | 'all') => {
    const map: Record<typeof preset, Day[]> = {
      weekdays: ['MO', 'TU', 'WE', 'TH', 'FR'],
      weekends: ['SA', 'SU'],
      all: [...DAYS],
    };
    onChange({ ...win, daysOfWeek: map[preset] });
  };

  return (
    <div className="owb-card">
      <div className="owb-card-header">
        <span className="owb-card-index">Window {index + 1}</span>
        <div className="owb-card-header-actions">
          <button
            type="button"
            className="irt-order-btn"
            disabled={index === 0}
            aria-label="Move up"
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="irt-order-btn"
            disabled={index === total - 1}
            aria-label="Move down"
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className="irt-remove-btn"
            aria-label="Remove window"
            onClick={onRemove}
          >
            ×
          </button>
        </div>
      </div>

      <div className="owb-grid">
        <label className="owb-field">
          <span>Label</span>
          <input
            type="text"
            value={win.label}
            placeholder="e.g. Morning tour"
            onChange={(e) => onChange({ ...win, label: e.target.value })}
            className="irt-input"
          />
        </label>

        <label className="owb-field">
          <span>Start time</span>
          <input
            type="time"
            value={win.startTime}
            onChange={(e) => onChange({ ...win, startTime: e.target.value })}
            className="irt-input"
          />
        </label>

        <label className="owb-field">
          <span>End time</span>
          <input
            type="time"
            value={win.endTime}
            onChange={(e) => onChange({ ...win, endTime: e.target.value })}
            className="irt-input"
          />
        </label>

        <label className="owb-field owb-field-full">
          <span>Note</span>
          <input
            type="text"
            value={win.note}
            placeholder="Optional note"
            onChange={(e) => onChange({ ...win, note: e.target.value })}
            className="irt-input"
          />
        </label>
      </div>

      <div className="owb-days-row">
        <span className="owb-days-label">Days</span>
        <div className="owb-day-grid">
          {DAYS.map((day) => (
            <label key={day} className="owb-day-chip" data-active={win.daysOfWeek.includes(day)}>
              <input
                type="checkbox"
                checked={win.daysOfWeek.includes(day)}
                onChange={() => toggleDay(day)}
                className="owb-day-checkbox"
              />
              {WEEKDAY_LABELS[day]}
            </label>
          ))}
        </div>
        <div className="owb-quick-btns">
          <button type="button" className="irt-btn-cancel" onClick={() => setQuick('weekdays')}>
            Weekdays
          </button>
          <button type="button" className="irt-btn-cancel" onClick={() => setQuick('weekends')}>
            Weekends
          </button>
          <button type="button" className="irt-btn-cancel" onClick={() => setQuick('all')}>
            All days
          </button>
        </div>
      </div>
    </div>
  );
}

export function OperatingWindowBuilder({
  name,
  value: windows,
  onChange,
}: OperatingWindowBuilderProps) {
  const addWindow = useCallback(() => {
    onChange([...windows, emptyWindow()]);
  }, [windows, onChange]);

  const updateWindow = useCallback(
    (index: number, updated: OperatingWindow) => {
      onChange(windows.map((w, i) => (i === index ? updated : w)));
    },
    [windows, onChange]
  );

  const removeWindow = useCallback(
    (index: number) => {
      onChange(windows.filter((_, i) => i !== index));
    },
    [windows, onChange]
  );

  const moveWindow = useCallback(
    (index: number, dir: -1 | 1) => {
      const to = index + dir;
      if (to < 0 || to >= windows.length) return;
      const next = [...windows];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      onChange(next);
    },
    [windows, onChange]
  );

  return (
    <div className="owb-root">
      <input type="hidden" name={name} value={JSON.stringify(windows)} />

      {windows.length === 0 ? (
        <p className="irt-empty">No operating windows defined.</p>
      ) : (
        <div className="owb-cards">
          {windows.map((win, i) => (
            <WindowCard
              key={i}
              window={win}
              index={i}
              total={windows.length}
              onChange={(updated) => updateWindow(i, updated)}
              onRemove={() => removeWindow(i)}
              onMove={(dir) => moveWindow(i, dir)}
            />
          ))}
        </div>
      )}

      <button type="button" className="irt-add-btn" onClick={addWindow}>
        + Add operating window
      </button>
    </div>
  );
}
