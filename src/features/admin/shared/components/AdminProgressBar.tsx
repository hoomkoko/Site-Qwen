import type { CSSProperties } from 'react';

import { cn } from '@/lib/utils';

function clampPercentage(value: number) {
  return Math.max(0, Math.min(100, value));
}

export function AdminProgressBar({
  value,
  max = 100,
  className,
  fillClassName,
  ariaLabel,
}: {
  value: number;
  max?: number;
  className?: string;
  fillClassName?: string;
  ariaLabel?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const percentage = clampPercentage((value / safeMax) * 100);

  return (
    <div
      className={cn('h-2 rounded-full bg-slate-100', className)}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(safeMax, Math.max(0, value))}
    >
      <div
        className={cn(
          'bg-primary h-2 w-[var(--admin-progress-width)] rounded-full transition-[width]',
          fillClassName
        )}
        style={
          {
            '--admin-progress-width': `${percentage}%`,
          } as CSSProperties
        }
      />
    </div>
  );
}
