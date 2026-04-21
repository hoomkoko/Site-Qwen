'use client';

import { useFormStatus } from 'react-dom';

export function StudioSubmitButton({
  idleLabel,
  pendingLabel,
  disabled = false,
}: {
  idleLabel: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="control-primary-link" disabled={pending || disabled}>
      {pending ? pendingLabel : idleLabel}
    </button>
  );
}
