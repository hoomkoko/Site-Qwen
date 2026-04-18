'use client';

import { useEffect, useId, useRef } from 'react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Width override, defaults to var(--drawer-width) */
  width?: string;
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width }: DrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const subtitleId = useId();

  useEffect(() => {
    if (!open) return;

    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      drawerRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      ) ?? [];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        drawerRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);

    window.setTimeout(() => {
      if (closeBtnRef.current) {
        closeBtnRef.current.focus();
        return;
      }
      const focusable = getFocusable();
      focusable[0]?.focus();
      if (focusable.length === 0) {
        drawerRef.current?.focus();
      }
    }, 60);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={drawerRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        style={width ? { width } : undefined}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <div>
            <div id={titleId} className="drawer-title">
              {title}
            </div>
            {subtitle && (
              <div id={subtitleId} className="drawer-subtitle">
                {subtitle}
              </div>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M1 1L13 13M13 1L1 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body">{children}</div>

        {footer && <div className="drawer-footer">{footer}</div>}
      </div>
    </>
  );
}

// ─── Convenience sub-components ──────────────────────────────────────────────

export function DrawerSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="drawer-section">
      <div className="drawer-section-label">{label}</div>
      {children}
    </div>
  );
}

export function DrawerFactGrid({ children }: { children: React.ReactNode }) {
  return <div className="drawer-fact-grid">{children}</div>;
}

export function DrawerFact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="drawer-fact">
      <div className="drawer-fact-label">{label}</div>
      <div className="drawer-fact-value">{value}</div>
    </div>
  );
}
