'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

interface FormSubmitButtonProps {
  className?: string;
  pendingLabel?: string;
  children: ReactNode;
}

/**
 * A submit button that reads the nearest ancestor form's pending state via
 * useFormStatus and shows a loading label while the server action is in flight.
 */
export function FormSubmitButton({
  className = 'control-primary-link',
  pendingLabel,
  children,
}: FormSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className={className} disabled={pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
