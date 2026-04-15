'use client';

import { useState } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

// Short-form day labels used in the UI (matches Mon/Tue/... casing)
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
type Day = (typeof DAYS)[number];

interface OperatingWindow {
  label: string;
  startTime: string;
  endTime: string;
  daysOfWeek: Day[];
  note: string;
}

// ─── Parse / serialise ────────────────────────────────────────────────────────

/**
 * Normalise a raw day string like "MON", "Monday", "mon" → "Mon"
 * Returns null if it doesn't match a known day.
 */
function normalizeDay(raw: string): Day | null {
  const s = raw.trim();
  if (!s) return null;
  // Compare first 3 chars case-insensitively
  const prefix = s.slice(0, 3).charAt(0).toUpperCase() + s.slice(1, 3).toLowerCase();
  return DAYS.includes(prefix as Day) ? (prefix as Day) : null;
}

function parseWindows(raw: string): OperatingWindow[] {
  if (!raw.trim()) return [];
  return raw
    .split('\n')
    .map((line) => {
      const parts = line.split('|').map((p) => p.trim());
      const daysRaw = parts[3] ?? '';
      const days = daysRaw
        .split(',')
        .map(normalizeDay)
        .filter((d): d is Day => d !== null);
      return {
        label: parts[0] ?? '',
        startTime: parts[1] ?? '',
        endTime: parts[2] ?? '',
        daysOfWeek: days,
        note: parts[4] ?? '',
      };
    })
    .filter((w) => w.label || w.startTime || w.daysOfWeek.length > 0);
}

function serializeWindows(windows: OperatingWindow[]): string {
  return windows
    .map((w) => [w.label, w.startTime, w.endTime, w.daysOfWeek.join(', '), w.note].join(' | '))
    .join('\n');
}

function makeEmptyWindow(): OperatingWindow {
  return { label: '', startTime: '', endTime: '', daysOfWeek: [], note: '' };
}

// ─── Day preset helpers ───────────────────────────────────────────────────────

const PRESETS: Record<string, Day[]> = {
  weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  weekends: ['Sat', 'Sun'],
  all: [...DAYS],
};

// ─── Component ────────────────────────────────────────────────────────────────

interface OperatingWindowBuilderProps {
  /** Form field name for the hidden input */
  name: string;
  /** Initial pipe-delimited value (from server data) */
  defaultValue: string;
  /** Called whenever any window is mutated, for dirty-state tracking */
  onChange?: () => void;
}

export function OperatingWindowBuilder({
  name,
  defaultValue,
  onChange,
}: OperatingWindowBuilderProps) {
  const [windows, setWindows] = useState<OperatingWindow[]>(() => parseWindows(defaultValue));

  const serialized = serializeWindows(windows);

  // ── Mutation helpers ─────────────────────────────────────────────────────

  function update<K extends keyof OperatingWindow>(
    index: number,
    key: K,
    value: OperatingWindow[K]
  ) {
    setWindows((prev) => {
      onChange?.();
      return prev.map((w, i) => (i === index ? { ...w, [key]: value } : w));
    });
  }

  const toggleDay = (index: number, day: Day) => {
    const current = windows[index].daysOfWeek;
    const has = current.includes(day);
    const next = has ? current.filter((d) => d !== day) : [...current, day];
    // Keep canonical week order
    const sorted = DAYS.filter((d) => next.includes(d));
    update(index, 'daysOfWeek', sorted);
  };

  const applyPreset = (index: number, preset: keyof typeof PRESETS) => {
    update(index, 'daysOfWeek', PRESETS[preset]);
  };

  const addWindow = () => {
    setWindows((prev) => {
      onChange?.();
      return [...prev, makeEmptyWindow()];
    });
  };

  const removeWindow = (index: number) => {
    setWindows((prev) => {
      onChange?.();
      return prev.filter((_, i) => i !== index);
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="repeater-field owb-field">
      <div className="repeater-field-head">
        <span className="repeater-field-label">Operating windows</span>
        <span className="field-hint repeater-hint">
          Define when this option runs. Each window has a day schedule and time range.
        </span>
      </div>

      <input type="hidden" name={name} value={serialized} />

      {windows.length === 0 ? (
        <p className="repeater-empty">No operating windows defined.</p>
      ) : (
        <div className="owb-windows">
          {windows.map((window, index) => (
            <div key={index} className="owb-window-card">
              {/* Card header: label + remove */}
              <div className="owb-window-header">
                <input
                  type="text"
                  className="owb-label-input"
                  value={window.label}
                  onChange={(e) => update(index, 'label', e.target.value)}
                  placeholder="Window label (e.g. Morning)"
                  aria-label="Window label"
                />
                <button
                  type="button"
                  className="repeater-btn repeater-btn-remove"
                  onClick={() => removeWindow(index)}
                  aria-label="Remove operating window"
                  title="Remove"
                >
                  ×
                </button>
              </div>

              {/* Time range */}
              <div className="owb-time-row">
                <label className="owb-time-field">
                  <span>Start</span>
                  <input
                    type="time"
                    value={window.startTime}
                    onChange={(e) => update(index, 'startTime', e.target.value)}
                    aria-label="Start time"
                  />
                </label>
                <span className="owb-time-sep" aria-hidden="true">
                  →
                </span>
                <label className="owb-time-field">
                  <span>End</span>
                  <input
                    type="time"
                    value={window.endTime}
                    onChange={(e) => update(index, 'endTime', e.target.value)}
                    aria-label="End time"
                  />
                </label>
              </div>

              {/* Day selection */}
              <div className="owb-days-row">
                <div className="owb-day-presets" role="group" aria-label="Day preset shortcuts">
                  {(['weekdays', 'weekends', 'all'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="owb-preset-btn"
                      onClick={() => applyPreset(index, preset)}
                    >
                      {preset === 'all'
                        ? 'Every day'
                        : preset.charAt(0).toUpperCase() + preset.slice(1)}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="owb-preset-btn owb-preset-btn-clear"
                    onClick={() => update(index, 'daysOfWeek', [])}
                  >
                    Clear
                  </button>
                </div>

                <div className="owb-day-grid" role="group" aria-label="Days of week">
                  {DAYS.map((day) => (
                    <label key={day} className="owb-day-checkbox">
                      <input
                        type="checkbox"
                        checked={window.daysOfWeek.includes(day)}
                        onChange={() => toggleDay(index, day)}
                      />
                      <span>{day}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Optional note */}
              <label className="owb-note-label">
                <span>Note</span>
                <input
                  type="text"
                  className="owb-note-input"
                  value={window.note}
                  onChange={(e) => update(index, 'note', e.target.value)}
                  placeholder="Optional note about this window"
                  aria-label="Window note"
                />
              </label>
            </div>
          ))}
        </div>
      )}

      <button type="button" className="repeater-add-btn" onClick={addWindow}>
        + Add operating window
      </button>
    </div>
  );
}
