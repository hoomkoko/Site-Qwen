'use client';

import { useEffect, useRef, useState, useTransition } from 'react';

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
import {
  NEW_OPTION_DRAFT_ID,
  resolveOptionStudioDrawerState,
} from '@/lib/option-studio-drawer-state';

import { OptionStudioEditorForm, type OptionStudioSubmitIntent } from './option-studio-editor-form';
import type { OptionEditorSectionId } from '@/lib/option-editor-sections';

// ─── Warnings helper ──────────────────────────────────────────────────────────

export function deriveOptionWarnings(
  option: TourStudioOptionCard,
  allOptions: TourStudioOptionCard[]
): { text: string; severity: 'blocked' | 'warning' }[] {
  return deriveOptionDrawerWarnings(option, allOptions).map((w) => ({
    text: w.text,
    severity: w.severity,
  }));
}

function getSeverityBadgeTone(severity: 'blocked' | 'warning'): 'blocker' | 'warning' {
  return severity === 'blocked' ? 'blocker' : 'warning';
}

function formatPricingBasisLabel(value: string | null | undefined) {
  const normalized = (value ?? '').trim();
  if (!normalized) return 'Pricing basis pending';
  return normalized
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// ─── Preview hint (kept for editor pane) ─────────────────────────────────────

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

// ─── Compare panel ────────────────────────────────────────────────────────────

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
  const left = options.find((o) => o.id === leftId) ?? null;
  const right = options.find((o) => o.id === rightId) ?? null;
  const rows = [
    { label: 'Title', left: left?.title ?? '—', right: right?.title ?? '—' },
    { label: 'Price', left: left?.priceLabel ?? '—', right: right?.priceLabel ?? '—' },
    { label: 'Pricing type', left: left?.pricingType ?? '—', right: right?.pricingType ?? '—' },
    { label: 'Schedule', left: left?.scheduleSummary ?? '—', right: right?.scheduleSummary ?? '—' },
    { label: 'Capacity', left: left?.capacitySummary ?? '—', right: right?.capacitySummary ?? '—' },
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
    { label: 'Meeting', left: left?.meetingSummary ?? '—', right: right?.meetingSummary ?? '—' },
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
          <select value={leftId ?? ''} onChange={(e) => onChangeLeft(e.target.value)}>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Option B</span>
          <select value={rightId ?? ''} onChange={(e) => onChangeRight(e.target.value)}>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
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
              className={`ts-option-compare-row${same ? 'ts-option-compare-row-same' : ''}`}
            >
              <div className="ts-option-compare-label">{row.label}</div>
              <div className="ts-option-compare-value">{row.left}</div>
              <div className="ts-option-compare-value">{row.right}</div>
            </div>
          );
        })}
      </div>
      <div className="ts-option-compare-actions">
        {left && (
          <button type="button" className="control-secondary-link" onClick={() => onEdit(left.id)}>
            Edit {left.title}
          </button>
        )}
        {right && (
          <button type="button" className="control-secondary-link" onClick={() => onEdit(right.id)}>
            Edit {right.title}
          </button>
        )}
      </div>
    </section>
  );
}

// ─── Sidebar option row ───────────────────────────────────────────────────────

function SidebarOptionRow({
  option,
  allOptions,
  isSelected,
  isMenuOpen,
  confirmArchiveId,
  actionPending,
  onSelect,
  onOpenMenu,
  onCloseMenu,
  onDuplicate,
  onSetDefault,
  onArchive,
  onArchiveConfirm,
  onCancelArchive,
}: {
  option: TourStudioOptionCard;
  allOptions: TourStudioOptionCard[];
  isSelected: boolean;
  isMenuOpen: boolean;
  confirmArchiveId: string | null;
  actionPending: boolean;
  onSelect: () => void;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onDuplicate: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onArchiveConfirm: () => void;
  onCancelArchive: () => void;
}) {
  const isConfirming = confirmArchiveId === option.id;
  const warnings = deriveOptionWarnings(option, allOptions);
  const hasCritical = warnings.some((w) => w.severity === 'blocked');
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close menu on outside click
  useEffect(() => {
    if (!isMenuOpen) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node | null;
      if (!t) return;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      onCloseMenu();
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isMenuOpen, onCloseMenu]);

  return (
    <div
      className="ts-sidebar-option-row"
      data-selected={isSelected ? 'true' : 'false'}
      data-state={option.state}
    >
      {/* Main clickable area */}
      <button
        type="button"
        className="ts-sidebar-option-btn"
        onClick={onSelect}
        aria-current={isSelected ? 'true' : undefined}
      >
        <div className="ts-sidebar-option-top">
          <span className="ts-sidebar-option-title">{option.title || 'Untitled option'}</span>
          <div className="ts-sidebar-option-badges">
            <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
            {option.isDefault && (
              <span className="ts-option-badge ts-option-badge-default">Default</span>
            )}
          </div>
        </div>
        <div className="ts-sidebar-option-meta">
          <span>{option.priceLabel}</span>
          {option.scheduleSummary && <span>{option.scheduleSummary}</span>}
        </div>
        {hasCritical && (
          <div className="ts-sidebar-option-warning">
            <SeverityBadge severity="blocker">!</SeverityBadge>
            <span>{warnings.find((w) => w.severity === 'blocked')?.text}</span>
          </div>
        )}
      </button>

      {/* ⋮ overflow menu */}
      <div className="ts-sidebar-option-menu-wrap">
        <button
          ref={triggerRef}
          type="button"
          className="ts-sidebar-option-menu-trigger"
          aria-label={`Actions for ${option.title}`}
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu();
          }}
        >
          •••
        </button>

        {isMenuOpen && (
          <div ref={menuRef} className="ts-sidebar-option-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              className="ts-sidebar-menu-item"
              onClick={() => {
                onSelect();
                onCloseMenu();
              }}
            >
              Edit
            </button>
            <button
              type="button"
              role="menuitem"
              className="ts-sidebar-menu-item"
              onClick={() => {
                onDuplicate();
                onCloseMenu();
              }}
              disabled={actionPending}
            >
              Duplicate
            </button>
            {!option.isDefault && (
              <button
                type="button"
                role="menuitem"
                className="ts-sidebar-menu-item"
                onClick={() => {
                  onSetDefault();
                  onCloseMenu();
                }}
                disabled={actionPending}
              >
                Set as default
              </button>
            )}
            <div className="ts-sidebar-menu-sep" />
            <button
              type="button"
              role="menuitem"
              className="ts-sidebar-menu-item ts-sidebar-menu-danger"
              onClick={() => {
                onArchive();
                onCloseMenu();
              }}
              disabled={actionPending}
            >
              Archive
            </button>
          </div>
        )}
      </div>

      {/* Inline archive confirm */}
      {isConfirming && (
        <div className="ts-sidebar-confirm">
          <span>
            Archive <strong>{option.title}</strong>?
          </span>
          <div className="ts-sidebar-confirm-actions">
            <button type="button" className="ts-sidebar-confirm-cancel" onClick={onCancelArchive}>
              Cancel
            </button>
            <button
              type="button"
              className="ts-sidebar-confirm-danger"
              onClick={onArchiveConfirm}
              disabled={actionPending}
            >
              Archive
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Unsaved changes guard ────────────────────────────────────────────────────

type PendingNav =
  | { type: 'close' }
  | { type: 'option'; targetId: string }
  | { type: 'compare'; targetId?: string };

// ─── Main modal ───────────────────────────────────────────────────────────────

type ModalView = 'idle' | 'edit' | 'create' | 'compare';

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
  const optionIds = studio.options.map((option) => option.id);
  const initialDrawerState = resolveOptionStudioDrawerState({
    optionIds,
    preferredOptionId: initialOptionId,
    allowCreateDraft: true,
  });

  const [view, setView] = useState<ModalView>(initialDrawerState.view);
  const [selectedId, setSelectedId] = useState<string | null>(initialDrawerState.selectedId);
  const [compareLeftId, setCompareLeftId] = useState<string | null>(null);
  const [compareRightId, setCompareRightId] = useState<string | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingNav, setPendingNav] = useState<PendingNav | null>(null);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [actionPending, startActionTransition] = useTransition();
  const [initialEditorSection, setInitialEditorSection] = useState<OptionEditorSectionId>();
  const [actionFeedback, setActionFeedback] = useState<{ message: string; ok: boolean } | null>(
    null
  );

  const modalRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Auto-clear feedback
  useEffect(() => {
    if (!actionFeedback) return;
    const t = setTimeout(() => setActionFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [actionFeedback]);

  // Escape key
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      if (openMenuId) {
        setOpenMenuId(null);
        return;
      }
      requestNav({ type: 'close' });
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openMenuId, editorDirty, view]);

  // ── Navigation guard ────────────────────────────────────────────────────────

  function requestNav(nav: PendingNav) {
    if ((view === 'edit' || view === 'create') && editorDirty) {
      setPendingNav(nav);
      return;
    }
    executeNav(nav);
  }

  function executeNav(nav: PendingNav) {
    setPendingNav(null);
    setEditorDirty(false);
    setConfirmArchiveId(null);
    setInitialEditorSection(undefined);

    if (nav.type === 'close') {
      onClose();
      return;
    }

    if (nav.type === 'compare') {
      const [first, second] = studio.options;
      const left = nav.targetId ?? first?.id ?? null;
      const right = studio.options.find((o) => o.id !== left)?.id ?? second?.id ?? null;
      setCompareLeftId(left);
      setCompareRightId(right);
      setView('compare');
      return;
    }

    if (nav.type === 'option') {
      if (nav.targetId === NEW_OPTION_DRAFT_ID) {
        setSelectedId(NEW_OPTION_DRAFT_ID);
        setView('create');
      } else {
        const nextState = resolveOptionStudioDrawerState({
          optionIds,
          preferredOptionId: nav.targetId,
        });
        setSelectedId(nextState.selectedId);
        setView(nextState.view);
      }
    }
  }

  // ── Option actions ──────────────────────────────────────────────────────────

  function handleSaveSuccess(
    result: { entityId?: string; message: string },
    submitIntent: OptionStudioSubmitIntent
  ) {
    setEditorDirty(false);
    if (submitIntent.type === 'continue') {
      setInitialEditorSection(submitIntent.nextSection);
    } else {
      setInitialEditorSection(undefined);
    }
    onAfterSave(result);
    if (result?.entityId) {
      setSelectedId(result.entityId);
      setView('edit');
    }

    if (submitIntent.type === 'exit') {
      onClose();
      return;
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
        if ((view === 'edit' || view === 'create') && selectedId === optionId) {
          const nextState = resolveOptionStudioDrawerState({
            optionIds: optionIds.filter((existingOptionId) => existingOptionId !== optionId),
          });
          setSelectedId(nextState.selectedId);
          setView(nextState.view);
        }
      }
    });
  }

  // ── Derived state ───────────────────────────────────────────────────────────

  const selectedOption =
    view === 'create'
      ? createEmptyOptionCard({ isDefault: studio.options.length === 0, price: 0 })
      : (studio.options.find((o) => o.id === selectedId) ?? null);

  const optionWarnings = selectedOption ? deriveOptionWarnings(selectedOption, studio.options) : [];
  const warningPanelSeverity = optionWarnings.some((w) => w.severity === 'blocked')
    ? 'blocked'
    : 'warning';

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <div
        className="ts-option-modal-backdrop"
        aria-hidden
        onClick={() => requestNav({ type: 'close' })}
      />

      {/* Modal */}
      <div
        ref={modalRef}
        className="ts-option-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Options"
        tabIndex={-1}
      >
        {/* ── Modal header ── */}
        <div className="ts-option-modal-header">
          <div className="ts-option-modal-header-left">
            <span className="ts-dialog-kicker">Tour Studio</span>
            <h2 className="ts-option-modal-title">
              {studio.tour.title}
              <span className="ts-drawer-count"> — Options ({studio.options.length})</span>
            </h2>
          </div>
          <button
            type="button"
            className="ts-dialog-close"
            onClick={() => requestNav({ type: 'close' })}
            aria-label="Close options"
          >
            ✕
          </button>
        </div>

        {/* ── Body: sidebar + main ── */}
        <div className="ts-option-modal-body">
          {/* Sidebar */}
          <aside className="ts-option-modal-sidebar" aria-label="Option list">
            <div className="ts-option-modal-list">
              {studio.options.length === 0 ? (
                <div className="ts-option-modal-sidebar-empty">
                  <span>No options yet</span>
                </div>
              ) : (
                studio.options.map((option) => (
                  <SidebarOptionRow
                    key={option.id}
                    option={option}
                    allOptions={studio.options}
                    isSelected={selectedId === option.id && view !== 'compare'}
                    isMenuOpen={openMenuId === option.id}
                    confirmArchiveId={confirmArchiveId}
                    actionPending={actionPending}
                    onSelect={() => requestNav({ type: 'option', targetId: option.id })}
                    onOpenMenu={() => setOpenMenuId(openMenuId === option.id ? null : option.id)}
                    onCloseMenu={() => setOpenMenuId(null)}
                    onDuplicate={() => handleDuplicate(option.id)}
                    onSetDefault={() => handleSetDefault(option.id)}
                    onArchive={() => setConfirmArchiveId(option.id)}
                    onArchiveConfirm={() => handleArchiveConfirm(option.id)}
                    onCancelArchive={() => setConfirmArchiveId(null)}
                  />
                ))
              )}
            </div>

            {/* Sidebar footer */}
            <div className="ts-option-modal-sidebar-footer">
              {studio.options.length >= 2 && (
                <button
                  type="button"
                  className="ts-sidebar-footer-btn"
                  onClick={() => requestNav({ type: 'compare' })}
                  data-active={view === 'compare' ? 'true' : 'false'}
                >
                  Compare options
                </button>
              )}
              <button
                type="button"
                className="ts-sidebar-new-btn"
                onClick={() => requestNav({ type: 'option', targetId: NEW_OPTION_DRAFT_ID })}
              >
                + New option
              </button>
            </div>
          </aside>

          {/* Main pane */}
          <main ref={mainRef} className="ts-option-modal-main">
            {/* Unsaved changes guard */}
            {pendingNav && (
              <div className="ts-option-unsaved-guard" role="alert">
                <span className="ts-option-unsaved-msg">
                  You have unsaved changes in this option.
                </span>
                <div className="ts-option-unsaved-actions">
                  <button
                    type="button"
                    className="ts-option-unsaved-discard"
                    onClick={() => executeNav(pendingNav)}
                  >
                    Discard changes
                  </button>
                  <button
                    type="button"
                    className="ts-option-unsaved-keep"
                    onClick={() => setPendingNav(null)}
                  >
                    Keep editing
                  </button>
                </div>
              </div>
            )}

            {/* Feedback toast */}
            {actionFeedback && !pendingNav && (
              <div
                className={`ts-option-feedback ${actionFeedback.ok ? 'ts-option-feedback-ok' : 'ts-option-feedback-err'}`}
                role="status"
              >
                {actionFeedback.message}
                <button
                  type="button"
                  className="ts-option-feedback-dismiss"
                  onClick={() => setActionFeedback(null)}
                  aria-label="Dismiss"
                >
                  ✕
                </button>
              </div>
            )}

            {/* ── Compare view ── */}
            {view === 'compare' ? (
              <div className="ts-option-modal-compare">
                <div className="ts-option-modal-pane-header">
                  <div>
                    <h3 className="ts-option-modal-pane-title">Compare options</h3>
                    <p className="ts-option-modal-pane-sub">
                      Side-by-side view of two options from this tour.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() => {
                      const nextState = resolveOptionStudioDrawerState({
                        optionIds,
                        preferredOptionId: selectedId,
                      });
                      setSelectedId(nextState.selectedId);
                      setView(nextState.view);
                    }}
                  >
                    Close compare
                  </button>
                </div>
                <OptionComparePanel
                  options={studio.options}
                  leftId={compareLeftId}
                  rightId={compareRightId}
                  onChangeLeft={setCompareLeftId}
                  onChangeRight={setCompareRightId}
                  onEdit={(id) => requestNav({ type: 'option', targetId: id })}
                />
              </div>
            ) : (view === 'edit' || view === 'create') && selectedOption ? (
              /* ── Editor view ── */
              <div className="ts-option-modal-editor">
                {/* Editor header */}
                <div className="ts-option-modal-editor-header">
                  <div className="ts-option-modal-editor-identity">
                    <div className="ts-option-modal-editor-title-row">
                      <h3 className="ts-option-modal-editor-title">
                        {view === 'create'
                          ? 'New option'
                          : selectedOption.title || 'Untitled option'}
                      </h3>
                      <StatusBadge tone={selectedOption.state}>
                        {selectedOption.readinessScore}%
                      </StatusBadge>
                      {selectedOption.isDefault && (
                        <span className="ts-option-badge ts-option-badge-default">Default</span>
                      )}
                      {selectedOption.isPopular && (
                        <span className="ts-option-badge ts-option-badge-popular">Popular</span>
                      )}
                    </div>
                    {selectedOption.priceLabel && (
                      <span className="ts-option-modal-editor-price">
                        {selectedOption.priceLabel}
                      </span>
                    )}
                  </div>

                  {view === 'edit' && (
                    <div className="ts-option-modal-editor-actions">
                      <button
                        type="button"
                        className="control-secondary-link ts-header-btn"
                        onClick={() => requestNav({ type: 'compare', targetId: selectedOption.id })}
                        disabled={actionPending || studio.options.length < 2}
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        className="control-secondary-link ts-header-btn"
                        onClick={() => handleDuplicate(selectedOption.id)}
                        disabled={actionPending}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="ts-drawer-archive-btn"
                        onClick={() => setConfirmArchiveId(selectedOption.id)}
                        disabled={actionPending}
                      >
                        Archive
                      </button>
                    </div>
                  )}
                </div>

                {/* Archive confirm in editor pane */}
                {confirmArchiveId === selectedOption.id && (
                  <div className="ts-drawer-confirm-bar">
                    <p>
                      Archive <strong>{selectedOption.title}</strong>? It will be hidden from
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
                        onClick={() => handleArchiveConfirm(selectedOption.id)}
                        disabled={actionPending}
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                )}

                {/* Warning panel */}
                {optionWarnings.length > 0 && (
                  <div className="ts-drawer-warning-panel" data-severity={warningPanelSeverity}>
                    {optionWarnings.map((w, i) => (
                      <div key={i} className="ts-drawer-warning-row" data-severity={w.severity}>
                        <span className="ts-drawer-warning-dot" aria-hidden />
                        {w.text}
                      </div>
                    ))}
                  </div>
                )}

                {/* Preview hint */}
                <OptionPreviewHint option={selectedOption} />

                {/* Editor form */}
                <OptionStudioEditorForm
                  key={view === 'create' ? NEW_OPTION_DRAFT_ID : (selectedOption.id ?? '__edit__')}
                  tourId={studio.tour.id}
                  option={selectedOption}
                  optionCount={studio.options.length}
                  pickupZones={studio.pickupZones}
                  datePlans={studio.datePlans}
                  ageRanges={studio.ageRanges}
                  seasonPresets={studio.seasonPresets}
                  initialSection={initialEditorSection}
                  drawerMode
                  onBackToProduct={() => requestNav({ type: 'close' })}
                  onSaveSuccess={handleSaveSuccess}
                  onDirtyChange={setEditorDirty}
                />
              </div>
            ) : (
              /* ── Idle / empty state ── */
              <div className="ts-option-modal-idle">
                {requiresFirstOption ? (
                  <>
                    <div className="ts-option-modal-idle-icon" aria-hidden>
                      ⊕
                    </div>
                    <h3>Create the first option</h3>
                    <p>
                      This tour has no sellable options yet. Add one to make it bookable on the
                      storefront.
                    </p>
                    <button
                      type="button"
                      className="control-primary-link"
                      onClick={() => requestNav({ type: 'option', targetId: NEW_OPTION_DRAFT_ID })}
                    >
                      Create first option
                    </button>
                  </>
                ) : (
                  <>
                    <div className="ts-option-modal-idle-icon" aria-hidden>
                      ←
                    </div>
                    <p>Select an option from the list to edit it, or create a new one.</p>
                  </>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}

// ─── Kept for backward-compat export ─────────────────────────────────────────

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
      <div className="ts-option-row-head">
        <div className="ts-option-row-identity">
          <strong className="ts-option-row-title">{option.title}</strong>
          {option.variantLabel ? (
            <span className="ts-option-row-price">{option.variantLabel}</span>
          ) : null}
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
      <div className="ts-option-row-facts">
        <span>{option.priceLabel}</span>
        <span>Pricing basis: {formatPricingBasisLabel(option.pricingType)}</span>
        <span>{option.scheduleSummary}</span>
        <span>
          {option.timeSlots.length > 0
            ? `${option.timeSlots.length} time slot${option.timeSlots.length === 1 ? '' : 's'}`
            : 'No time slots configured'}
        </span>
        <span>{option.cancellationSummary}</span>
      </div>
      <div className="ts-option-row-facts">
        <span>{option.languageSummary}</span>
        <span>{option.meetingSummary}</span>
        <span>
          {option.availabilityNote?.trim().length
            ? option.availabilityNote
            : 'No availability note'}
        </span>
      </div>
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
          >
            Compare (support)
          </button>
          {!option.isDefault && (
            <button
              type="button"
              className="ts-option-row-action-btn"
              onClick={onSetDefault}
              disabled={actionPending}
            >
              Set default
            </button>
          )}
          <button
            type="button"
            className="ts-option-row-action-btn"
            onClick={onDuplicate}
            disabled={actionPending}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="ts-option-row-action-btn ts-option-row-action-danger"
            onClick={onArchive}
            disabled={actionPending}
          >
            Archive
          </button>
        </div>
      )}
    </article>
  );
}
