'use client';

import { useCallback, useId, useState } from 'react';

// ── Column definitions ────────────────────────────────────────────────────────

type ColumnType = 'text' | 'number' | 'select' | 'checkbox' | 'textarea';

interface ColumnBase {
  key: string;
  label: string;
  type: ColumnType;
  required?: boolean;
  placeholder?: string;
  width?: string;
}

interface TextColumn extends ColumnBase {
  type: 'text';
}
interface NumberColumn extends ColumnBase {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}
interface SelectColumn extends ColumnBase {
  type: 'select';
  options: { value: string; label: string }[];
}
interface CheckboxColumn extends ColumnBase {
  type: 'checkbox';
}
interface TextareaColumn extends ColumnBase {
  type: 'textarea';
  rows?: number;
}

export type ColumnDef = TextColumn | NumberColumn | SelectColumn | CheckboxColumn | TextareaColumn;

export type RowData = Record<string, string | number | boolean>;

// ── Props ─────────────────────────────────────────────────────────────────────

interface InlineRepeaterTableProps {
  /** Hidden input name — receives JSON string of rows array */
  name: string;
  columns: ColumnDef[];

  // ── Controlled mode ──
  /** Controlled rows. When provided, component is controlled via value + onChange. */
  value?: RowData[];
  /** Called with new rows array on every change (controlled mode). */
  onChange?: (rows: RowData[]) => void;

  // ── Uncontrolled mode ──
  /**
   * Pipe-delimited, newline-separated initial value string.
   * Each line → one row; pipe-separated segments map to columns by index.
   * Used when `value` is not provided.
   */
  defaultValue?: string;

  // ── Display ──
  /** Label rendered above the table */
  label?: string;
  /** Helper text rendered below the table */
  hint?: string;

  addLabel?: string;
  emptyMessage?: string;
  maxRows?: number;
  sortable?: boolean;
  layout?: 'table' | 'itinerary';
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function emptyRow(columns: ColumnDef[]): RowData {
  const row: RowData = {};
  for (const col of columns) {
    row[col.key] = col.type === 'checkbox' ? false : '';
  }
  return row;
}

/**
 * Parse a pipe-delimited, newline-separated string into RowData[].
 * Each line maps to a row; pipe-separated values map to columns by index.
 * Falls back to parsing as JSON if the string starts with '['.
 */
function parseDefaultValue(raw: string, columns: ColumnDef[]): RowData[] {
  if (!raw.trim()) return [];

  // JSON fallback (from server actions that already serialize as JSON)
  if (raw.trimStart().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as RowData[];
    } catch {
      // fall through to pipe parsing
    }
  }

  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(' | ');
      const row: RowData = {};
      columns.forEach((col, i) => {
        const raw = parts[i]?.trim() ?? '';
        if (col.type === 'number') {
          const n = parseFloat(raw);
          row[col.key] = Number.isNaN(n) ? '' : n;
        } else if (col.type === 'checkbox') {
          row[col.key] = raw === 'true' || raw === '1';
        } else {
          row[col.key] = raw;
        }
      });
      return row;
    });
}

// ── Cell renderer ─────────────────────────────────────────────────────────────

function Cell({
  col,
  value,
  rowIndex,
  baseId,
  onChange,
}: {
  col: ColumnDef;
  value: string | number | boolean;
  rowIndex: number;
  baseId: string;
  onChange: (key: string, val: string | number | boolean) => void;
}) {
  const id = `${baseId}-${rowIndex}-${col.key}`;

  if (col.type === 'checkbox') {
    return (
      <input
        id={id}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(col.key, e.target.checked)}
        className="irt-checkbox"
      />
    );
  }

  if (col.type === 'select') {
    return (
      <select
        id={id}
        value={String(value)}
        onChange={(e) => onChange(col.key, e.target.value)}
        className="irt-select"
      >
        <option value="">—</option>
        {col.options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }

  if (col.type === 'textarea') {
    return (
      <textarea
        id={id}
        value={String(value)}
        onChange={(e) => onChange(col.key, e.target.value)}
        rows={col.rows ?? 2}
        placeholder={col.placeholder}
        className="irt-textarea"
      />
    );
  }

  if (col.type === 'number') {
    return (
      <input
        id={id}
        type="number"
        value={value === '' || value === undefined ? '' : String(value)}
        min={col.min}
        max={col.max}
        step={col.step ?? 'any'}
        onChange={(e) => onChange(col.key, e.target.value)}
        placeholder={col.placeholder}
        className="irt-input"
      />
    );
  }

  // text (default)
  return (
    <input
      id={id}
      type="text"
      value={String(value)}
      onChange={(e) => onChange(col.key, e.target.value)}
      placeholder={col.placeholder}
      className="irt-input"
    />
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function InlineRepeaterTable({
  name,
  value: controlledValue,
  onChange: controlledOnChange,
  defaultValue,
  columns,
  label,
  hint,
  addLabel = 'Add row',
  emptyMessage = 'No entries yet.',
  maxRows,
  sortable = true,
  layout = 'table',
}: InlineRepeaterTableProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;

  // Uncontrolled internal state — only used when `value` prop is absent
  const [internalRows, setInternalRows] = useState<RowData[]>(() => {
    if (controlledValue !== undefined) return [];
    if (defaultValue !== undefined) return parseDefaultValue(defaultValue, columns);
    return [];
  });

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Resolve which rows to display and which setter to use
  const rows = controlledValue !== undefined ? controlledValue : internalRows;

  const dispatchChange = useCallback(
    (next: RowData[]) => {
      if (controlledValue !== undefined) {
        controlledOnChange?.(next);
      } else {
        setInternalRows(next);
        controlledOnChange?.(next);
      }
    },
    [controlledValue, controlledOnChange]
  );

  const updateRow = useCallback(
    (rowIndex: number, key: string, val: string | number | boolean) => {
      dispatchChange(rows.map((row, i) => (i === rowIndex ? { ...row, [key]: val } : row)));
    },
    [rows, dispatchChange]
  );

  const addRow = useCallback(() => {
    dispatchChange([...rows, emptyRow(columns)]);
  }, [rows, columns, dispatchChange]);

  const removeRow = useCallback(
    (index: number) => {
      dispatchChange(rows.filter((_, i) => i !== index));
      setDeleteConfirm(null);
    },
    [rows, dispatchChange]
  );

  const moveRow = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= rows.length) return;
      const next = [...rows];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      dispatchChange(next);
    },
    [rows, dispatchChange]
  );

  const canAdd = maxRows === undefined || rows.length < maxRows;
  const itineraryTitleColumn = columns.find((col) => col.key === 'title');
  const itineraryDescriptionColumn = columns.find((col) => col.key === 'description');
  const itineraryDurationColumn = columns.find((col) => col.key === 'duration');
  const itineraryTypeColumn = columns.find((col) => col.key === 'type');
  const useItineraryLayout = Boolean(
    layout === 'itinerary' &&
    itineraryTitleColumn &&
    itineraryDescriptionColumn &&
    itineraryDurationColumn &&
    itineraryTypeColumn
  );

  function renderColumnLabel(col: ColumnDef) {
    return (
      <>
        {col.label}
        {col.required && (
          <>
            <span className="irt-required" aria-hidden="true">
              {' '}
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </>
    );
  }

  function renderOrderCell(rowIndex: number) {
    if (!sortable) return null;

    return (
      <td className="irt-td irt-td-order">
        <span className="irt-row-label">Row {rowIndex + 1}</span>
        <div className="irt-order-btns">
          <button
            type="button"
            className="irt-order-btn"
            aria-label="Move up"
            disabled={rowIndex === 0}
            onClick={() => moveRow(rowIndex, rowIndex - 1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="irt-order-btn"
            aria-label="Move down"
            disabled={rowIndex === rows.length - 1}
            onClick={() => moveRow(rowIndex, rowIndex + 1)}
          >
            ↓
          </button>
        </div>
      </td>
    );
  }

  function renderActionsCell(rowIndex: number) {
    return (
      <td className="irt-td irt-td-actions">
        <span className="irt-cell-label">Actions</span>
        {deleteConfirm === rowIndex ? (
          <span className="irt-delete-confirm">
            Remove?{' '}
            <button type="button" className="irt-btn-danger" onClick={() => removeRow(rowIndex)}>
              Yes
            </button>{' '}
            <button type="button" className="irt-btn-cancel" onClick={() => setDeleteConfirm(null)}>
              No
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="irt-remove-btn"
            aria-label={`Remove row ${rowIndex + 1}`}
            onClick={() => setDeleteConfirm(rowIndex)}
          >
            ×
          </button>
        )}
      </td>
    );
  }

  return (
    <div
      className="irt-root"
      data-layout={useItineraryLayout ? 'itinerary' : 'table'}
      aria-labelledby={label ? labelId : undefined}
    >
      {label && (
        <span id={labelId} className="irt-label">
          {label}
        </span>
      )}

      {/* Hidden input carrying JSON for the server action */}
      <input type="hidden" name={name} value={JSON.stringify(rows)} />

      {rows.length === 0 ? (
        <p className="irt-empty">{emptyMessage}</p>
      ) : useItineraryLayout ? (
        <div className="irt-table-wrap">
          <table className="irt-table irt-itinerary-table">
            <caption className="sr-only">
              {label ? `${label} rows` : 'Inline repeater rows'}
            </caption>
            <thead>
              <tr>
                {sortable && <th scope="col" className="irt-th irt-th-order" aria-label="Order" />}
                <th scope="col" className="irt-th irt-itinerary-th-title">
                  {renderColumnLabel(itineraryTitleColumn as ColumnDef)}
                </th>
                <th scope="col" className="irt-th irt-itinerary-th-description">
                  {renderColumnLabel(itineraryDescriptionColumn as ColumnDef)}
                </th>
                <th scope="col" className="irt-th irt-th-actions" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="irt-row irt-itinerary-row">
                  {renderOrderCell(rowIndex)}
                  <td className="irt-td irt-td-field irt-itinerary-title-cell">
                    <div className="irt-itinerary-title-stack">
                      <div className="irt-itinerary-title-field">
                        <span className="irt-cell-label">{itineraryTitleColumn?.label}</span>
                        <Cell
                          col={itineraryTitleColumn as ColumnDef}
                          value={row[itineraryTitleColumn?.key ?? 'title'] ?? ''}
                          rowIndex={rowIndex}
                          baseId={baseId}
                          onChange={(key, val) => updateRow(rowIndex, key, val)}
                        />
                      </div>
                      <div
                        className="irt-itinerary-meta"
                        aria-label={`Duration and type for row ${rowIndex + 1}`}
                      >
                        <div className="irt-itinerary-meta-head" aria-hidden="true">
                          <span>{itineraryDurationColumn?.label}</span>
                          <span>{itineraryTypeColumn?.label}</span>
                        </div>
                        <div className="irt-itinerary-meta-fields">
                          <label className="irt-itinerary-meta-field">
                            <span className="sr-only">{itineraryDurationColumn?.label}</span>
                            <Cell
                              col={itineraryDurationColumn as ColumnDef}
                              value={row[itineraryDurationColumn?.key ?? 'duration'] ?? ''}
                              rowIndex={rowIndex}
                              baseId={baseId}
                              onChange={(key, val) => updateRow(rowIndex, key, val)}
                            />
                          </label>
                          <label className="irt-itinerary-meta-field">
                            <span className="sr-only">{itineraryTypeColumn?.label}</span>
                            <Cell
                              col={itineraryTypeColumn as ColumnDef}
                              value={row[itineraryTypeColumn?.key ?? 'type'] ?? ''}
                              rowIndex={rowIndex}
                              baseId={baseId}
                              onChange={(key, val) => updateRow(rowIndex, key, val)}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="irt-td irt-td-field irt-itinerary-description-cell">
                    <span className="irt-cell-label">{itineraryDescriptionColumn?.label}</span>
                    <Cell
                      col={itineraryDescriptionColumn as ColumnDef}
                      value={row[itineraryDescriptionColumn?.key ?? 'description'] ?? ''}
                      rowIndex={rowIndex}
                      baseId={baseId}
                      onChange={(key, val) => updateRow(rowIndex, key, val)}
                    />
                  </td>
                  {renderActionsCell(rowIndex)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="irt-table-wrap">
          <table className="irt-table">
            <caption className="sr-only">
              {label ? `${label} rows` : 'Inline repeater rows'}
            </caption>
            <thead>
              <tr>
                {sortable && <th scope="col" className="irt-th irt-th-order" aria-label="Order" />}
                {columns.map((col) => (
                  <th
                    scope="col"
                    key={col.key}
                    className="irt-th"
                    style={col.width ? { width: col.width } : undefined}
                  >
                    {renderColumnLabel(col)}
                  </th>
                ))}
                <th scope="col" className="irt-th irt-th-actions" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="irt-row">
                  {renderOrderCell(rowIndex)}
                  {columns.map((col) => (
                    <td key={col.key} className="irt-td irt-td-field" data-column-type={col.type}>
                      <span className="irt-cell-label">{col.label}</span>
                      <Cell
                        col={col}
                        value={row[col.key] ?? ''}
                        rowIndex={rowIndex}
                        baseId={baseId}
                        onChange={(key, val) => updateRow(rowIndex, key, val)}
                      />
                    </td>
                  ))}
                  {renderActionsCell(rowIndex)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canAdd && (
        <button type="button" className="irt-add-btn" onClick={addRow}>
          + {addLabel}
        </button>
      )}

      {hint && <p className="irt-hint">{hint}</p>}
    </div>
  );
}
