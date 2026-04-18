'use client';

import { useEffect, useRef, useState } from 'react';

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
  const cancelRef = useRef<HTMLButtonElement>(null);

  const canConfirm = !typeToConfirm || inputValue === typeToConfirm;

  useEffect(() => {
    if (!open) {
      setInputValue('');
      setConfirming(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    setTimeout(() => cancelRef.current?.focus(), 30);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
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
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-desc"
        data-size="sm"
        data-destructive={destructive ? 'true' : undefined}
        className="ui-dialog"
      >
        <div className="ui-dialog-header">
          <h2 id="alert-dialog-title" className="ui-dialog-title">
            {title}
          </h2>
        </div>
        <p id="alert-dialog-desc" className="ui-dialog-description">
          {description}
        </p>

        {typeToConfirm && (
          <div className="ui-dialog-body">
            <label className="ui-alert-dialog-confirm-label">
              Type <strong>{typeToConfirm}</strong> to confirm:
              <input
                type="text"
                className="ui-input"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                autoComplete="off"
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
