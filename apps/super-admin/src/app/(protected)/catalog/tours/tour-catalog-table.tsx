'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from 'react';

import {
  updateTourInlineFieldAction,
  updateTourQuickAction,
} from '@/app/(protected)/catalog/actions';
import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/workspace/drawer';
import type {
  MediaHealthState,
  SuperAdminTourRecord,
  TourLifecycleState,
  TourVisibility,
} from '@/lib/super-admin-data';

// ─── Chips and indicators ─────────────────────────────────────────────────────

function LifecycleChip({ state }: { state: TourLifecycleState }) {
  const labels: Record<TourLifecycleState, string> = {
    published: 'Published',
    validated: 'Validated',
    draft: 'Draft',
    'qa-blocked': 'QA blocked',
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
    'qa-blocked': 3,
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

function InlineStatusSelect({
  tourId,
  current,
  onOptimistic,
}: {
  tourId: string;
  current: TourLifecycleState;
  onOptimistic: (next: TourLifecycleState) => void;
}) {
  const [, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourLifecycleState;
    onOptimistic(next);

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'status');
    data.append('value', next);

    startTransition(() => {
      void updateTourInlineFieldAction(data);
    });
  }

  return (
    <select
      className="tour-inline-select"
      value={current}
      onChange={handleChange}
      onClick={(e) => e.stopPropagation()}
      aria-label="Tour status"
    >
      <option value="draft">Draft</option>
      <option value="validated">Validated</option>
      <option value="published">Published</option>
      <option value="qa-blocked">QA blocked</option>
    </select>
  );
}

function InlineVisibilitySelect({
  tourId,
  current,
  onOptimistic,
}: {
  tourId: string;
  current: TourVisibility;
  onOptimistic: (next: TourVisibility) => void;
}) {
  const [, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as TourVisibility;
    onOptimistic(next);

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'visibility');
    data.append('value', next);

    startTransition(() => {
      void updateTourInlineFieldAction(data);
    });
  }

  return (
    <select
      className="tour-inline-select"
      value={current}
      onChange={handleChange}
      onClick={(e) => e.stopPropagation()}
      aria-label="Tour visibility"
    >
      <option value="visible">Visible</option>
      <option value="limited">Limited</option>
      <option value="hidden">Hidden</option>
    </select>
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

function InlineBadgeEditor({
  tourId,
  badges,
  onOptimistic,
}: {
  tourId: string;
  badges: string[];
  onOptimistic: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  function handleToggle(badge: string) {
    const has = badges.includes(badge);
    const next = has ? badges.filter((b) => b !== badge) : [...badges, badge];
    onOptimistic(next);

    const data = new FormData();
    data.append('tourId', tourId);
    data.append('field', 'badge');
    data.append('value', has ? '' : badge);

    startTransition(() => {
      void updateTourInlineFieldAction(data);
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
      >
        {badges.length ? (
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
              >
                {badge}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Quick actions menu ────────────────────────────────────────────────────────

function TourRowActions({
  tour,
  onInspect,
}: {
  tour: SuperAdminTourRecord;
  onInspect: (tour: SuperAdminTourRecord) => void;
}) {
  const [open, setOpen] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const syncPosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const estimatedWidth = 192;
      const viewportPadding = 12;
      const nextLeft = Math.min(
        Math.max(viewportPadding, rect.right - estimatedWidth),
        window.innerWidth - estimatedWidth - viewportPadding
      );

      setPopoverPosition({
        top: rect.bottom + 6,
        left: nextLeft,
      });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))
      ) {
        return;
      }

      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    syncPosition();
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="row-action-menu">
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
        •••
      </button>

      {open && (
        <div
          ref={popoverRef}
          className="row-action-popover"
          role="menu"
          style={popoverPosition}
          onClick={(event) => event.stopPropagation()}
        >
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
          <div className="row-action-sep" />

          <button
            type="button"
            className="row-action-item"
            role="menuitem"
            onClick={() => {
              onInspect(tour);
              setOpen(false);
            }}
          >
            Inspect
          </button>

          <div className="row-action-sep" />

          <form action={updateTourQuickAction}>
            <input type="hidden" name="tourId" value={tour.id} />
            <input type="hidden" name="action" value="duplicate" />
            <button type="submit" className="row-action-item" role="menuitem">
              Duplicate
            </button>
          </form>

          <form action={updateTourQuickAction}>
            <input type="hidden" name="tourId" value={tour.id} />
            <input
              type="hidden"
              name="action"
              value={tour.statusLabel === 'Inactive' ? 'unarchive' : 'archive'}
            />
            <button
              type="submit"
              className="row-action-item"
              role="menuitem"
              data-tone={tour.statusLabel !== 'Inactive' ? 'danger' : undefined}
            >
              {tour.statusLabel === 'Inactive' ? 'Unarchive' : 'Archive'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── Inspector drawer ──────────────────────────────────────────────────────────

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
          <DrawerFact label="Bookings" value={tour.bookingsCount.toLocaleString()} />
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
  onClear,
  formId,
}: {
  count: number;
  onClear: () => void;
  formId: string;
}) {
  if (count === 0) return null;

  return (
    <div className="batch-action-bar">
      <span className="batch-action-count">{count} selected</span>
      <div className="batch-action-sep" />

      <select name="action" form={formId} className="batch-action-select" defaultValue="mark-draft">
        <option value="mark-draft">Mark as draft</option>
        <option value="mark-active">Mark as active</option>
        <option value="archive">Archive selected</option>
        <option value="unarchive">Unarchive selected</option>
      </select>

      <button type="submit" form={formId} className="batch-action-btn">
        Apply to {count}
      </button>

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
    </div>
  );
}

// ─── Row with optimistic state ─────────────────────────────────────────────────

function TourRow({
  tour,
  selected,
  batchFormId,
  onSelect,
  onInspect,
}: {
  tour: SuperAdminTourRecord;
  selected: boolean;
  batchFormId: string;
  onSelect: (id: string) => void;
  onInspect: (tour: SuperAdminTourRecord) => void;
}) {
  const router = useRouter();
  const [optimisticTour, updateOptimistic] = useOptimistic(
    tour,
    (state, patch: Partial<SuperAdminTourRecord>) => ({ ...state, ...patch })
  );
  const studioHref = `/tours/${tour.id}`;

  return (
    <tr
      className="tour-table-row"
      data-selected={selected ? 'true' : 'false'}
      onClick={() => router.push(studioHref)}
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
            {optimisticTour.title}
          </Link>
          <span>{optimisticTour.category}</span>
          <span>{optimisticTour.city}</span>
        </div>
      </td>

      <td className="col-status" onClick={(e) => e.stopPropagation()}>
        <InlineStatusSelect
          tourId={tour.id}
          current={optimisticTour.lifecycle}
          onOptimistic={(next) => updateOptimistic({ lifecycle: next })}
        />
      </td>

      <td className="col-visibility" onClick={(e) => e.stopPropagation()}>
        <InlineVisibilitySelect
          tourId={tour.id}
          current={optimisticTour.visibility}
          onOptimistic={(next) => updateOptimistic({ visibility: next })}
        />
      </td>

      <td className="col-price">
        <div className="tour-price-band-cell">
          <span className="tour-price-band" data-mode={optimisticTour.priceBandMode}>
            {optimisticTour.priceBand}
          </span>
          <span className="tour-price-band-mode" data-mode={optimisticTour.priceBandMode}>
            {optimisticTour.priceBandMode === 'single'
              ? 'Single price'
              : optimisticTour.priceBandMode === 'range'
                ? 'Range shown'
                : 'Incomplete pricing'}
          </span>
          {optimisticTour.priceBandStale && (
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
        <ReadinessBar score={optimisticTour.readinessScore} />
      </td>

      <td className="col-media-health">
        <MediaHealthChip
          state={optimisticTour.mediaHealth}
          hint={optimisticTour.mediaHealthHint}
          tourId={tour.id}
        />
      </td>

      <td className="col-badges" onClick={(e) => e.stopPropagation()}>
        <InlineBadgeEditor
          tourId={tour.id}
          badges={optimisticTour.badges}
          onOptimistic={(next) => updateOptimistic({ badges: next })}
        />
      </td>

      <td className="col-bookings">
        <span className="tour-stat-value">{optimisticTour.bookingsCount.toLocaleString()}</span>
      </td>

      <td className="col-revenue">
        <span className="tour-stat-value">{optimisticTour.netRevenue}</span>
      </td>

      <td className="col-owner">
        <div className="tour-owner-cell">
          <span>{optimisticTour.ownerLabel}</span>
          <small>{optimisticTour.updatedLabel}</small>
        </div>
      </td>

      <td className="col-last-published">
        {optimisticTour.lastPublishedLabel ? (
          <span className="tour-published-date">{optimisticTour.lastPublishedLabel}</span>
        ) : (
          <span className="tour-not-published">Not published</span>
        )}
      </td>

      <td className="col-actions" onClick={(e) => e.stopPropagation()}>
        <TourRowActions tour={tour} onInspect={onInspect} />
      </td>
    </tr>
  );
}

// ─── Main table ────────────────────────────────────────────────────────────────

interface TourCatalogTableProps {
  tours: SuperAdminTourRecord[];
  batchFormId: string;
}

export function TourCatalogTable({ tours, batchFormId }: TourCatalogTableProps) {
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
  const allSelected = tours.length > 0 && selectedIds.size === tours.length;

  return (
    <>
      <TourBatchBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        formId={batchFormId}
      />

      <div className="data-table-wrapper">
        <table className="data-table tours-data-table" aria-label="Tours operational table">
          <thead>
            <tr>
              <th className="col-check">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all tours"
                />
              </th>
              <th className="col-title">
                <SortButton
                  label="Tour"
                  sortKey="title"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-status">
                <SortButton
                  label="Status"
                  sortKey="lifecycle"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-visibility">Visibility</th>
              <th className="col-price">
                <SortButton
                  label="Price"
                  sortKey="priceBand"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-readiness">
                <SortButton
                  label="Readiness"
                  sortKey="readinessScore"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-media-health">
                <SortButton
                  label="Media"
                  sortKey="mediaHealth"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-badges">Badges</th>
              <th className="col-bookings">
                <SortButton
                  label="Bookings"
                  sortKey="bookingsCount"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-revenue">
                <SortButton
                  label="Revenue"
                  sortKey="netRevenue"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-owner">
                <SortButton
                  label="Edited by"
                  sortKey="ownerLabel"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-last-published">
                <SortButton
                  label="Published"
                  sortKey="lastPublishedDate"
                  currentKey={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedTours.length === 0 && (
              <tr>
                <td colSpan={13}>
                  <div className="data-table-empty">
                    <span>No tours match the current filters.</span>
                    <Link href="/tours" className="control-ghost-button">
                      Clear filters
                    </Link>
                  </div>
                </td>
              </tr>
            )}

            {sortedTours.map((tour) => (
              <TourRow
                key={tour.id}
                tour={tour}
                selected={selectedIds.has(tour.id)}
                batchFormId={batchFormId}
                onSelect={toggleSelect}
                onInspect={setInspectedTour}
              />
            ))}
          </tbody>
        </table>

        <div className="table-pagination">
          <span>
            {sortedTours.length} tour{sortedTours.length !== 1 ? 's' : ''} in view
          </span>
        </div>
      </div>

      <TourInspectorDrawer tour={inspectedTour} onClose={() => setInspectedTour(null)} />
    </>
  );
}
