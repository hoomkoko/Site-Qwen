'use client';

import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  WEEKDAY_LABELS,
  type DerivedAvailabilityCalendar,
  type DerivedAvailabilityDay,
} from '@/lib/availability-rule-engine';
import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

interface AvailabilityCalendarRow {
  option: TourStudioOptionCard;
  calendar: DerivedAvailabilityCalendar;
}

interface AvailabilityDerivedCalendarProps {
  rows: AvailabilityCalendarRow[];
  selectedIds: Set<string>;
  allSelected: boolean;
  onToggleAll: () => void;
  onToggleOption: (optionId: string) => void;
  onEditOption?: (optionId: string) => void;
}

interface SelectedCellDescriptor {
  key: string;
  option: TourStudioOptionCard;
  calendar: DerivedAvailabilityCalendar;
  day: DerivedAvailabilityDay;
}

const STATE_LABELS: Record<DerivedAvailabilityDay['state'], string> = {
  available: 'Available',
  limited: 'Limited',
  blocked: 'Blocked',
  unscheduled: 'Unscheduled',
  inactive: 'Inactive',
};

const LEGEND_ORDER: DerivedAvailabilityDay['state'][] = [
  'available',
  'limited',
  'blocked',
  'unscheduled',
  'inactive',
];

function buildCellKey(optionId: string, date: string) {
  return `${optionId}:${date}`;
}

function formatDayHeader(day: DerivedAvailabilityDay) {
  const utcDate = new Date(`${day.date}T00:00:00.000Z`);
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(utcDate),
    day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: 'UTC' }).format(utcDate),
    weekday: WEEKDAY_LABELS[day.dayCode],
  };
}

function formatFullDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function getFallbackSelection(rows: AvailabilityCalendarRow[]) {
  for (const row of rows) {
    const preferred =
      row.calendar.days.find((day) => day.state === 'available') ??
      row.calendar.days.find((day) => day.state === 'limited') ??
      row.calendar.days.find((day) => day.state === 'blocked') ??
      row.calendar.days[0];

    if (preferred) {
      return buildCellKey(row.option.id, preferred.date);
    }
  }

  return null;
}

export function AvailabilityDerivedCalendar({
  rows,
  selectedIds,
  allSelected,
  onToggleAll,
  onToggleOption,
  onEditOption,
}: AvailabilityDerivedCalendarProps) {
  const [selectedCellKey, setSelectedCellKey] = useState<string | null>(null);
  const headerDays = rows[0]?.calendar.days ?? [];

  const cells = useMemo(
    () =>
      rows.flatMap((row) =>
        row.calendar.days.map((day) => ({
          key: buildCellKey(row.option.id, day.date),
          option: row.option,
          calendar: row.calendar,
          day,
        }))
      ),
    [rows]
  );

  useEffect(() => {
    if (!cells.length) {
      setSelectedCellKey(null);
      return;
    }

    if (selectedCellKey && cells.some((cell) => cell.key === selectedCellKey)) {
      return;
    }

    setSelectedCellKey(getFallbackSelection(rows));
  }, [cells, rows, selectedCellKey]);

  const selectedCell = cells.find((cell) => cell.key === selectedCellKey) ?? null;

  if (!rows.length) {
    return null;
  }

  return (
    <div className="avail-derived-shell">
      <div className="avail-derived-meta">
        <div className="avail-calendar-legend" aria-label="Derived availability legend">
          {LEGEND_ORDER.map((state) => (
            <span key={state} className="avail-calendar-legend-item">
              <span className="avail-calendar-legend-swatch" data-state={state} />
              <span>{STATE_LABELS[state]}</span>
            </span>
          ))}
        </div>
        <p className="avail-derived-note">
          Calendar cells are derived from recurrence, windows, blackouts, capacity posture, and
          release rules.
        </p>
      </div>

      <div className="avail-derived-grid">
        <div className="avail-calendar-wrap">
          <table className="avail-calendar-table">
            <thead>
              <tr>
                <th className="avail-calendar-option-head">
                  <label className="avail-row-checkbox">
                    <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
                  </label>
                </th>
                {headerDays.map((day) => {
                  const header = formatDayHeader(day);
                  return (
                    <th key={day.date} className="avail-calendar-header-cell" scope="col">
                      <span>{header.weekday}</span>
                      <strong>{header.day}</strong>
                      <small>{header.month}</small>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ option, calendar }) => (
                <tr
                  key={option.id}
                  data-inactive={option.status.toLowerCase() === 'inactive' ? 'true' : undefined}
                  data-selected={selectedIds.has(option.id) ? 'true' : undefined}
                >
                  <td className="avail-calendar-option-cell">
                    <label className="avail-calendar-option-select">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(option.id)}
                        onChange={() => onToggleOption(option.id)}
                      />
                    </label>
                    <div className="avail-calendar-option-copy">
                      <div className="avail-option-title">
                        <span>{option.title}</span>
                        {option.isDefault ? (
                          <span className="avail-badge-default">Default</span>
                        ) : null}
                      </div>
                      <div className="avail-calendar-option-meta">
                        <StatusBadge tone={option.state}>{option.status}</StatusBadge>
                        <span>{calendar.summary.scheduleSummary}</span>
                      </div>
                      <div className="avail-calendar-option-submeta">
                        <span>{calendar.summary.capacitySummary}</span>
                        {onEditOption ? (
                          <button
                            type="button"
                            className="control-secondary-link"
                            onClick={() => onEditOption(option.id)}
                          >
                            Edit rules
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  {calendar.days.map((day) => (
                    <td key={day.date} className="avail-calendar-day-cell">
                      <button
                        type="button"
                        className="avail-calendar-day-btn"
                        data-state={day.state}
                        data-selected={
                          selectedCellKey === buildCellKey(option.id, day.date) ? 'true' : undefined
                        }
                        onClick={() => setSelectedCellKey(buildCellKey(option.id, day.date))}
                        title={`${formatFullDate(day.date)} — ${STATE_LABELS[day.state]}`}
                      >
                        <span>{STATE_LABELS[day.state].slice(0, 1)}</span>
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="avail-calendar-inspector" aria-live="polite">
          {selectedCell ? (
            <>
              <div className="avail-calendar-inspector-header">
                <span className="avail-calendar-inspector-kicker">Derived availability</span>
                <h4>{formatFullDate(selectedCell.day.date)}</h4>
                <p>{selectedCell.option.title}</p>
              </div>

              <div className="avail-calendar-inspector-state">
                <span className="avail-calendar-state-pill" data-state={selectedCell.day.state}>
                  {STATE_LABELS[selectedCell.day.state]}
                </span>
                <span>{selectedCell.calendar.summary.availabilityType.replaceAll('_', ' ')}</span>
              </div>

              <dl className="avail-calendar-inspector-facts">
                <div>
                  <dt>Schedule</dt>
                  <dd>{selectedCell.calendar.summary.scheduleSummary}</dd>
                </div>
                <div>
                  <dt>Recurrence</dt>
                  <dd>{selectedCell.calendar.summary.recurrenceSummary}</dd>
                </div>
                <div>
                  <dt>Capacity</dt>
                  <dd>{selectedCell.calendar.summary.capacitySummary}</dd>
                </div>
              </dl>

              <div className="avail-calendar-inspector-section">
                <h5>Why this day looks this way</h5>
                <ul className="avail-calendar-inspector-list">
                  {selectedCell.day.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>

              {selectedCell.day.matchingWindows.length ? (
                <div className="avail-calendar-inspector-section">
                  <h5>Matching windows</h5>
                  <div className="avail-calendar-chip-row">
                    {selectedCell.day.matchingWindows.map((windowLabel) => (
                      <span key={windowLabel} className="avail-calendar-chip">
                        {windowLabel}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {selectedCell.day.slotDetails.length ? (
                <div className="avail-calendar-inspector-section">
                  <h5>Time slots</h5>
                  <div className="avail-calendar-slot-list">
                    {selectedCell.day.slotDetails.map((slot) => (
                      <div key={slot.slot} className="avail-calendar-slot-card">
                        <strong>{slot.slot}</strong>
                        <span>
                          {slot.capacity !== null
                            ? `${slot.capacity} guest cap`
                            : 'Inherited capacity'}
                        </span>
                        {slot.note ? <small>{slot.note}</small> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {onEditOption ? (
                <button
                  type="button"
                  className="control-action-btn"
                  onClick={() => onEditOption(selectedCell.option.id)}
                >
                  Open option rules
                </button>
              ) : null}
            </>
          ) : (
            <p className="avail-derived-note">
              Select a calendar cell to inspect the derived rule state.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
