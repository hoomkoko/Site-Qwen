'use client';

import { useState } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RepeaterColumnType = 'text' | 'number' | 'select' | 'textarea' | 'date' | 'time';

export interface RepeaterColumn {
  key: string;
  label: string;
  type: RepeaterColumnType;
  options?: { value: string; label: string }[];
  placeholder?: string;
  /** Rough column width hint, e.g. "160px" */
  width?: string;
}

type RepeaterRow = Record<string, string>;

// ─── Serialisation helpers ────────────────────────────────────────────────────

/**
 * Parse a newline-separated, pipe-delimited string (the format used by the
 * current server actions) into an array of row objects keyed by column.
 */
function parseRows(raw: string, columns: RepeaterColumn[]): RepeaterRow[] {
  if (!raw.trim()) return [];
  return raw
    .split('\n')
    .map((line) => {
      const parts = line.split('|').map((p) => p.trim());
      const row: RepeaterRow = {};
      columns.forEach((col, i) => {
        row[col.key] = parts[i] ?? '';
      });
      return row;
    })
    .filter((row) => Object.values(row).some(Boolean));
}

/**
 * Serialise rows back to the pipe-delimited format the server actions expect.
 * All column values are included; the server handles empty trailing parts.
 */
function serializeRows(rows: RepeaterRow[], columns: RepeaterColumn[]): string {
  return rows.map((row) => columns.map((col) => row[col.key] ?? '').join(' | ')).join('\n');
}

function makeEmptyRow(columns: RepeaterColumn[]): RepeaterRow {
  return Object.fromEntries(columns.map((col) => [col.key, '']));
}

// ─── Component ────────────────────────────────────────────────────────────────

interface InlineRepeaterTableProps {
  /** Form field name — maps to the hidden input */
  name: string;
  /** Visible label rendered above the table */
  label: string;
  /** Column definitions */
  columns: RepeaterColumn[];
  /** Initial pipe-delimited string value (from server data) */
  defaultValue: string;
  /** Label for the add-row button */
  addLabel?: string;
  /** Shown when the list is empty */
  emptyMessage?: string;
  /** Optional helper text below the label */
  hint?: string;
  /** Called whenever any row is mutated, for dirty-state tracking */
  onChange?: () => void;
}

export function InlineRepeaterTable({
  name,
  label,
  columns,
  defaultValue,
  addLabel = 'Add row',
  emptyMessage = 'No entries yet.',
  hint,
  onChange,
}: InlineRepeaterTableProps) {
  const [rows, setRows] = useState<RepeaterRow[]>(() => parseRows(defaultValue, columns));

  const serialized = serializeRows(rows, columns);

  // ── Mutation helpers ─────────────────────────────────────────────────────

  const updateCell = (rowIndex: number, key: string, value: string) => {
    setRows((prev) => {
      onChange?.();
      return prev.map((row, i) => (i === rowIndex ? { ...row, [key]: value } : row));
    });
  };

  const addRow = () => {
    setRows((prev) => {
      onChange?.();
      return [...prev, makeEmptyRow(columns)];
    });
  };

  const removeRow = (index: number) => {
    setRows((prev) => {
      onChange?.();
      return prev.filter((_, i) => i !== index);
    });
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    setRows((prev) => {
      onChange?.();
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="repeater-field">
      {/* Label row */}
      <div className="repeater-field-head">
        <span className="repeater-field-label">{label}</span>
        {hint && <span className="field-hint repeater-hint">{hint}</span>}
      </div>

      {/* Hidden input carries the serialised value for form submission */}
      <input type="hidden" name={name} value={serialized} />

      {rows.length === 0 ? (
        <p className="repeater-empty">{emptyMessage}</p>
      ) : (
        <div className="repeater-table-wrapper">
          <table className="repeater-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                    {col.label}
                  </th>
                ))}
                <th className="repeater-col-actions" aria-label="Row actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.type === 'select' ? (
                        <select
                          value={row[col.key] ?? ''}
                          onChange={(e) => updateCell(rowIndex, col.key, e.target.value)}
                          aria-label={col.label}
                        >
                          <option value="">—</option>
                          {col.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : col.type === 'textarea' ? (
                        <textarea
                          value={row[col.key] ?? ''}
                          onChange={(e) => updateCell(rowIndex, col.key, e.target.value)}
                          placeholder={col.placeholder}
                          rows={2}
                          aria-label={col.label}
                        />
                      ) : (
                        <input
                          type={
                            col.type === 'number'
                              ? 'number'
                              : col.type === 'date'
                                ? 'date'
                                : col.type === 'time'
                                  ? 'time'
                                  : 'text'
                          }
                          value={row[col.key] ?? ''}
                          onChange={(e) => updateCell(rowIndex, col.key, e.target.value)}
                          placeholder={col.placeholder}
                          aria-label={col.label}
                        />
                      )}
                    </td>
                  ))}

                  {/* Row action buttons */}
                  <td className="repeater-col-actions">
                    <div className="repeater-row-actions">
                      <button
                        type="button"
                        className="repeater-btn"
                        onClick={() => moveRow(rowIndex, -1)}
                        disabled={rowIndex === 0}
                        aria-label="Move row up"
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="repeater-btn"
                        onClick={() => moveRow(rowIndex, 1)}
                        disabled={rowIndex === rows.length - 1}
                        aria-label="Move row down"
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="repeater-btn repeater-btn-remove"
                        onClick={() => removeRow(rowIndex)}
                        aria-label="Remove row"
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button type="button" className="repeater-add-btn" onClick={addRow}>
        + {addLabel}
      </button>
    </div>
  );
}
