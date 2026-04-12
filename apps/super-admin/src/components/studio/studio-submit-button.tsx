'use client';

import { useFormStatus } from 'react-dom';

export function StudioSubmitButton({
  idleLabel,
  pendingLabel,
}: {
  idleLabel: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="control-primary-link" disabled={pending}>
      {pending ? pendingLabel : idleLabel}
    </button>
  );
}
