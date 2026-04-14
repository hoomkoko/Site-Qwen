'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';

import { updateTourQuickAction } from '@/app/(protected)/catalog/actions';
import { Drawer, DrawerFact, DrawerFactGrid, DrawerSection } from '@/components/workspace/drawer';
import type { SuperAdminTourRecord, TourLifecycleState } from '@/lib/super-admin-data';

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

function MissingSummary({ indicators }: { indicators: readonly string[] }) {
  if (!indicators.length) {
    return <span className="tour-missing-clear">Complete</span>;
  }

  if (indicators.length === 1) {
    return <span className="tour-missing-item">{indicators[0]}</span>;
  }

  return (
    <span className="tour-missing-item">
      {indicators[0]} <small>+{indicators.length - 1}</small>
    </span>
  );
}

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

      {open && (
        <div
          className="row-action-popover"
          role="menu"
          onClick={(event) => event.stopPropagation()}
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
            className="row-action-item row-action-link"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Open studio
          </Link>
          <Link
            href={`/catalog/tours/${tour.id}/preview`}
            className="row-action-item row-action-link"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Preview
          </Link>
          <Link
            href={`/catalog/options?tour=${tour.id}`}
            className="row-action-item row-action-link"
            role="menuitem"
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
            href={`/catalog/tours/${tour.id}`}
            className="control-primary-link tour-inspector-footer-link"
          >
            Open studio
          </Link>
          <Link
            href={`/catalog/tours/${tour.id}/preview`}
            className="control-secondary-link tour-inspector-footer-link"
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
        <div className="tour-inspector-readiness-grid">
          {tour.readiness.map((item) => (
            <div key={item.label} className="tour-inspector-readiness-item" data-state={item.state}>
              <span>{item.label}</span>
              <strong>{item.state}</strong>
            </div>
          ))}
        </div>
      </DrawerSection>

      <DrawerSection label="Commercial summary">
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
          <ul className="tour-inspector-list">
            {tour.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
        </DrawerSection>
      )}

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

      <select name="action" form={formId} className="batch-action-select" defaultValue="archive">
        <option value="archive">Archive selected</option>
        <option value="unarchive">Unarchive selected</option>
        <option value="mark-draft">Mark as draft</option>
        <option value="mark-active">Mark as active</option>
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
      prev.size === tours.length ? new Set() : new Set(tours.map((tour) => tour.id))
    );
  }, [tours]);

  const allSelected = tours.length > 0 && selectedIds.size === tours.length;

  return (
    <>
      <TourBatchBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        formId={batchFormId}
      />

      <div className="data-table-wrapper">
        <table className="data-table" aria-label="Tours operational table">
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
              <th className="col-title">Identity</th>
              <th>Lifecycle</th>
              <th className="col-readiness">Readiness</th>
              <th>Missing content</th>
              <th>Channel posture</th>
              <th className="col-owner">Owner / Updated</th>
              <th className="col-next-action">Next action</th>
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
                <td className="col-check" onClick={(event) => event.stopPropagation()}>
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
                  <div className="tour-identity-cell">
                    <strong>{tour.title}</strong>
                    <span>{tour.category}</span>
                    <span>{tour.city}</span>
                  </div>
                </td>

                <td>
                  <LifecycleChip state={tour.lifecycle} />
                </td>

                <td className="col-readiness">
                  <ReadinessBar score={tour.readinessScore} />
                </td>

                <td>
                  <MissingSummary indicators={tour.missingIndicators} />
                </td>

                <td>
                  <div className="tour-channel-cell">
                    <span>{tour.publishStatus}</span>
                    <small>{tour.channelMappingStatus}</small>
                  </div>
                </td>

                <td className="col-owner">
                  <div className="tour-owner-cell">
                    <span>{tour.ownerLabel}</span>
                    <small>{tour.updatedLabel}</small>
                  </div>
                </td>

                <td className="col-next-action">{tour.nextAction}</td>

                <td className="col-actions" onClick={(event) => event.stopPropagation()}>
                  <TourRowActions tour={tour} onInspect={setInspectedTour} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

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
