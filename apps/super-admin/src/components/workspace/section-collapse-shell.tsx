'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

export type SectionStatus = 'ready' | 'watch' | 'blocked' | 'optional';

interface SectionCollapseShellProps {
  id: string;
  title: string;
  status: SectionStatus;
  required?: boolean;
  /** Override whether the section starts open. Defaults to status-driven logic. */
  defaultOpen?: boolean;
  /** Compact summary shown when collapsed — e.g. "3 tags · Category: Walking Tours" */
  summaryRow?: ReactNode;
  children: ReactNode;
  /** Section-level save button or other trailing actions */
  actions?: ReactNode;
}

/**
 * Collapsible studio section.
 *
 * Open-by-default rules (overridable via `defaultOpen`):
 *  - blocked  → always open (cannot collapse until resolved)
 *  - watch    → open by default, collapsible
 *  - ready    → collapsed by default; summaryRow visible
 *  - optional → collapsed by default
 */
export function SectionCollapseShell({
  id,
  title,
  status,
  required = true,
  defaultOpen,
  summaryRow,
  children,
  actions,
}: SectionCollapseShellProps) {
  const resolvedDefault =
    defaultOpen !== undefined ? defaultOpen : status === 'blocked' || status === 'watch';

  const [open, setOpen] = useState(resolvedDefault);
  const contentRef = useRef<HTMLDivElement>(null);

  // If a blocked section transitions to another state, keep it open but allow collapse
  const canCollapse = status !== 'blocked';

  // Expose a stable imperative open method for scroll-to-section nav
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const handler = () => setOpen(true);
    el.addEventListener('section:open', handler);
    return () => el.removeEventListener('section:open', handler);
  }, [id]);

  const toggle = () => {
    if (!canCollapse) return;
    setOpen((prev) => !prev);
  };

  return (
    <section id={id} className="scs-root" data-status={status} data-open={open ? 'true' : 'false'}>
      <button
        type="button"
        className="scs-header"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={toggle}
        disabled={!canCollapse}
      >
        <div className="scs-header-left">
          <span className="scs-title">{title}</span>
          {!required && <span className="scs-optional-badge">Optional</span>}
          {!required && status === 'ready' ? null : (
            <span className="scs-status-dot" data-status={status} aria-hidden="true" />
          )}
        </div>
        <div className="scs-header-right">
          {!open && summaryRow && <span className="scs-summary">{summaryRow}</span>}
          {canCollapse && (
            <span className="scs-chevron" aria-hidden="true">
              {open ? '▲' : '▼'}
            </span>
          )}
        </div>
      </button>

      <div
        id={`${id}-body`}
        ref={contentRef}
        className="scs-body"
        hidden={!open}
        aria-hidden={!open}
      >
        {actions && <div className="scs-actions">{actions}</div>}
        {children}
      </div>
    </section>
  );
}
