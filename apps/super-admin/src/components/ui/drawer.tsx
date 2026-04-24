'use client';

import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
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
    document.body.style.overflow = 'hidden';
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

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const portalTarget = typeof document === 'undefined' ? null : document.body;
  if (!portalTarget) return null;

  return createPortal(
    <>
      <div className="ui-drawer-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        className="ui-drawer"
        style={width ? ({ '--drawer-override-width': width } as React.CSSProperties) : undefined}
        tabIndex={-1}
      >
        <div className="ui-drawer-header">
          <div>
            <div id={titleId} className="ui-drawer-title">
              {title}
            </div>
            {subtitle && (
              <div id={subtitleId} className="ui-drawer-subtitle">
                {subtitle}
              </div>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="ui-drawer-close"
            onClick={onClose}
            aria-label="Close"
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
        <div className="ui-drawer-body">{children}</div>
        {footer && <div className="ui-drawer-footer">{footer}</div>}
      </div>
    </>,
    portalTarget
  );
}

export function DrawerSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ui-drawer-section">
      <div className="ui-drawer-section-label">{label}</div>
      {children}
    </div>
  );
}

export function DrawerFactGrid({ children }: { children: React.ReactNode }) {
  return <div className="ui-drawer-fact-grid">{children}</div>;
}

export function DrawerFact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="ui-drawer-fact">
      <div className="ui-drawer-fact-label">{label}</div>
      <div className="ui-drawer-fact-value">{value}</div>
    </div>
  );
}
