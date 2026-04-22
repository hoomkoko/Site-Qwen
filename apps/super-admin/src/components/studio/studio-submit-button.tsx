'use client';

import type { MouseEvent } from 'react';
import { useFormStatus } from 'react-dom';

export function StudioSubmitButton({
  idleLabel,
  pendingLabel,
  disabled = false,
  name,
  value,
  onClick,
  className = 'control-primary-link',
}: {
  idleLabel: string;
  pendingLabel: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      disabled={pending || disabled}
      onClick={onClick}
    >
      {pending ? pendingLabel : idleLabel}
    </button>
  );
}
