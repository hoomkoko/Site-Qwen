import type { CSSProperties } from 'react';

import { cn } from '@/lib/utils';

const sizeClasses = {
  sm: 'size-3',
  md: 'size-4',
  lg: 'size-5',
} as const;

export function AdminColorSwatch({
  color,
  size = 'sm',
  className,
}: {
  color: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 rounded-full border border-slate-200 bg-[var(--admin-color-swatch)]',
        sizeClasses[size],
        className
      )}
      style={
        {
          '--admin-color-swatch': color,
        } as CSSProperties
      }
    />
  );
}
