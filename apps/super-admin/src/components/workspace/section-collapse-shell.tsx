'use client';

import { type ReactNode, useState, useId } from 'react';

type SectionStatus = 'blocked' | 'watch' | 'ready' | 'optional';

interface SectionCollapseShellProps {
  id: string;
  title: string;
  status: SectionStatus;
  required?: boolean;
  /** Override the auto-open behavior based on status. */
  defaultOpen?: boolean;
  /** Short summary shown when collapsed, e.g. "3 tags · Category: Walking Tours" */
  summaryRow?: ReactNode;
  children: ReactNode;
  /** Section-level actions (e.g. a save button). */
  actions?: ReactNode;
}

const STATUS_ICONS: Record<SectionStatus, string> = {
  blocked: '⊘',
  watch: '◑',
  ready: '✓',
  optional: '○',
};

/** By default, blocked/watch sections open; ready/optional collapse. */
function defaultOpenForStatus(status: SectionStatus): boolean {
  return status === 'blocked' || status === 'watch';
}

export function SectionCollapseShell({
  id,
  title,
  status,
  required = false,
  defaultOpen,
  summaryRow,
  children,
  actions,
}: SectionCollapseShellProps) {
  const uid = useId();
  const panelId = `scs-panel-${uid}-${id}`;
  const isOpen = defaultOpen !== undefined ? defaultOpen : defaultOpenForStatus(status);
  const [open, setOpen] = useState(isOpen);

  return (
    <div className="scs-shell" data-status={status} data-open={open ? 'true' : 'false'}>
      <div className="scs-header">
        <button
          type="button"
          className="scs-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="scs-toggle-icon" aria-hidden="true">
            {open ? '▾' : '▸'}
          </span>
          <span className="scs-status-icon" data-status={status} aria-hidden="true">
            {STATUS_ICONS[status]}
          </span>
          <span className="scs-title">{title}</span>
          {required && (
            <span className="scs-required" aria-label="required">
              *
            </span>
          )}
        </button>

        {!open && summaryRow && (
          <span className="scs-summary" aria-hidden="true">
            {summaryRow}
          </span>
        )}

        {actions && <div className="scs-actions">{actions}</div>}
      </div>

      <div
        id={panelId}
        className="scs-panel"
        hidden={!open}
        role="region"
        aria-labelledby={`scs-toggle-${uid}-${id}`}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Expand / Collapse all controller ─────────────────────────────────────────

interface SectionCollapseControllerProps {
  /** Callback invoked when expand-all or collapse-all is clicked. */
  onExpandAll?: () => void;
  onCollapseAll?: () => void;
}

/**
 * Small toolbar button group to be placed above a list of SectionCollapseShells.
 * The parent manages state and calls individual shell controls via ref or context
 * if needed — for simple pages, just re-rendering with forced `defaultOpen` works.
 */
export function SectionCollapseController({
  onExpandAll,
  onCollapseAll,
}: SectionCollapseControllerProps) {
  return (
    <div className="scs-controller" role="group" aria-label="Expand/collapse all sections">
      <button type="button" className="scs-ctrl-btn" onClick={onExpandAll}>
        Expand all
      </button>
      <span className="scs-ctrl-sep" aria-hidden="true">
        /
      </span>
      <button type="button" className="scs-ctrl-btn" onClick={onCollapseAll}>
        Collapse all
      </button>
    </div>
  );
}
