'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';

import {
  updateTourInlineFieldAction,
  updateTourQuickAction,
  updateToursBatchAction,
} from '@/app/(protected)/tours/actions';
import { AlertDialog, EmptyState, Tooltip } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/ui';
import type {
  MediaHealthState,
  SuperAdminTourRecord,
  TourLifecycleState,
  TourVisibility,
} from '@/lib/super-admin-data';
import { formatInteger } from '@/lib/format-helpers';

// ─── Chips and indicators ─────────────────────────────────────────────────────

function LifecycleChip({ state }: { state: TourLifecycleState }) {
  const labels: Record<TourLifecycleState, string> = {
    published: 'Published',
    validated: 'Validated',
    draft: 'Draft',
  };

  return (
    <span className="lifecycle-chip" data-state={state}>
      {labels[state]}
    </span>
  );
}

function VisibilityChip({ state }: { state: TourVisibility }) {
  const labels: Record<TourVisibility, string> = {
    visible: 'Visible',
    hidden: 'Hidden',
    limited: 'Limited',
  };

  return (
    <span className="visibility-chip" data-state={state}>
      {labels[state]}
    </span>
  );
}

function MediaHealthChip({
  state,
  hint,
  tourId,
}: {
  state: MediaHealthState;
  hint: string;
  tourId: string;
}) {
  const labels: Record<MediaHealthState, string> = {
    healthy: 'Healthy',
    warning: 'Warning',
    issue: 'Issue',
  };

  return (
    <Link
      href={`/tours/${tourId}?section=media`}
      className="media-health-chip"
      data-state={state}
      title={hint}
      onClick={(e) => e.stopPropagation()}
    >
      {labels[state]}
    </Link>
  );
}

function ReadinessBar({ score }: { score: number }) {
  const tier = score >= 85 ? 'strong' : score >= 60 ? 'moderate' : 'weak';

  return (
    <div className="readiness-bar-inline" title={`Readiness: ${score}%`}>
      <meter className="readiness-meter" min={0} max={100} value={score} />
      <span className="readiness-pct" data-tier={tier}>
        {score}%
      </span>
    </div>
  );
}

function BadgeList({ badges }: { badges: string[] }) {
  if (!badges.length) {
    return <span className="tour-no-badges">—</span>;
  }

  return (
    <div className="tour-badge-list">
      {badges.slice(0, 2).map((badge) => (
        <span key={badge} className="tour-badge-chip">
          {badge}
        </span>
      ))}
      {badges.length > 2 && <span className="tour-badge-more">+{badges.length - 2}</span>}
    </div>
  );
}

// ─── Sort controls ─────────────────────────────────────────────────────────────

type SortKey =
  | 'title'
  | 'lifecycle'
  | 'readinessScore'
  | 'priceBand'
  | 'mediaHealth'
  | 'bookingsCount'
  | 'netRevenue'
  | 'ownerLabel'
  | 'lastPublishedDate';

type SortDir = 'asc' | 'desc';
type TourRowAction = 'archive' | 'duplicate' | 'unarchive' | 'delete-permanent';

function sortTours(
  tours: readonly SuperAdminTourRecord[],
  key: SortKey,
  dir: SortDir
): SuperAdminTourRecord[] {
  const numericValue = (input: string) => {
    const normalized = input.replace(/[^0-9.,-]/g, '').replaceAll(',', '');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : -1;
  };

  const lifecycleOrder: Record<TourLifecycleState, number> = {
    published: 0,
    validated: 1,
    draft: 2,
  };

  const mediaOrder: Record<MediaHealthState, number> = {
    issue: 0,
    warning: 1,
    healthy: 2,
  };

  return [...tours].sort((a, b) => {
    let cmp = 0;

    switch (key) {
      case 'title':
        cmp = a.title.localeCompare(b.title);
        break;
      case 'lifecycle':
        cmp = lifecycleOrder[a.lifecycle] - lifecycleOrder[b.lifecycle];
        break;
      case 'readinessScore':
        cmp = a.readinessScore - b.readinessScore;
        break;
      case 'priceBand':
        cmp = numericValue(a.priceBand) - numericValue(b.priceBand);
        break;
      case 'mediaHealth':
        cmp = mediaOrder[a.mediaHealth] - mediaOrder[b.mediaHealth];
        break;
      case 'bookingsCount':
        cmp = a.bookingsCount - b.bookingsCount;
        break;
      case 'netRevenue':
        cmp = numericValue(a.netRevenue) - numericValue(b.netRevenue);
        break;
      case 'ownerLabel':
        cmp = a.ownerLabel.localeCompare(b.ownerLabel);
        break;
      case 'lastPublishedDate':
        cmp = (a.lastPublishedDate ?? '').localeCompare(b.lastPublishedDate ?? '');
        break;
    }

    return dir === 'asc' ? cmp : -cmp;
  });
}

function SortButton({
  label,
  sortKey,
  currentKey,
  currentDir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey | null;
  currentDir: SortDir;
  onSort: (key: SortKey) => void;
}) {
  const active = currentKey === sortKey;

  return (
    <button
      type="button"
      className="col-sort-btn"
      data-active={active ? 'true' : 'false'}
      onClick={() => onSort(sortKey)}
      aria-pressed={active}
    >
      {label}
      <span className="col-sort-icon" aria-hidden="true">
        {active ? (currentDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'}
      </span>
    </button>
  );
}

// ─── Inline edit controls ──────────────────────────────────────────────────────

function InlineStatusSelect({ tourId, current }: { tourId: string; current: TourLifecycleState }) {
  const router = useRouter();
  const toast = useToast();
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourLifecycleState;

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'status');
    data.append('value', next);

    startTransition(() => {
      setInlineError(null);
      void updateTourInlineFieldAction(data)
        .then(() => router.refresh())
        .catch(() => {
          const message = 'Status update failed. Please retry.';
          setInlineError(message);
          toast.error(message);
        });
    });
  }

  return (
    <>
      <select
        className="tour-inline-select"
        value={current}
        onChange={handleChange}
        onClick={(e) => e.stopPropagation()}
        aria-label="Tour status"
        disabled={isPending}
      >
        <option value="draft">Draft</option>
        <option value="validated">Validated</option>
        <option value="published">Published</option>
      </select>
      {inlineError ? <span className="tour-inline-error">{inlineError}</span> : null}
    </>
  );
}

function InlineVisibilitySelect({ tourId, current }: { tourId: string; current: TourVisibility }) {
  const router = useRouter();
  const toast = useToast();
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourVisibility;

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'visibility');
    data.append('value', next);

    startTransition(() => {
      setInlineError(null);
      void updateTourInlineFieldAction(data)
        .then(() => router.refresh())
        .catch(() => {
          const message = 'Visibility update failed. Please retry.';
          setInlineError(message);
          toast.error(message);
        });
    });
  }

  return (
    <>
      <select
        className="tour-inline-select"
        value={current}
        onChange={handleChange}
        onClick={(e) => e.stopPropagation()}
        aria-label="Tour visibility"
        disabled={isPending}
      >
        <option value="visible">Visible</option>
        <option value="limited">Limited</option>
        <option value="hidden">Hidden</option>
      </select>
      {inlineError ? <span className="tour-inline-error">{inlineError}</span> : null}
    </>
  );
}

const AVAILABLE_BADGES = [
  'Best seller',
  'Top rated',
  'Likely to sell out',
  'Private group',
  'Skip the line',
  'Official guide',
  'New',
] as const;

function InlineBadgeEditor({ tourId, badges }: { tourId: string; badges: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle(badge: string) {
    if (isPending) return;

    const has = badges.includes(badge);

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'badge');
    data.append('value', has ? '' : badge);

    startTransition(() => {
      setInlineError(null);
      void updateTourInlineFieldAction(data)
        .then(() => router.refresh())
        .catch(() => {
          const message = 'Badge update failed. Please retry.';
          setInlineError(message);
          toast.error(message);
        });
    });
  }

  return (
    <div className="tour-badge-editor" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="tour-badge-editor-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Edit badges"
        disabled={isPending}
      >
        {isPending ? (
          <span className="tour-no-badges">Saving...</span>
        ) : badges.length ? (
          <BadgeList badges={badges} />
        ) : (
          <span className="tour-no-badges">+ Add badge</span>
        )}
      </button>

      {open && (
        <div
          className="tour-badge-popover"
          role="listbox"
          aria-multiselectable="true"
          aria-label="Available badges"
          onMouseLeave={() => setOpen(false)}
        >
          {AVAILABLE_BADGES.map((badge) => {
            const selected = badges.includes(badge);
            return (
              <button
                key={badge}
                type="button"
                role="option"
                aria-selected={selected}
                className="tour-badge-option"
                data-selected={selected ? 'true' : 'false'}
                onClick={() => handleToggle(badge)}
                disabled={isPending}
              >
                {badge}
              </button>
            );
          })}
        </div>
      )}
      {inlineError ? <span className="tour-inline-error">{inlineError}</span> : null}
    </div>
  );
}

// ─── Quick actions menu ────────────────────────────────────────────────────────

function TourRowActions({
  tour,
  isTrashView,
  onInspect,
}: {
  tour: SuperAdminTourRecord;
  isTrashView: boolean;
  onInspect: (tour: SuperAdminTourRecord) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionPending, startActionTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  function runQuickAction(action: TourRowAction) {
    const data = new FormData();
    data.append('tourId', tour.id);
    data.append('action', action);

    startActionTransition(() => {
      setActionError(null);
      void updateTourQuickAction(data)
        .then((result) => {
          if (typeof result === 'object' && result && 'success' in result && !result.success) {
            const message = typeof result.message === 'string' ? result.message : 'Action failed.';
            setActionError(message);
            toast.error(message);
            return;
          }

          setConfirmArchiveOpen(false);
          setConfirmDeleteOpen(false);
          setOpen(false);
          const message =
            typeof result === 'object' && result && 'message' in result ? result.message : null;
          const redirectTo =
            typeof result === 'object' && result && 'redirectTo' in result
              ? result.redirectTo
              : null;

          if (typeof redirectTo === 'string' && redirectTo.length > 0) {
            router.push(redirectTo);
            toast.success(typeof message === 'string' ? message : 'Tour duplicated.');
            return;
          }

          router.refresh();
          toast.success(
            typeof message === 'string'
              ? message
              : action === 'archive'
                ? 'Tour moved to trash.'
                : action === 'delete-permanent'
                  ? 'Tour permanently deleted.'
                  : 'Tour restored.'
          );
        })
        .catch(() => {
          const message =
            action === 'archive'
              ? 'Could not move this tour to trash. Please retry.'
              : action === 'duplicate'
                ? 'Could not duplicate this tour. Please retry.'
                : action === 'delete-permanent'
                  ? 'Could not permanently delete this tour. Please retry.'
                  : 'Could not restore this tour. Please retry.';
          setActionError(message);
          toast.error(message);
        });
    });
  }

  useEffect(() => {
    if (!open) return;

    const menuItems = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled])'
    );
    menuItems?.[0]?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }

      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        return;
      }

      if (!menuRef.current?.contains(document.activeElement)) {
        return;
      }

      const menuItems = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])')
      );
      if (menuItems.length === 0) return;

      event.preventDefault();
      const currentIndex = menuItems.indexOf(document.activeElement as HTMLElement);
      if (event.key === 'Home') {
        menuItems[0]?.focus();
        return;
      }
      if (event.key === 'End') {
        menuItems[menuItems.length - 1]?.focus();
        return;
      }

      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const safeIndex = currentIndex < 0 ? 0 : currentIndex;
      const nextIndex = (safeIndex + delta + menuItems.length) % menuItems.length;
      menuItems[nextIndex]?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;

    const updateMenuPosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;

      const triggerRect = trigger.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const gap = 8;

      let left = triggerRect.right - menuRect.width;
      left = Math.max(gap, Math.min(left, viewportWidth - menuRect.width - gap));

      let top = triggerRect.bottom + gap;
      if (top + menuRect.height > viewportHeight - gap) {
        top = Math.max(gap, triggerRect.top - menuRect.height - gap);
      }

      menu.style.position = 'fixed';
      menu.style.top = `${Math.round(top)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.visibility = 'visible';
    };

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [open]);

  const actionMenu =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            className="row-action-popover"
            role="menu"
            style={{ position: 'fixed', visibility: 'hidden' }}
            onClick={(event) => event.stopPropagation()}
          >
            {actionError ? (
              <p className="tour-inline-error" role="status">
                {actionError}
              </p>
            ) : null}
            {!isTrashView ? (
              <>
                <Link
                  href={`/tours/${tour.id}`}
                  className="row-action-item row-action-link"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  Open Tour Studio
                </Link>
                <Link
                  href={`/tours/${tour.id}/preview`}
                  className="row-action-item row-action-link"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  Preview
                </Link>
                <Link
                  href={`/tours/${tour.id}?section=media`}
                  className="row-action-item row-action-link"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  Open media
                </Link>
                <Link
                  href={`/tours/${tour.id}?section=options`}
                  className="row-action-item row-action-link"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  Options
                </Link>
                <div className="row-action-sep" />
              </>
            ) : null}

            <button
              type="button"
              className="row-action-item"
              role="menuitem"
              onClick={() => {
                onInspect(tour);
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              Inspect
            </button>

            {!isTrashView ? <div className="row-action-sep" /> : null}

            {!isTrashView ? (
              <>
                <button
                  type="button"
                  className="row-action-item"
                  role="menuitem"
                  onClick={() => runQuickAction('duplicate')}
                  disabled={actionPending}
                >
                  Duplicate
                </button>

                <button
                  type="button"
                  className="row-action-item"
                  role="menuitem"
                  data-tone="danger"
                  onClick={() => setConfirmArchiveOpen(true)}
                  disabled={actionPending}
                >
                  Move to trash
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="row-action-item"
                  role="menuitem"
                  onClick={() => runQuickAction('unarchive')}
                  disabled={actionPending}
                >
                  Restore to catalog
                </button>
                <button
                  type="button"
                  className="row-action-item"
                  role="menuitem"
                  data-tone="danger"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={actionPending}
                >
                  Delete permanently
                </button>
              </>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div className="row-action-menu">
      <Tooltip content="Tour actions">
        <button
          ref={triggerRef}
          type="button"
          className="row-action-trigger"
          onClick={(event) => {
            event.stopPropagation();
            setOpen((prev) => !prev);
          }}
          aria-label="Tour actions"
          aria-expanded={open}
          aria-haspopup="menu"
        >
          ...
        </button>
      </Tooltip>
      {actionMenu}
      <AlertDialog
        open={confirmArchiveOpen}
        onClose={() => setConfirmArchiveOpen(false)}
        title="Move tour to trash"
        description={`Move "${tour.title}" to trash? It will leave the active catalog, and you can restore it from the trash view.`}
        confirmLabel="Move to trash"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => runQuickAction('archive')}
      />
      <AlertDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete tour permanently"
        description={`Permanently delete "${tour.title}"? This cannot be undone.`}
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => runQuickAction('delete-permanent')}
      />
    </div>
  );
}

function TourInspectorDrawer({
  tour,
  onClose,
}: {
  tour: SuperAdminTourRecord | null;
  onClose: () => void;
}) {
  if (!tour) return null;

  return (
    <Drawer
      open={true}
      onClose={onClose}
      title={tour.title}
      subtitle={`${tour.city} | ${tour.category}`}
      footer={
        <div className="tour-inspector-footer-actions">
          <Link
            href={`/tours/${tour.id}`}
            className="control-primary-link tour-inspector-footer-link"
          >
            Open Tour Studio
          </Link>
          <Link
            href={`/tours/${tour.id}/preview`}
            className="control-secondary-link tour-inspector-footer-link"
          >
            Preview
          </Link>
          <Link
            href={`/tours/${tour.id}?section=options`}
            className="control-secondary-link tour-inspector-footer-link"
          >
            Options
          </Link>
        </div>
      }
    >
      <DrawerSection label="Catalog state">
        <DrawerFactGrid>
          <DrawerFact label="Lifecycle" value={<LifecycleChip state={tour.lifecycle} />} />
          <DrawerFact label="Visibility" value={<VisibilityChip state={tour.visibility} />} />
          <DrawerFact label="Readiness" value={<ReadinessBar score={tour.readinessScore} />} />
          <DrawerFact label="Media" value={tour.mediaHealthHint} />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Commercial summary">
        <DrawerFactGrid>
          <DrawerFact
            label="Options"
            value={`${tour.optionsCount} option${tour.optionsCount !== 1 ? 's' : ''}`}
          />
          <DrawerFact label="Price band" value={tour.priceBand} />
          <DrawerFact label="Bookings" value={formatInteger(tour.bookingsCount)} />
          <DrawerFact label="Net revenue" value={tour.netRevenue} />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Readiness detail">
        <div className="tour-inspector-readiness-grid">
          {tour.readiness.map((item) => (
            <div key={item.label} className="tour-inspector-readiness-item" data-state={item.state}>
              <span>{item.label}</span>
              <strong>{item.state}</strong>
            </div>
          ))}
        </div>
      </DrawerSection>

      {tour.missingIndicators.length > 0 && (
        <DrawerSection label="Missing content">
          <ul className="tour-inspector-alert-list">
            {tour.missingIndicators.map((indicator) => (
              <li key={indicator}>
                <span aria-hidden="true">!</span>
                <span>{indicator}</span>
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}

      <DrawerSection label="Next action">
        <p className="tour-inspector-next-action">{tour.nextAction}</p>
      </DrawerSection>
    </Drawer>
  );
}

// ─── Batch action bar ──────────────────────────────────────────────────────────

function TourBatchBar({
  count,
  selectedIds,
  isTrashView,
  onClear,
}: {
  count: number;
  selectedIds: string[];
  isTrashView: boolean;
  onClear: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [selectedAction, setSelectedAction] = useState(isTrashView ? 'unarchive' : 'archive');
  const [isPending, startTransition] = useTransition();
  const effectiveAction = isTrashView
    ? selectedAction === 'delete-permanent' || selectedAction === 'unarchive'
      ? selectedAction
      : 'unarchive'
    : selectedAction === 'archive' ||
        selectedAction === 'mark-draft' ||
        selectedAction === 'mark-active'
      ? selectedAction
      : 'archive';

  if (count === 0) return null;

  function runBatchAction() {
    const data = new FormData();
    data.append('action', effectiveAction);
    selectedIds.forEach((tourId) => data.append('tourId', tourId));

    startTransition(() => {
      void updateToursBatchAction(data)
        .then(() => {
          onClear();
          router.refresh();
          toast.success(
            effectiveAction === 'archive'
              ? `${count} tour${count === 1 ? '' : 's'} moved to trash.`
              : effectiveAction === 'unarchive'
                ? `${count} tour${count === 1 ? '' : 's'} restored.`
                : effectiveAction === 'delete-permanent'
                  ? `${count} tour${count === 1 ? '' : 's'} permanently deleted.`
                  : `${count} tour${count === 1 ? '' : 's'} updated.`
          );
        })
        .catch(() => {
          toast.error('Batch action failed. Please retry.');
        });
    });
  }

  return (
    <div className="batch-action-bar">
      <span className="batch-action-count">{count} selected</span>
      <div className="batch-action-sep" />

      <select
        name="action"
        className="batch-action-select"
        value={effectiveAction}
        onChange={(event) => setSelectedAction(event.target.value)}
        disabled={isPending}
      >
        {isTrashView ? (
          <>
            <option value="unarchive">Restore selected</option>
            <option value="delete-permanent">Delete permanently</option>
          </>
        ) : (
          <>
            <option value="archive">Move selected to trash</option>
            <option value="mark-draft">Mark as draft</option>
            <option value="mark-active">Mark as active</option>
          </>
        )}
      </select>

      <button
        type="button"
        className="batch-action-btn"
        onClick={runBatchAction}
        disabled={isPending}
      >
        {isPending ? 'Applying...' : `Apply to ${count}`}
      </button>

      <Tooltip content="Clear selection">
        <button
          type="button"
          className="batch-clear-btn"
          onClick={onClear}
          aria-label="Clear selection"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path
              d="M1 1L11 11M11 1L1 11"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </Tooltip>
    </div>
  );
}

// ─── Row with optimistic state ─────────────────────────────────────────────────

function TourRow({
  tour,
  selected,
  isTrashView,
  batchFormId,
  onSelect,
  onInspect,
}: {
  tour: SuperAdminTourRecord;
  selected: boolean;
  isTrashView: boolean;
  batchFormId: string;
  onSelect: (id: string) => void;
  onInspect: (tour: SuperAdminTourRecord) => void;
}) {
  const router = useRouter();
  const studioHref = `/tours/${tour.id}`;

  return (
    <tr
      className="tour-table-row"
      data-selected={selected ? 'true' : 'false'}
      data-trash={isTrashView ? 'true' : undefined}
      onClick={() => {
        if (isTrashView) {
          onInspect(tour);
          return;
        }

        router.push(studioHref);
      }}
    >
      <td className="col-check" onClick={(e) => e.stopPropagation()}>
        <input
          form={batchFormId}
          type="checkbox"
          name="tourId"
          value={tour.id}
          checked={selected}
          onChange={() => onSelect(tour.id)}
          aria-label={`Select ${tour.title}`}
        />
      </td>

      <td className="col-title">
        <div className="tour-identity-cell">
          <Link href={studioHref} className="tour-title-link" onClick={(e) => e.stopPropagation()}>
            {tour.title}
          </Link>
          <span>{tour.category}</span>
          <span>{tour.city}</span>
        </div>
      </td>

      <td className="col-status" onClick={(e) => e.stopPropagation()}>
        {isTrashView ? (
          <span className="tour-trash-state">In trash</span>
        ) : (
          <InlineStatusSelect tourId={tour.id} current={tour.lifecycle} />
        )}
      </td>

      <td className="col-visibility" onClick={(e) => e.stopPropagation()}>
        {isTrashView ? (
          <VisibilityChip state="hidden" />
        ) : (
          <InlineVisibilitySelect tourId={tour.id} current={tour.visibility} />
        )}
      </td>

      <td className="col-price">
        <div className="tour-price-band-cell">
          <span className="tour-price-band" data-mode={tour.priceBandMode}>
            {tour.priceBand}
          </span>
          <span className="tour-price-band-mode" data-mode={tour.priceBandMode}>
            {tour.priceBandMode === 'single'
              ? 'Single price'
              : tour.priceBandMode === 'range'
                ? 'Range shown'
                : 'Incomplete pricing'}
          </span>
          {tour.priceBandStale && (
            <span
              className="tour-price-band-stale"
              title="Price band may be stale due to draft option pricing changes."
            >
              Stale
            </span>
          )}
        </div>
      </td>

      <td className="col-readiness">
        <ReadinessBar score={tour.readinessScore} />
      </td>

      <td className="col-media-health">
        <MediaHealthChip state={tour.mediaHealth} hint={tour.mediaHealthHint} tourId={tour.id} />
      </td>

      <td className="col-badges" onClick={(e) => e.stopPropagation()}>
        <InlineBadgeEditor tourId={tour.id} badges={tour.badges} />
      </td>

      <td className="col-bookings">
        <span className="tour-stat-value">{formatInteger(tour.bookingsCount)}</span>
      </td>

      <td className="col-revenue">
        <span className="tour-stat-value">{tour.netRevenue}</span>
      </td>

      <td className="col-owner">
        <div className="tour-owner-cell">
          <span>{tour.ownerLabel}</span>
          <small>{tour.updatedLabel}</small>
        </div>
      </td>

      <td className="col-last-published">
        {tour.lastPublishedLabel ? (
          <span className="tour-published-date">{tour.lastPublishedLabel}</span>
        ) : (
          <span className="tour-not-published">Not published</span>
        )}
      </td>

      <td className="col-actions" onClick={(e) => e.stopPropagation()}>
        <TourRowActions tour={tour} isTrashView={isTrashView} onInspect={onInspect} />
      </td>
    </tr>
  );
}

// ─── Main table ────────────────────────────────────────────────────────────────

interface TourCatalogTableProps {
  tours: SuperAdminTourRecord[];
  batchFormId: string;
  isTrashView?: boolean;
}

export function TourCatalogTable({
  tours,
  batchFormId,
  isTrashView = false,
}: TourCatalogTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inspectedTour, setInspectedTour] = useState<SuperAdminTourRecord | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === tours.length ? new Set() : new Set(tours.map((t) => t.id))
    );
  }, [tours]);

  const handleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKey(key);
        setSortDir('desc');
      }
    },
    [sortKey]
  );

  const sortedTours = sortKey ? sortTours(tours, sortKey, sortDir) : tours;
  const selectedIdList = [...selectedIds];
  const allSelected = tours.length > 0 && selectedIds.size === tours.length;

  return (
    <>
      <TourBatchBar
        count={selectedIds.size}
        selectedIds={selectedIdList}
        isTrashView={isTrashView}
        onClear={() => setSelectedIds(new Set())}
      />

      <div className="data-table-wrapper">
        <table className="data-table tours-data-table" aria-label="Tours operational table">
          <caption className="sr-only">
            Tours operational table with inline status, visibility, pricing, and merchandising
            actions
          </caption>
          <thead>
            <tr>
              <th scope="col" className="col-check">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all tours"
                />
              </th>
              <th scope="col" className="col-title">
                <SortButton
                  label="Tour"
                  sortKey="title"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-status">
                <SortButton
                  label="Status"
                  sortKey="lifecycle"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-visibility">
                Visibility
              </th>
              <th scope="col" className="col-price">
                <SortButton
                  label="Price"
                  sortKey="priceBand"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-readiness">
                <SortButton
                  label="Readiness"
                  sortKey="readinessScore"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-media-health">
                <SortButton
                  label="Media"
                  sortKey="mediaHealth"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-badges">
                Badges
              </th>
              <th scope="col" className="col-bookings">
                <SortButton
                  label="Bookings"
                  sortKey="bookingsCount"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-revenue">
                <SortButton
                  label="Revenue"
                  sortKey="netRevenue"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-owner">
                <SortButton
                  label="Edited by"
                  sortKey="ownerLabel"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-last-published">
                <SortButton
                  label="Published"
                  sortKey="lastPublishedDate"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th scope="col" className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedTours.length === 0 && (
              <tr>
                <td colSpan={13}>
                  <EmptyState
                    title={isTrashView ? 'Trash is empty' : 'No tours match these filters'}
                    description={
                      isTrashView
                        ? 'Tours moved to trash will appear here for restore or permanent deletion.'
                        : 'Clear filters to see the full catalog, or create a new tour.'
                    }
                    action={
                      <div className="data-table-empty-actions">
                        {isTrashView ? (
                          <Link href="/tours" className="control-secondary-link">
                            Back to active catalog
                          </Link>
                        ) : (
                          <>
                            <Link href="/tours" className="control-ghost-button">
                              Clear filters
                            </Link>
                            <Link href="/tours/new" className="control-secondary-link">
                              Add your first tour
                            </Link>
                          </>
                        )}
                      </div>
                    }
                  />
                </td>
              </tr>
            )}

            {sortedTours.map((tour) => (
              <TourRow
                key={tour.id}
                tour={tour}
                selected={selectedIds.has(tour.id)}
                isTrashView={isTrashView}
                batchFormId={batchFormId}
                onSelect={toggleSelect}
                onInspect={setInspectedTour}
              />
            ))}
          </tbody>
        </table>

        <div className="table-pagination">
          <span aria-live="polite" aria-atomic="true">
            {sortedTours.length} tour{sortedTours.length !== 1 ? 's' : ''} in view
          </span>
        </div>
      </div>

      <TourInspectorDrawer tour={inspectedTour} onClose={() => setInspectedTour(null)} />
    </>
  );
}
