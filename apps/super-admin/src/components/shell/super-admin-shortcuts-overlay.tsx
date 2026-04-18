'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef } from 'react';

import { SUPER_ADMIN_SHORTCUT_HELP } from './super-admin-route-inventory';

interface SuperAdminShortcutsOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SuperAdminShortcutsOverlay({ open, onClose }: SuperAdminShortcutsOverlayProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const items = useMemo(() => {
    const seen = new Set<string>();
    return SUPER_ADMIN_SHORTCUT_HELP.filter((item) => {
      const key = `${item.shortcut}:${item.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], [tabindex]:not([tabindex="-1"])'
      ) ?? [];

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="command-menu-overlay"
        aria-label="Close keyboard shortcuts help"
        onClick={onClose}
      />
      <section
        ref={dialogRef}
        className="command-menu-popover sa-shortcuts-popover"
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts help"
        tabIndex={-1}
      >
        <div className="command-menu-input-row">
          <strong>Keyboard Shortcuts</strong>
          <button
            ref={closeButtonRef}
            type="button"
            className="command-menu-close"
            onClick={onClose}
            aria-label="Close keyboard shortcuts help"
          >
            Esc
          </button>
        </div>

        <div className="command-menu-results sa-shortcuts-results">
          {items.map((item) => (
            <article key={`${item.shortcut}:${item.label}`} className="command-menu-item">
              <div className="command-menu-item-main">
                <div className="command-menu-item-copy">
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                  {item.href ? (
                    <Link href={item.href} className="sa-shortcuts-link" onClick={onClose}>
                      Open {item.label}
                    </Link>
                  ) : null}
                </div>
              </div>
              <span className="command-menu-item-shortcut">{item.shortcut}</span>
            </article>
          ))}
        </div>

        <div className="command-menu-hint">
          <span>Use shortcuts from anywhere outside text inputs.</span>
          <span>
            <kbd>?</kbd> Open help
          </span>
        </div>
      </section>
    </>
  );
}
