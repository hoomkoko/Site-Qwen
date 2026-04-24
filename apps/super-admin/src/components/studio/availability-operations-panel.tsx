'use client';

import { useCallback, useMemo, useState } from 'react';
import { isHiddenTourOptionStatus, isSellableTourOptionStatus } from '@sealand/catalog-types';

import { StatusBadge } from '@/components/shell/status-badge';
import { AvailabilityDerivedCalendar } from '@/components/studio/availability-derived-calendar';
import {
  deriveAvailabilityCalendar,
  type DerivedAvailabilityCalendar,
} from '@/lib/availability-rule-engine';
import { ValidationSummaryPanel } from '@/components/ui/control-plane-primitives';
import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { issues } from './studio-data-helpers';

/* ─── Types ──────────────────────────────────────────────────────────────────── */

type HealthTone = 'ready' | 'watch' | 'blocked';
type HorizonDays = 14 | 28 | 42;

interface OptionHealth {
  option: TourStudioOptionCard;
  calendar: DerivedAvailabilityCalendar;
  scheduleTone: HealthTone;
  capacityTone: HealthTone;
  blackoutCount: number;
  sellable: boolean;
}

/* ─── Helpers ────────────────────────────────────────────────────────────────── */

const HORIZON_OPTIONS: { value: HorizonDays; label: string }[] = [
  { value: 14, label: '14 days' },
  { value: 28, label: '28 days' },
  { value: 42, label: '42 days' },
];

function deriveOptionHealth(opt: TourStudioOptionCard, horizonDays: HorizonDays): OptionHealth {
  const calendar = deriveAvailabilityCalendar(opt, { days: horizonDays });
  const isInactive = isHiddenTourOptionStatus(opt.status);
  const needsSchedule = !calendar.summary.hasRuleCoverage;

  const scheduleTone: HealthTone = isInactive ? 'watch' : needsSchedule ? 'blocked' : 'ready';

  const capacityTone: HealthTone = isInactive
    ? 'watch'
    : (opt.capacitySummary ?? '').toLowerCase().includes('needed')
      ? 'watch'
      : 'ready';

  const blackoutCount = calendar.summary.blackoutCount;

  const sellable =
    !isInactive &&
    calendar.summary.hasAvailableDay &&
    !calendar.summary.manualSoldOutOverride &&
    opt.readinessScore >= 60;

  return { option: opt, calendar, scheduleTone, capacityTone, blackoutCount, sellable };
}

/* ─── Filter definitions ─────────────────────────────────────────────────────── */

type StatusFilter = 'all' | 'active' | 'inactive' | 'needs-schedule' | 'sellable';

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All options' },
  { value: 'active', label: 'Active only' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'needs-schedule', label: 'Needs schedule' },
  { value: 'sellable', label: 'Sellable' },
];

/* ─── Sub-components ─────────────────────────────────────────────────────────── */

function HealthIndicator({ tone, label }: { tone: HealthTone; label: string }) {
  const icon = tone === 'ready' ? '●' : tone === 'watch' ? '◐' : '○';
  return (
    <span className="avail-health-indicator" data-tone={tone} title={label}>
      <span aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </span>
  );
}

function OptionScheduleRow({
  health,
  selected,
  onToggle,
  onEdit,
}: {
  health: OptionHealth;
  selected: boolean;
  onToggle: () => void;
  onEdit: (optionId: string) => void;
}) {
  const opt = health.option;
  return (
    <tr
      data-inactive={isHiddenTourOptionStatus(opt.status) ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
    >
      <td>
        <label className="avail-row-checkbox">
          <input type="checkbox" checked={selected} onChange={onToggle} />
        </label>
      </td>
      <td>
        <span className="avail-option-title">
          {opt.title}
          {opt.isDefault && <span className="avail-badge-default">Default</span>}
        </span>
      </td>
      <td>
        <StatusBadge tone={opt.state}>{opt.status}</StatusBadge>
      </td>
      <td>
        <HealthIndicator tone={health.scheduleTone} label={opt.scheduleSummary} />
      </td>
      <td>
        <HealthIndicator tone={health.capacityTone} label={opt.capacitySummary ?? 'Not set'} />
      </td>
      <td>{opt.recurrenceSummary || '—'}</td>
      <td>{health.blackoutCount > 0 ? `${health.blackoutCount} period(s)` : '—'}</td>
      <td>
        {health.sellable ? (
          <span className="avail-sellable-yes">Sellable</span>
        ) : (
          <span className="avail-sellable-no">Not sellable</span>
        )}
      </td>
      <td>
        <button type="button" className="control-secondary-link" onClick={() => onEdit(opt.id)}>
          Edit
        </button>
      </td>
    </tr>
  );
}

/* ─── Bulk actions sub-panel ─────────────────────────────────────────────────── */

function BulkActionsBar({
  selectedCount,
  onBlockDates,
  onUnblockDates,
  onAdjustCapacity,
  onClearSelection,
}: {
  selectedCount: number;
  onBlockDates: () => void;
  onUnblockDates: () => void;
  onAdjustCapacity: () => void;
  onClearSelection: () => void;
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="avail-bulk-bar">
      <span className="avail-bulk-count">
        {selectedCount} option{selectedCount > 1 ? 's' : ''} selected
      </span>
      <div className="avail-bulk-actions">
        <button
          type="button"
          className="control-action-btn control-action-btn--danger"
          onClick={onBlockDates}
        >
          Block dates
        </button>
        <button type="button" className="control-action-btn" onClick={onUnblockDates}>
          Unblock dates
        </button>
        <button type="button" className="control-action-btn" onClick={onAdjustCapacity}>
          Adjust capacity
        </button>
        <button
          type="button"
          className="control-action-btn control-action-btn--ghost"
          onClick={onClearSelection}
        >
          Clear
        </button>
      </div>
    </div>
  );
}

/* ─── Block dates dialog ─────────────────────────────────────────────────────── */

function BlockDatesDialog({
  open,
  onClose,
  onSubmit,
  selectedOptionTitles,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (startDate: string, endDate: string, reason: string) => void;
  selectedOptionTitles: string[];
}) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  if (!open) return null;

  return (
    <div className="avail-dialog-overlay" onClick={onClose}>
      <div className="avail-dialog" onClick={(e) => e.stopPropagation()}>
        <h4>Block dates</h4>
        <p>Add blackout dates for {selectedOptionTitles.length} selected option(s):</p>
        <ul className="avail-dialog-options-list">
          {selectedOptionTitles.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="avail-dialog-fields">
          <label className="field">
            <span>Start date</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>End date</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
          <label className="field field-span-full">
            <span>Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Select reason...</option>
              <option value="Holiday">Holiday</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Weather">Weather</option>
              <option value="Special Event">Special Event</option>
              <option value="Other">Other</option>
            </select>
          </label>
        </div>
        <div className="avail-dialog-actions">
          <button
            type="button"
            className="control-action-btn control-action-btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="control-action-btn control-action-btn--danger"
            disabled={!startDate || !endDate}
            onClick={() => {
              onSubmit(startDate, endDate, reason);
              setStartDate('');
              setEndDate('');
              setReason('');
            }}
          >
            Block dates
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Unblock dates dialog ───────────────────────────────────────────────────── */

function UnblockDatesDialog({
  open,
  onClose,
  onSubmit,
  selectedOptionTitles,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (startDate: string, endDate: string) => void;
  selectedOptionTitles: string[];
}) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  if (!open) return null;

  return (
    <div className="avail-dialog-overlay" onClick={onClose}>
      <div className="avail-dialog" onClick={(e) => e.stopPropagation()}>
        <h4>Unblock dates</h4>
        <p>Remove blackout dates for {selectedOptionTitles.length} selected option(s):</p>
        <ul className="avail-dialog-options-list">
          {selectedOptionTitles.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="avail-dialog-fields">
          <label className="field">
            <span>Start date</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>End date</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
        </div>
        <div className="avail-dialog-actions">
          <button
            type="button"
            className="control-action-btn control-action-btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="control-action-btn"
            disabled={!startDate || !endDate}
            onClick={() => {
              onSubmit(startDate, endDate);
              setStartDate('');
              setEndDate('');
            }}
          >
            Unblock dates
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Capacity adjustment dialog ─────────────────────────────────────────────── */

function AdjustCapacityDialog({
  open,
  onClose,
  onSubmit,
  selectedOptionTitles,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (mode: string, maxGuests: number) => void;
  selectedOptionTitles: string[];
}) {
  const [mode, setMode] = useState('fixed_total');
  const [maxGuests, setMaxGuests] = useState(20);

  if (!open) return null;

  return (
    <div className="avail-dialog-overlay" onClick={onClose}>
      <div className="avail-dialog" onClick={(e) => e.stopPropagation()}>
        <h4>Adjust capacity</h4>
        <p>Update capacity for {selectedOptionTitles.length} selected option(s):</p>
        <ul className="avail-dialog-options-list">
          {selectedOptionTitles.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="avail-dialog-fields">
          <label className="field">
            <span>Capacity mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="fixed_total">Fixed total</option>
              <option value="per_time_slot">Per time slot</option>
            </select>
          </label>
          <label className="field">
            <span>Max guests</span>
            <input
              type="number"
              min={1}
              step={1}
              value={maxGuests}
              onChange={(e) => setMaxGuests(Number(e.target.value))}
            />
          </label>
        </div>
        <div className="avail-dialog-actions">
          <button
            type="button"
            className="control-action-btn control-action-btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="control-action-btn"
            disabled={maxGuests < 1}
            onClick={() => {
              onSubmit(mode, maxGuests);
              setMode('fixed_total');
              setMaxGuests(20);
            }}
          >
            Apply capacity
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Schedule clone dialog ──────────────────────────────────────────────────── */

function ScheduleCloneDialog({
  open,
  onClose,
  onSubmit,
  options,
  sourceOptionIds,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (sourceId: string, targetIds: string[]) => void;
  options: TourStudioOptionCard[];
  sourceOptionIds?: string[];
}) {
  const [sourceId, setSourceId] = useState('');
  const [targetIds, setTargetIds] = useState<string[]>([]);

  const sourceOptions = options.filter((o) => sourceOptionIds?.includes(o.id) ?? true);

  if (!open) return null;

  return (
    <div className="avail-dialog-overlay" onClick={onClose}>
      <div className="avail-dialog" onClick={(e) => e.stopPropagation()}>
        <h4>Clone schedule</h4>
        <p>Copy schedule configuration from one option to others.</p>
        <div className="avail-dialog-fields">
          <label className="field field-span-full">
            <span>Source option (copy from)</span>
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              <option value="">Select source...</option>
              {sourceOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} — {o.scheduleSummary}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="field field-span-full">
            <legend>Target options (copy to)</legend>
            <div className="avail-clone-targets">
              {options
                .filter((o) => o.id !== sourceId)
                .map((o) => (
                  <label key={o.id} className="studio-checkbox">
                    <input
                      type="checkbox"
                      checked={targetIds.includes(o.id)}
                      onChange={(e) =>
                        setTargetIds(
                          e.target.checked
                            ? [...targetIds, o.id]
                            : targetIds.filter((id) => id !== o.id)
                        )
                      }
                    />
                    <span>{o.title}</span>
                  </label>
                ))}
            </div>
          </fieldset>
        </div>
        <div className="avail-dialog-actions">
          <button
            type="button"
            className="control-action-btn control-action-btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="control-action-btn"
            disabled={!sourceId || targetIds.length === 0}
            onClick={() => {
              onSubmit(sourceId, targetIds);
              setSourceId('');
              setTargetIds([]);
            }}
          >
            Clone schedule
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main component ─────────────────────────────────────────────────────────── */

export interface AvailabilityOperationsPanelProps {
  options: TourStudioOptionCard[];
  tourId: string;
  onEditOption?: (optionId: string) => void;
  onBulkBlockDates?: (
    optionIds: string[],
    startDate: string,
    endDate: string,
    reason: string
  ) => void;
  onBulkUnblockDates?: (optionIds: string[], startDate: string, endDate: string) => void;
  onBulkAdjustCapacity?: (optionIds: string[], mode: string, maxGuests: number) => void;
  onCloneSchedule?: (sourceOptionId: string, targetOptionIds: string[]) => void;
}

export function AvailabilityOperationsPanel({
  options,
  tourId,
  onEditOption,
  onBulkBlockDates,
  onBulkUnblockDates,
  onBulkAdjustCapacity,
  onCloneSchedule,
}: AvailabilityOperationsPanelProps) {
  void tourId;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(28);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [showUnblockDialog, setShowUnblockDialog] = useState(false);
  const [showCapacityDialog, setShowCapacityDialog] = useState(false);
  const [showCloneDialog, setShowCloneDialog] = useState(false);

  const healthMap = useMemo(
    () => options.map((option) => deriveOptionHealth(option, horizonDays)),
    [options, horizonDays]
  );

  const filteredHealth = useMemo(() => {
    return healthMap.filter((h) => {
      switch (statusFilter) {
        case 'active':
          return isSellableTourOptionStatus(h.option.status);
        case 'inactive':
          return isHiddenTourOptionStatus(h.option.status);
        case 'needs-schedule':
          return !h.calendar.summary.hasRuleCoverage;
        case 'sellable':
          return h.sellable;
        default:
          return true;
      }
    });
  }, [healthMap, statusFilter]);

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    const allVisible = filteredHealth.map((h) => h.option.id);
    const allSelected = allVisible.every((id) => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allVisible));
    }
  }, [filteredHealth, selectedIds]);

  const selectedOptionTitles = useMemo(
    () => options.filter((o) => selectedIds.has(o.id)).map((o) => o.title),
    [options, selectedIds]
  );

  /* ─── Summary stats ──────────────────────────────────────────────────── */

  const stats = useMemo(() => {
    const active = healthMap.filter((h) => isSellableTourOptionStatus(h.option.status));
    const ruleCovered = active.filter((h) => h.calendar.summary.hasRuleCoverage);
    const bookableToday = active.filter((h) => h.calendar.summary.bookableToday);
    const blockedDays = active.reduce((sum, h) => sum + h.calendar.summary.blockedDays, 0);
    const needsRules = active.filter((h) => !h.calendar.summary.hasRuleCoverage);
    return {
      total: options.length,
      active: active.length,
      ruleCovered: ruleCovered.length,
      bookableToday: bookableToday.length,
      blockedDays,
      needsRules: needsRules.length,
    };
  }, [healthMap, options.length]);

  const selectedArr = Array.from(selectedIds);
  const allVisibleSelected =
    filteredHealth.length > 0 &&
    filteredHealth.every((health) => selectedIds.has(health.option.id));

  if (options.length === 0) {
    return (
      <div className="avail-ops-empty">
        <p>No options configured. Create options first to manage availability.</p>
      </div>
    );
  }

  return (
    <div className="avail-ops-panel">
      {/* ── Health summary ──────────────────────────────────────────── */}
      <div className="avail-summary-row">
        <div className="avail-summary-stat">
          <span className="avail-summary-stat-value">
            {stats.ruleCovered}/{stats.active}
          </span>
          <span className="avail-summary-stat-label">Rule-covered</span>
        </div>
        <div className="avail-summary-stat">
          <span className="avail-summary-stat-value">
            {stats.bookableToday}/{stats.active}
          </span>
          <span className="avail-summary-stat-label">Bookable today</span>
        </div>
        <div className="avail-summary-stat">
          <span className="avail-summary-stat-value">{stats.blockedDays}</span>
          <span className="avail-summary-stat-label">Blocked days</span>
        </div>
        <div className="avail-summary-stat">
          <span className="avail-summary-stat-value">{stats.needsRules}</span>
          <span className="avail-summary-stat-label">Needs rules</span>
        </div>
      </div>

      {/* ── Filter bar ─────────────────────────────────────────────── */}
      <div className="avail-filter-bar">
        <label className="avail-filter">
          <span>Filter</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setSelectedIds(new Set());
            }}
          >
            {STATUS_FILTER_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="avail-filter">
          <span>Window</span>
          <select
            value={horizonDays}
            onChange={(e) => setHorizonDays(Number(e.target.value) as HorizonDays)}
          >
            {HORIZON_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="avail-filter-actions">
          <button
            type="button"
            className="control-action-btn"
            onClick={() => setShowCloneDialog(true)}
          >
            Clone schedule
          </button>
        </div>
      </div>

      {/* ── Bulk actions ───────────────────────────────────────────── */}
      <BulkActionsBar
        selectedCount={selectedIds.size}
        onBlockDates={() => setShowBlockDialog(true)}
        onUnblockDates={() => setShowUnblockDialog(true)}
        onAdjustCapacity={() => setShowCapacityDialog(true)}
        onClearSelection={() => setSelectedIds(new Set())}
      />

      <AvailabilityDerivedCalendar
        rows={filteredHealth.map((health) => ({
          option: health.option,
          calendar: health.calendar,
        }))}
        selectedIds={selectedIds}
        allSelected={allVisibleSelected}
        onToggleAll={toggleAll}
        onToggleOption={toggleSelection}
        onEditOption={onEditOption}
      />

      {/* ── Options table ──────────────────────────────────────────── */}
      <div className="avail-section-heading">
        <h4>Rule inventory</h4>
        <p>
          Use the table when you want to compare summaries across options before editing or cloning.
        </p>
      </div>
      <div className="avail-table-wrap">
        <table className="studio-availability-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} />
              </th>
              <th>Option</th>
              <th>Status</th>
              <th>Schedule</th>
              <th>Capacity</th>
              <th>Recurrence</th>
              <th>Blackouts</th>
              <th>Sellability</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredHealth.map((health) => (
              <OptionScheduleRow
                key={health.option.id}
                health={health}
                selected={selectedIds.has(health.option.id)}
                onToggle={() => toggleSelection(health.option.id)}
                onEdit={(id) => onEditOption?.(id)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Validation summary ────────────────────────────────────── */}
      <ValidationSummaryPanel
        title="Schedule health"
        hideWhenClean
        issues={(() => {
          const active = healthMap.filter((h) => isSellableTourOptionStatus(h.option.status));
          const needsSchedule = active.filter((h) => !h.calendar.summary.hasRuleCoverage);
          const notSellable = active.filter((h) => !h.sellable);
          const msgs: string[] = [];
          if (needsSchedule.length > 0) {
            msgs.push(
              ...needsSchedule.map((h) => `"${h.option.title}" needs a schedule configured.`)
            );
          }
          if (notSellable.length > 0 && needsSchedule.length === 0) {
            msgs.push(`${notSellable.length} active option(s) still need a bookable rule path.`);
          }
          return issues(msgs, 'warning');
        })()}
      />

      {/* ── Dialogs ───────────────────────────────────────────────── */}
      <BlockDatesDialog
        open={showBlockDialog}
        onClose={() => setShowBlockDialog(false)}
        selectedOptionTitles={selectedOptionTitles}
        onSubmit={(startDate, endDate, reason) => {
          onBulkBlockDates?.(selectedArr, startDate, endDate, reason);
          setShowBlockDialog(false);
          setSelectedIds(new Set());
        }}
      />
      <UnblockDatesDialog
        open={showUnblockDialog}
        onClose={() => setShowUnblockDialog(false)}
        selectedOptionTitles={selectedOptionTitles}
        onSubmit={(startDate, endDate) => {
          onBulkUnblockDates?.(selectedArr, startDate, endDate);
          setShowUnblockDialog(false);
          setSelectedIds(new Set());
        }}
      />
      <AdjustCapacityDialog
        open={showCapacityDialog}
        onClose={() => setShowCapacityDialog(false)}
        selectedOptionTitles={selectedOptionTitles}
        onSubmit={(mode, maxGuests) => {
          onBulkAdjustCapacity?.(selectedArr, mode, maxGuests);
          setShowCapacityDialog(false);
          setSelectedIds(new Set());
        }}
      />
      <ScheduleCloneDialog
        open={showCloneDialog}
        onClose={() => setShowCloneDialog(false)}
        options={options}
        sourceOptionIds={healthMap
          .filter((health) => health.calendar.summary.hasRuleCoverage)
          .map((health) => health.option.id)}
        onSubmit={(sourceId, targetIds) => {
          onCloneSchedule?.(sourceId, targetIds);
          setShowCloneDialog(false);
        }}
      />
    </div>
  );
}
