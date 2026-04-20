'use client';

import { useCallback, useState } from 'react';

const REASON_OPTIONS = [
  { value: 'Holiday', label: 'Holiday' },
  { value: 'Maintenance', label: 'Maintenance' },
  { value: 'Weather', label: 'Weather' },
  { value: 'Special Event', label: 'Special Event' },
  { value: 'Other', label: 'Other' },
];

const SCOPE_OPTIONS = [
  { value: 'this-option', label: 'This option only' },
  { value: 'all-options', label: 'All options on this tour' },
];

export interface BlackoutDateRange {
  startDate: string;
  endDate: string;
  reason: string;
  scope: string;
}

interface BlackoutDateRangeListProps {
  name: string;
  value: BlackoutDateRange[];
  onChange: (ranges: BlackoutDateRange[]) => void;
}

function emptyRange(): BlackoutDateRange {
  return { startDate: '', endDate: '', reason: '', scope: 'this-option' };
}

export function BlackoutDateRangeList({
  name,
  value: ranges,
  onChange,
}: BlackoutDateRangeListProps) {
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const addRange = useCallback(() => {
    onChange([...ranges, emptyRange()]);
  }, [ranges, onChange]);

  const updateRange = useCallback(
    (index: number, field: keyof BlackoutDateRange, val: string) => {
      onChange(ranges.map((r, i) => (i === index ? { ...r, [field]: val } : r)));
    },
    [ranges, onChange]
  );

  const removeRange = useCallback(
    (index: number) => {
      onChange(ranges.filter((_, i) => i !== index));
      setDeleteConfirm(null);
    },
    [ranges, onChange]
  );

  return (
    <div className="bdrl-root">
      <input type="hidden" name={name} value={JSON.stringify(ranges)} />

      {ranges.length === 0 ? (
        <p className="irt-empty">No blackout dates defined.</p>
      ) : (
        <div className="bdrl-list">
          {ranges.map((range, i) => (
            <div key={i} className="bdrl-row">
              <label className="bdrl-field">
                <span>Start date</span>
                <input
                  type="date"
                  value={range.startDate}
                  onChange={(e) => updateRange(i, 'startDate', e.target.value)}
                  className="irt-input"
                />
              </label>

              <label className="bdrl-field">
                <span>End date</span>
                <input
                  type="date"
                  value={range.endDate}
                  min={range.startDate || undefined}
                  onChange={(e) => updateRange(i, 'endDate', e.target.value)}
                  className="irt-input"
                />
              </label>

              <label className="bdrl-field">
                <span>Reason</span>
                <select
                  value={range.reason}
                  onChange={(e) => updateRange(i, 'reason', e.target.value)}
                  className="irt-select"
                >
                  <option value="">Select reason</option>
                  {REASON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="bdrl-field">
                <span>Scope</span>
                <select
                  value={range.scope}
                  onChange={(e) => updateRange(i, 'scope', e.target.value)}
                  className="irt-select"
                >
                  {SCOPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="bdrl-actions">
                {deleteConfirm === i ? (
                  <span className="irt-delete-confirm">
                    Remove?{' '}
                    <button type="button" className="irt-btn-danger" onClick={() => removeRange(i)}>
                      Yes
                    </button>{' '}
                    <button
                      type="button"
                      className="irt-btn-cancel"
                      onClick={() => setDeleteConfirm(null)}
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="irt-remove-btn"
                    aria-label={`Remove blackout range ${i + 1}`}
                    onClick={() => setDeleteConfirm(i)}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button type="button" className="irt-add-btn" onClick={addRange}>
        + Add blackout period
      </button>
    </div>
  );
}
