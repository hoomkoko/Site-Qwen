'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';

import { updateTourQuickAction } from '@/app/(protected)/catalog/actions';
import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/workspace/drawer';
import type { SuperAdminTourRecord, TourLifecycleState } from '@/lib/super-admin-data';

// ─── Lifecycle chip ───────────────────────────────────────────────────────────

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

// ─── Readiness inline bar ─────────────────────────────────────────────────────

function ReadinessBar({ score }: { score: number }) {
  return (
    <div className="readiness-bar-inline">
      <div className="readiness-bar">
        <div
          className="readiness-bar-fill"
          style={{ width: `${score}%` }}
          data-ready={score >= 85 ? 'true' : 'false'}
        />
      </div>
      <span className="readiness-pct">{score}%</span>
    </div>
  );
}

// ─── Row action menu ──────────────────────────────────────────────────────────

function TourRowActions({
  tour,
  onInspect,
}: {
  tour: SuperAdminTourRecord;
  onInspect: (tour: SuperAdminTourRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="row-action-menu">
      <button
        type="button"
        className="row-action-trigger"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-label="Tour actions"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        ···
      </button>
      {open && (
        <div
          className="row-action-popover"
          role="menu"
          onClick={(e) => e.stopPropagation()}
          onMouseLeave={() => setOpen(false)}
        >
          <button
            type="button"
            className="row-action-item"
            role="menuitem"
            onClick={() => {
              onInspect(tour);
              setOpen(false);
            }}
          >
            Inspect tour
          </button>
          <div className="row-action-sep" />
          <Link
            href={`/catalog/tours/${tour.id}`}
            className="row-action-item"
            role="menuitem"
            style={{ display: 'flex', alignItems: 'center' }}
            onClick={() => setOpen(false)}
          >
            Open studio
          </Link>
          <Link
            href={`/catalog/tours/${tour.id}/preview`}
            className="row-action-item"
            role="menuitem"
            style={{ display: 'flex', alignItems: 'center' }}
            onClick={() => setOpen(false)}
          >
            Preview
          </Link>
          <Link
            href={`/catalog/options?tour=${tour.id}`}
            className="row-action-item"
            role="menuitem"
            style={{ display: 'flex', alignItems: 'center' }}
            onClick={() => setOpen(false)}
          >
            Options studio
          </Link>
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

// ─── Tour inspector drawer ────────────────────────────────────────────────────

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
      subtitle={`${tour.city} · ${tour.category}`}
      footer={
        <div style={{ display: 'flex', gap: 8, flex: 1 }}>
          <Link
            href={`/catalog/tours/${tour.id}`}
            className="control-primary-link"
            style={{ flex: 1, textAlign: 'center' }}
          >
            Open studio
          </Link>
          <Link
            href={`/catalog/tours/${tour.id}/preview`}
            className="control-secondary-link"
            style={{ flex: 1, textAlign: 'center' }}
          >
            Preview
          </Link>
        </div>
      }
    >
      <DrawerSection label="Lifecycle status">
        <DrawerFactGrid>
          <DrawerFact label="State" value={<LifecycleChip state={tour.lifecycle} />} />
          <DrawerFact label="Readiness" value={<ReadinessBar score={tour.readinessScore} />} />
          <DrawerFact label="Publish" value={tour.publishStatus} />
          <DrawerFact label="Channel" value={tour.channelMappingStatus} />
        </DrawerFactGrid>
      </DrawerSection>

      <DrawerSection label="Release context">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
          {tour.readiness.map((item) => (
            <div
              key={item.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                background: 'rgba(255,255,255,0.72)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                fontSize: '0.82rem',
              }}
            >
              <span style={{ color: 'var(--muted)' }}>{item.label}</span>
              <span
                style={{
                  fontWeight: 600,
                  color:
                    item.state === 'ready'
                      ? '#0f7a4f'
                      : item.state === 'blocked'
                        ? '#b91c1c'
                        : '#92650a',
                  textTransform: 'capitalize',
                }}
              >
                {item.state}
              </span>
            </div>
          ))}
        </div>
      </DrawerSection>

      <DrawerSection label="Content details">
        <DrawerFactGrid>
          <DrawerFact
            label="Options"
            value={`${tour.optionsCount} option${tour.optionsCount !== 1 ? 's' : ''}`}
          />
          <DrawerFact label="Price band" value={tour.priceBand} />
          <DrawerFact label="Bookings" value={tour.bookingsCount.toLocaleString()} />
          <DrawerFact label="Wishlist" value={tour.wishlistCount.toLocaleString()} />
        </DrawerFactGrid>
      </DrawerSection>

      {tour.highlights.length > 0 && (
        <DrawerSection label="Highlights">
          <ul
            style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}
          >
            {tour.highlights.map((h) => (
              <li key={h} style={{ fontSize: '0.84rem', color: 'var(--ink)', lineHeight: 1.4 }}>
                {h}
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}

      {tour.missingIndicators.length > 0 && (
        <DrawerSection label="Missing content">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {tour.missingIndicators.map((ind) => (
              <div
                key={ind}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 10px',
                  background: 'rgba(220,38,38,0.05)',
                  border: '1px solid rgba(220,38,38,0.15)',
                  borderRadius: 7,
                  fontSize: '0.82rem',
                  color: '#b91c1c',
                }}
              >
                <span>⚠</span>
                {ind}
              </div>
            ))}
          </div>
        </DrawerSection>
      )}

      <DrawerSection label="Next action">
        <p
          style={{
            fontSize: '0.84rem',
            lineHeight: 1.55,
            color: 'var(--ink)',
            padding: '10px 12px',
            background: 'rgba(255,255,255,0.72)',
            border: '1px solid var(--line)',
            borderRadius: 10,
          }}
        >
          {tour.nextAction}
        </p>
      </DrawerSection>
    </Drawer>
  );
}

// ─── Batch bar ────────────────────────────────────────────────────────────────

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
      <select
        name="action"
        form={formId}
        style={{
          padding: '4px 8px',
          borderRadius: 7,
          border: '1px solid rgba(255,255,255,0.25)',
          background: 'transparent',
          color: '#fff',
          fontSize: '0.82rem',
        }}
        defaultValue="archive"
      >
        <option value="archive">Archive selected</option>
        <option value="unarchive">Unarchive selected</option>
        <option value="mark-draft">Mark draft</option>
        <option value="mark-active">Mark active</option>
      </select>
      <button type="submit" form={formId} className="batch-action-btn">
        Run action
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

// ─── Main table ───────────────────────────────────────────────────────────────

interface TourCatalogTableProps {
  tours: SuperAdminTourRecord[];
  batchFormId: string;
}

export function TourCatalogTable({ tours, batchFormId }: TourCatalogTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inspectedTour, setInspectedTour] = useState<SuperAdminTourRecord | null>(null);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === tours.length ? new Set() : new Set(tours.map((t) => t.id))
    );
  }, [tours]);

  const allSelected = selectedIds.size === tours.length && tours.length > 0;

  return (
    <>
      <TourBatchBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        formId={batchFormId}
      />

      <div className="data-table-wrapper">
        <table className="data-table" aria-label="Tour catalog">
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
              <th className="col-title">Tour</th>
              <th>Lifecycle</th>
              <th style={{ width: '140px' }}>Readiness</th>
              <th>Options</th>
              <th>Price range</th>
              <th>Location</th>
              <th className="col-date">Updated</th>
              <th className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tours.length === 0 && (
              <tr>
                <td colSpan={9}>
                  <div className="data-table-empty">No tours match the current filters.</div>
                </td>
              </tr>
            )}
            {tours.map((tour) => (
              <tr
                key={tour.id}
                data-selected={selectedIds.has(tour.id) ? 'true' : 'false'}
                onClick={() => setInspectedTour(tour)}
              >
                <td className="col-check" onClick={(e) => e.stopPropagation()}>
                  <input
                    form={batchFormId}
                    type="checkbox"
                    name="tourId"
                    value={tour.id}
                    checked={selectedIds.has(tour.id)}
                    onChange={() => toggleSelect(tour.id)}
                    aria-label={`Select ${tour.title}`}
                  />
                </td>
                <td className="col-title">
                  <div style={{ overflow: 'hidden' }}>
                    <div
                      style={{
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tour.title}
                      {tour.lifecycle === 'qa-blocked' && (
                        <span
                          title="QA Blocked"
                          style={{ marginLeft: 5, color: '#b91c1c', fontSize: '0.72rem' }}
                        >
                          ⊘
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.76rem',
                        color: 'var(--muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tour.category}
                    </div>
                  </div>
                </td>
                <td>
                  <LifecycleChip state={tour.lifecycle} />
                </td>
                <td>
                  <ReadinessBar score={tour.readinessScore} />
                </td>
                <td>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{tour.optionsCount}</span>
                </td>
                <td>
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {tour.priceBand}
                  </span>
                </td>
                <td>
                  <span style={{ fontSize: '0.82rem' }}>{tour.city}</span>
                </td>
                <td className="col-date">{tour.updatedLabel}</td>
                <td className="col-actions" onClick={(e) => e.stopPropagation()}>
                  <TourRowActions tour={tour} onInspect={setInspectedTour} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Simple pagination info */}
        <div className="table-pagination">
          <span>
            {tours.length} tour{tours.length !== 1 ? 's' : ''} in view
          </span>
        </div>
      </div>

      <TourInspectorDrawer tour={inspectedTour} onClose={() => setInspectedTour(null)} />
    </>
  );
}
