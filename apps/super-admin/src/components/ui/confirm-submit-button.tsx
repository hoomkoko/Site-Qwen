'use client';

import { useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';

import { AlertDialog } from './alert-dialog';

interface ConfirmSubmitButtonProps {
  children: React.ReactNode;
  confirmTitle: string;
  confirmDescription: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
  pendingLabel?: string;
  destructive?: boolean;
  typeToConfirm?: string;
  disabled?: boolean;
  onConfirmStart?: () => void;
}

/**
 * Confirmation wrapper for destructive form submissions.
 * Must be rendered inside the form it submits.
 */
export function ConfirmSubmitButton({
  children,
  confirmTitle,
  confirmDescription,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  className = 'control-secondary-link',
  pendingLabel,
  destructive = true,
  typeToConfirm,
  disabled = false,
  onConfirmStart,
}: ConfirmSubmitButtonProps) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const label = useMemo(() => {
    if (pending && pendingLabel) return pendingLabel;
    return children;
  }, [children, pending, pendingLabel]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={className}
        disabled={pending || disabled}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>

      <AlertDialog
        open={open}
        onClose={() => setOpen(false)}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        destructive={destructive}
        typeToConfirm={typeToConfirm}
        onConfirm={async () => {
          setOpen(false);
          onConfirmStart?.();
          buttonRef.current?.form?.requestSubmit();
        }}
      />
    </>
  );
}
