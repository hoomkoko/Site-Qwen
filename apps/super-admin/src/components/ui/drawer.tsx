'use client';

import { useEffect, useRef } from 'react';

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

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;

      const el = drawerRef.current;
      if (!el) return;
      const focusable = el.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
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

    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    setTimeout(() => closeBtnRef.current?.focus(), 60);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="ui-drawer-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="ui-drawer"
        style={width ? ({ '--drawer-override-width': width } as React.CSSProperties) : undefined}
      >
        <div className="ui-drawer-header">
          <div>
            <div className="ui-drawer-title">{title}</div>
            {subtitle && <div className="ui-drawer-subtitle">{subtitle}</div>}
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
    </>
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
