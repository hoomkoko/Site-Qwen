'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';

import {
  archiveOptionAction,
  duplicateOptionAction,
  setOptionDefaultAction,
} from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { SeverityBadge } from '@/components/ui/control-plane-primitives';
import {
  createEmptyOptionCard,
  type SuperAdminTourStudio,
  type TourStudioOptionCard,
} from '@/lib/super-admin-studio-data';
import { deriveOptionDrawerWarnings } from '@/lib/option-consistency-checks';

import { OptionStudioEditorForm } from './option-studio-editor-form';

// ─── Option warnings helper ───────────────────────────────────────────────────

export function deriveOptionWarnings(
  option: TourStudioOptionCard,
  allOptions: TourStudioOptionCard[]
): { text: string; severity: 'blocked' | 'warning' }[] {
  return deriveOptionDrawerWarnings(option, allOptions).map((warning) => ({
    text: warning.text,
    severity: warning.severity,
  }));
}

function getSeverityBadgeTone(severity: 'blocked' | 'warning'): 'blocker' | 'warning' {
  return severity === 'blocked' ? 'blocker' : 'warning';
}

// ─── Option preview hint ──────────────────────────────────────────────────────

export function OptionPreviewHint({ option }: { option: TourStudioOptionCard }) {
  return (
    <div className="ts-option-preview-hint">
      <div className="ts-option-preview-hint-head">
        <span className="ts-rail-label">Storefront appearance</span>
        <div className="ts-option-preview-hint-badges">
          <span className="ts-option-badge">{option.status}</span>
          {option.isDefault && (
            <span className="ts-option-badge ts-option-badge-default">Default</span>
          )}
          {option.isPopular && (
            <span className="ts-option-badge ts-option-badge-popular">Popular</span>
          )}
          {option.reserveNowPay && (
            <span className="ts-option-badge ts-option-badge-rnpl">Reserve now</span>
          )}
        </div>
      </div>
    </div>
  );
}

function OptionComparePanel({
  options,
  leftId,
  rightId,
  onChangeLeft,
  onChangeRight,
  onEdit,
}: {
  options: TourStudioOptionCard[];
  leftId: string | null;
  rightId: string | null;
  onChangeLeft: (id: string) => void;
  onChangeRight: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const left = options.find((option) => option.id === leftId) ?? null;
  const right = options.find((option) => option.id === rightId) ?? null;
  const rows = [
    {
      label: 'Title',
      left: left?.title ?? '—',
      right: right?.title ?? '—',
    },
    {
      label: 'Price',
      left: left?.priceLabel ?? '—',
      right: right?.priceLabel ?? '—',
    },
    {
      label: 'Pricing type',
      left: left?.pricingType ?? '—',
      right: right?.pricingType ?? '—',
    },
    {
      label: 'Schedule',
      left: left?.scheduleSummary ?? '—',
      right: right?.scheduleSummary ?? '—',
    },
    {
      label: 'Capacity',
      left: left?.capacitySummary ?? '—',
      right: right?.capacitySummary ?? '—',
    },
    {
      label: 'Languages',
      left: left?.languageSummary ?? '—',
      right: right?.languageSummary ?? '—',
    },
    {
      label: 'Cancellation',
      left: left?.cancellationSummary ?? '—',
      right: right?.cancellationSummary ?? '—',
    },
    {
      label: 'Meeting',
      left: left?.meetingSummary ?? '—',
      right: right?.meetingSummary ?? '—',
    },
    {
      label: 'Summary bullets',
      left: left?.summaryBullets.join(' • ') || '—',
      right: right?.summaryBullets.join(' • ') || '—',
    },
  ];

  return (
    <section className="ts-option-compare-panel" aria-label="Compare options">
      <div className="ts-option-compare-controls">
        <label className="field">
          <span>Option A</span>
          <select value={leftId ?? ''} onChange={(event) => onChangeLeft(event.target.value)}>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Option B</span>
          <select value={rightId ?? ''} onChange={(event) => onChangeRight(event.target.value)}>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="ts-option-compare-grid">
        <div className="ts-option-compare-head">Metric</div>
        <div className="ts-option-compare-head">{left?.title ?? 'Option A'}</div>
        <div className="ts-option-compare-head">{right?.title ?? 'Option B'}</div>
        {rows.map((row) => {
          const same = row.left === row.right;
          return (
            <div
              key={row.label}
              className={`ts-option-compare-row ${same ? 'ts-option-compare-row-same' : ''}`}
            >
              <div className="ts-option-compare-label">{row.label}</div>
              <div className="ts-option-compare-value">{row.left}</div>
              <div className="ts-option-compare-value">{row.right}</div>
            </div>
          );
        })}
      </div>

      <div className="ts-option-compare-actions">
        {left ? (
          <button type="button" className="control-secondary-link" onClick={() => onEdit(left.id)}>
            Edit {left.title}
          </button>
        ) : null}
        {right ? (
          <button type="button" className="control-secondary-link" onClick={() => onEdit(right.id)}>
            Edit {right.title}
          </button>
        ) : null}
      </div>
    </section>
  );
}

// ─── Option drawer row ────────────────────────────────────────────────────────

export function OptionDrawerRow({
  option,
  allOptions,
  confirmArchiveId,
  actionPending,
  onEdit,
  onCompare,
  onDuplicate,
  onSetDefault,
  onArchive,
  onCancelArchive,
  onArchiveConfirm,
}: {
  option: TourStudioOptionCard;
  allOptions: TourStudioOptionCard[];
  confirmArchiveId: string | null;
  actionPending: boolean;
  onEdit: () => void;
  onCompare: () => void;
  onDuplicate: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onCancelArchive: () => void;
  onArchiveConfirm: () => void;
}) {
  const isConfirming = confirmArchiveId === option.id;
  const rowWarnings = deriveOptionWarnings(option, allOptions);
  const criticalWarnings = rowWarnings.filter((w) => w.severity === 'blocked');

  return (
    <article className="ts-option-row" data-state={option.state}>
      {/* Title row */}
      <div className="ts-option-row-head">
        <div className="ts-option-row-identity">
          <strong className="ts-option-row-title">{option.title}</strong>
          {option.variantLabel ? (
            <span className="ts-option-row-price">Variant: {option.variantLabel}</span>
          ) : null}
          <span className="ts-option-row-price">{option.priceLabel}</span>
        </div>
        <div className="ts-option-row-badges">
          <span className="ts-option-badge">{option.status}</span>
          {option.isDefault && (
            <span className="ts-option-badge ts-option-badge-default">Default</span>
          )}
          {option.isPopular && (
            <span className="ts-option-badge ts-option-badge-popular">Popular</span>
          )}
          <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
        </div>
      </div>

      {/* Summary facts */}
      <div className="ts-option-row-facts">
        {option.optionType ? <span>Category: {option.optionType}</span> : null}
        {option.sortOrder !== null ? <span>Sort: {option.sortOrder}</span> : null}
        <span>{option.scheduleSummary}</span>
        <span>{option.languageSummary}</span>
        {option.meetingSummary !== 'Meeting setup needed' && <span>{option.meetingSummary}</span>}
      </div>

      {/* Critical warnings inline */}
      {criticalWarnings.length > 0 && (
        <ul className="ts-option-row-warnings">
          {criticalWarnings.slice(0, 2).map((w, i) => (
            <li key={i} data-severity={w.severity}>
              <SeverityBadge severity={getSeverityBadgeTone(w.severity)}>!</SeverityBadge>
              <span>{w.text}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Row actions */}
      {isConfirming ? (
        <div className="ts-option-row-confirm">
          <span>
            Archive <strong>{option.title}</strong>?
          </span>
          <button type="button" className="control-secondary-link" onClick={onCancelArchive}>
            Cancel
          </button>
          <button
            type="button"
            className="ts-drawer-confirm-danger-btn"
            onClick={onArchiveConfirm}
            disabled={actionPending}
          >
            Confirm archive
          </button>
        </div>
      ) : (
        <div className="ts-option-row-actions">
          <button type="button" className="ts-section-edit-btn ts-option-edit-btn" onClick={onEdit}>
            Edit
          </button>
          <button
            type="button"
            className="ts-option-row-action-btn"
            onClick={onCompare}
            disabled={actionPending || allOptions.length < 2}
            title="Compare this option"
          >
            Compare
          </button>
          {!option.isDefault && (
            <button
              type="button"
              className="ts-option-row-action-btn"
              onClick={onSetDefault}
              disabled={actionPending}
              title="Make this the default option"
            >
              Set default
            </button>
          )}
          <button
            type="button"
            className="ts-option-row-action-btn"
            onClick={onDuplicate}
            disabled={actionPending}
            title="Duplicate this option"
          >
            Duplicate
          </button>
          <button
            type="button"
            className="ts-option-row-action-btn ts-option-row-action-danger"
            onClick={onArchive}
            disabled={actionPending}
            title="Archive this option"
          >
            Archive
          </button>
        </div>
      )}
    </article>
  );
}

// ─── Option Studio drawer ─────────────────────────────────────────────────────

type DrawerView = 'list' | 'edit' | 'create' | 'compare';
const NEW_OPTION_DRAFT_ID = '__new_option__';

export function OptionStudioDrawer({
  studio,
  initialOptionId,
  onClose,
  onAfterSave,
}: {
  studio: SuperAdminTourStudio;
  initialOptionId: string | null;
  onClose: () => void;
  onAfterSave: (result?: { entityId?: string }) => void;
}) {
  const requiresFirstOption = studio.options.length === 0;
  const [view, setView] = useState<DrawerView>(
    initialOptionId ? 'edit' : requiresFirstOption ? 'create' : 'list'
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialOptionId);
  const [compareLeftId, setCompareLeftId] = useState<string | null>(null);
  const [compareRightId, setCompareRightId] = useState<string | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [actionPending, startActionTransition] = useTransition();
  const [actionFeedback, setActionFeedback] = useState<{ message: string; ok: boolean } | null>(
    null
  );
  const drawerRef = useRef<HTMLDivElement>(null);

  // Keyboard close
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if ((view === 'edit' || view === 'create') && editorDirty) {
          if (!window.confirm('You have unsaved changes. Close without saving?')) return;
        }
        if (requiresFirstOption) {
          setActionFeedback({
            message: 'Create the first option before leaving the drawer.',
            ok: false,
          });
          setView('create');
          setSelectedId(NEW_OPTION_DRAFT_ID);
          return;
        }
        if (view === 'edit' || view === 'create' || view === 'compare') {
          setView('list');
          setSelectedId(null);
        } else onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editorDirty, onClose, requiresFirstOption, view]);

  // Focus first element when view changes
  useEffect(() => {
    const first = drawerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    first?.focus();
  }, [view, selectedId]);

  // Clear feedback after 4s
  useEffect(() => {
    if (!actionFeedback) return;
    const t = setTimeout(() => setActionFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [actionFeedback]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const selectedOption = useMemo(() => {
    if (view === 'create') {
      return createEmptyOptionCard({
        isDefault: studio.options.length === 0,
        price: 0,
      });
    }

    return studio.options.find((o) => o.id === selectedId) ?? null;
  }, [selectedId, studio.options, view]);

  function handleCloseDrawer() {
    if ((view === 'edit' || view === 'create') && editorDirty) {
      if (!window.confirm('You have unsaved changes. Close without saving?')) return;
    }
    if (requiresFirstOption) {
      setActionFeedback({ message: 'Create the first option before closing.', ok: false });
      setView('create');
      setSelectedId(NEW_OPTION_DRAFT_ID);
      return;
    }
    onClose();
  }

  function handleBackToList() {
    if (editorDirty) {
      if (!window.confirm('You have unsaved changes. Go back without saving?')) return;
    }
    if (requiresFirstOption) {
      setActionFeedback({
        message: 'The first option is required for this product shell.',
        ok: false,
      });
      return;
    }
    setEditorDirty(false);
    setView('list');
    setSelectedId(null);
  }

  function handleEditOption(optionId: string) {
    setSelectedId(optionId);
    setEditorDirty(false);
    setView('edit');
  }

  function handleCreateOption() {
    setConfirmArchiveId(null);
    setSelectedId(NEW_OPTION_DRAFT_ID);
    setEditorDirty(false);
    setView('create');
  }

  function handleOpenCompare(optionId?: string) {
    const [first, second] = studio.options;
    const fallbackLeft = optionId ?? first?.id ?? null;
    const fallbackRight =
      studio.options.find((option) => option.id !== fallbackLeft)?.id ?? second?.id ?? null;
    setCompareLeftId(fallbackLeft);
    setCompareRightId(fallbackRight);
    setView('compare');
  }

  function handleSaveSuccess(result?: { entityId?: string; message: string }) {
    setEditorDirty(false);
    onAfterSave(result);
    if (result?.entityId) {
      setSelectedId(result.entityId);
      setView('edit');
    }
    setActionFeedback({ message: result?.message ?? 'Option saved.', ok: true });
  }

  function handleDuplicate(optionId: string) {
    startActionTransition(async () => {
      const result = await duplicateOptionAction(studio.tour.id, optionId);
      if (result.success && result.newOptionId) {
        onAfterSave({ entityId: result.newOptionId });
        setSelectedId(result.newOptionId);
        setView('edit');
        setEditorDirty(false);
        setActionFeedback({ message: result.message, ok: true });
      } else {
        setActionFeedback({ message: result.message, ok: false });
      }
    });
  }

  function handleSetDefault(optionId: string) {
    startActionTransition(async () => {
      const result = await setOptionDefaultAction(studio.tour.id, optionId);
      setActionFeedback({ message: result.message, ok: result.success });
      if (result.success) onAfterSave();
    });
  }

  function handleArchiveConfirm(optionId: string) {
    startActionTransition(async () => {
      const result = await archiveOptionAction(studio.tour.id, optionId);
      setConfirmArchiveId(null);
      setActionFeedback({ message: result.message, ok: result.success });
      if (result.success) {
        onAfterSave();
        if (view === 'edit' && selectedId === optionId) {
          setView('list');
          setSelectedId(null);
        }
      }
    });
  }

  const optionWarnings = selectedOption ? deriveOptionWarnings(selectedOption, studio.options) : [];
  const warningPanelSeverity = optionWarnings.some((warning) => warning.severity === 'blocked')
    ? 'blocked'
    : 'warning';

  return (
    <>
      {/* Backdrop */}
      <div className="ts-drawer-backdrop" aria-hidden onClick={handleCloseDrawer} />

      {/* Drawer panel */}
      <aside
        ref={drawerRef}
        className="ts-option-drawer"
        data-view={view}
        role="dialog"
        aria-modal="true"
        aria-label={
          view === 'list'
            ? 'Options'
            : view === 'compare'
              ? 'Compare options'
              : view === 'create'
                ? 'Create option'
                : selectedOption
                  ? `Edit option: ${selectedOption.title}`
                  : 'Create option'
        }
        tabIndex={-1}
      >
        {/* ── Drawer header ── */}
        <div className="ts-drawer-header">
          <div className="ts-drawer-header-left">
            {view !== 'list' && view !== 'compare' && selectedOption ? (
              <div className="ts-drawer-edit-header-content">
                <button type="button" className="ts-drawer-back-btn" onClick={handleBackToList}>
                  {'\u2190 Options'}
                </button>
                <div className="ts-drawer-edit-identity">
                  <div className="ts-drawer-edit-title-row">
                    <h2 className="ts-dialog-title ts-drawer-option-title">
                      {view === 'create' ? 'New option' : selectedOption.title || 'Untitled option'}
                    </h2>
                    <StatusBadge tone={selectedOption.state}>
                      {selectedOption.readinessScore}%
                    </StatusBadge>
                    {view === 'edit' && selectedOption.isDefault && (
                      <span className="ts-option-badge ts-option-badge-default">Default</span>
                    )}
                  </div>
                  <span className="ts-drawer-option-price">{selectedOption.priceLabel}</span>
                  {selectedOption.variantLabel ? (
                    <span className="ts-drawer-option-price">
                      Variant: {selectedOption.variantLabel}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : view === 'compare' ? (
              <div className="ts-drawer-edit-header-content">
                <button type="button" className="ts-drawer-back-btn" onClick={handleBackToList}>
                  {'\u2190 Options'}
                </button>
                <div className="ts-drawer-edit-identity">
                  <div className="ts-drawer-edit-title-row">
                    <h2 className="ts-dialog-title ts-drawer-option-title">Compare options</h2>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <span className="ts-dialog-kicker">Tour Studio</span>
                <h2 className="ts-dialog-title">
                  Options <span className="ts-drawer-count">({studio.options.length})</span>
                </h2>
              </div>
            )}
          </div>

          <div className="ts-drawer-header-right">
            {view === 'edit' && selectedOption && selectedOption.id && (
              <div className="ts-drawer-edit-actions">
                <button
                  type="button"
                  className="control-secondary-link ts-header-btn"
                  onClick={() => handleOpenCompare(selectedOption.id)}
                  disabled={actionPending || studio.options.length < 2}
                  title="Compare this option"
                >
                  Compare
                </button>
                <button
                  type="button"
                  className="control-secondary-link ts-header-btn"
                  onClick={() => handleDuplicate(selectedOption.id)}
                  disabled={actionPending}
                  title="Duplicate this option"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  className="ts-drawer-archive-btn"
                  onClick={() => setConfirmArchiveId(selectedOption.id)}
                  disabled={actionPending}
                  title="Archive this option"
                >
                  Archive
                </button>
              </div>
            )}
            <button
              type="button"
              className="ts-dialog-close"
              onClick={handleCloseDrawer}
              aria-label="Close options"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Action feedback banner ── */}
        {actionFeedback && (
          <div
            className={`ts-drawer-feedback ${actionFeedback.ok ? 'ts-drawer-feedback-ok' : 'ts-drawer-feedback-err'}`}
          >
            {actionFeedback.message}
          </div>
        )}

        {/* ── Archive confirmation inline ── */}
        {confirmArchiveId &&
          (() => {
            const opt = studio.options.find((o) => o.id === confirmArchiveId);
            return (
              <div className="ts-drawer-confirm-bar">
                <p>
                  Archive <strong>{opt?.title ?? 'this option'}</strong>? It will be hidden from
                  storefront.
                </p>
                <div className="ts-drawer-confirm-actions">
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() => setConfirmArchiveId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ts-drawer-confirm-danger-btn"
                    onClick={() => handleArchiveConfirm(confirmArchiveId)}
                    disabled={actionPending}
                  >
                    Archive
                  </button>
                </div>
              </div>
            );
          })()}

        {/* ── Warning compact panel (edit view) ── */}
        {(view === 'edit' || view === 'create') && optionWarnings.length > 0 && (
          <div className="ts-drawer-warning-panel" data-severity={warningPanelSeverity}>
            {optionWarnings.map((w, i) => (
              <div key={i} className="ts-drawer-warning-row" data-severity={w.severity}>
                <span className="ts-drawer-warning-dot" aria-hidden />
                {w.text}
              </div>
            ))}
          </div>
        )}

        {/* ── Drawer body ── */}
        <div className="ts-drawer-body">
          {view === 'compare' ? (
            <OptionComparePanel
              options={studio.options}
              leftId={compareLeftId}
              rightId={compareRightId}
              onChangeLeft={setCompareLeftId}
              onChangeRight={setCompareRightId}
              onEdit={handleEditOption}
            />
          ) : view !== 'list' && selectedOption ? (
            <>
              {/* Option preview hint */}
              <OptionPreviewHint option={selectedOption} />

              {/* Editor form */}
              <OptionStudioEditorForm
                key={selectedOption.id || 'new-option'}
                tourId={studio.tour.id}
                option={selectedOption}
                optionCount={studio.options.length}
                pickupZones={studio.pickupZones}
                datePlans={studio.datePlans}
                ageRanges={studio.ageRanges}
                seasonPresets={studio.seasonPresets}
                drawerMode
                onSaveSuccess={handleSaveSuccess}
                onDirtyChange={setEditorDirty}
              />
            </>
          ) : (
            /* Option list view */
            <div className="ts-drawer-option-list">
              {/* List header actions */}
              <div className="ts-drawer-list-header">
                {studio.options.length >= 2 && (
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() => handleOpenCompare()}
                  >
                    Compare options
                  </button>
                )}
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={handleCreateOption}
                >
                  + New option
                </button>
              </div>

              {studio.options.length === 0 ? (
                <div className="ts-drawer-empty">
                  <strong>No options yet</strong>
                  <p>Create the first sellable option so this tour can be booked.</p>
                  <button
                    type="button"
                    className="control-primary-link"
                    onClick={handleCreateOption}
                  >
                    Create first option
                  </button>
                </div>
              ) : (
                studio.options.map((option) => (
                  <OptionDrawerRow
                    key={option.id}
                    option={option}
                    allOptions={studio.options}
                    confirmArchiveId={confirmArchiveId}
                    actionPending={actionPending}
                    onEdit={() => handleEditOption(option.id)}
                    onCompare={() => handleOpenCompare(option.id)}
                    onDuplicate={() => handleDuplicate(option.id)}
                    onSetDefault={() => handleSetDefault(option.id)}
                    onArchive={() => setConfirmArchiveId(option.id)}
                    onCancelArchive={() => setConfirmArchiveId(null)}
                    onArchiveConfirm={() => handleArchiveConfirm(option.id)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
