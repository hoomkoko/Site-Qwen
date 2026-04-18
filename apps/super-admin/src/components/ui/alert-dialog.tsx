'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface AlertDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** If provided, user must type this value to enable the confirm button */
  typeToConfirm?: string;
  destructive?: boolean;
}

export function AlertDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  typeToConfirm,
  destructive = false,
}: AlertDialogProps) {
  const [confirming, setConfirming] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const confirmFieldId = useId();

  const canConfirm = !typeToConfirm || inputValue === typeToConfirm;

  useEffect(() => {
    if (!open) {
      setInputValue('');
      setConfirming(false);
      return;
    }

    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      ) ?? [];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => {
      if (cancelRef.current) {
        cancelRef.current.focus();
        return;
      }
      const focusable = getFocusable();
      focusable[0]?.focus();
      if (focusable.length === 0) {
        dialogRef.current?.focus();
      }
    }, 30);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  async function handleConfirm() {
    if (!canConfirm || confirming) return;
    setConfirming(true);
    try {
      await onConfirm();
    } finally {
      setConfirming(false);
    }
  }

  return (
    <>
      <div className="ui-dialog-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-size="sm"
        data-destructive={destructive ? 'true' : undefined}
        className="ui-dialog"
        tabIndex={-1}
      >
        <div className="ui-dialog-header">
          <h2 id={titleId} className="ui-dialog-title">
            {title}
          </h2>
        </div>
        <p id={descriptionId} className="ui-dialog-description">
          {description}
        </p>

        {typeToConfirm && (
          <div className="ui-dialog-body">
            <label className="ui-alert-dialog-confirm-label" htmlFor={confirmFieldId}>
              Type <strong>{typeToConfirm}</strong> to confirm
              <input
                id={confirmFieldId}
                type="text"
                className="ui-input"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                autoComplete="off"
                aria-describedby={descriptionId}
              />
            </label>
          </div>
        )}

        <div className="ui-dialog-footer">
          <button
            ref={cancelRef}
            type="button"
            className="ui-button"
            data-variant="secondary"
            data-size="md"
            onClick={onClose}
          >
            <span className="ui-button-label">{cancelLabel}</span>
          </button>
          <button
            type="button"
            className="ui-button"
            data-variant={destructive ? 'danger' : 'primary'}
            data-size="md"
            disabled={!canConfirm || confirming}
            onClick={handleConfirm}
          >
            {confirming && <span className="ui-button-spinner" aria-hidden="true" />}
            <span className="ui-button-label">{confirmLabel}</span>
          </button>
        </div>
      </div>
    </>
  );
}
