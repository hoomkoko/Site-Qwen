export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  pulse?: boolean;
  count?: number;
  children?: React.ReactNode;
  className?: string;
}

export function Badge({
  variant = 'neutral',
  dot = false,
  pulse = false,
  count,
  children,
  className,
}: BadgeProps) {
  return (
    <span
      data-variant={variant}
      data-dot={dot ? 'true' : undefined}
      data-pulse={pulse ? 'true' : undefined}
      className={['ui-badge', className].filter(Boolean).join(' ')}
    >
      {dot && <span className="ui-badge-dot" aria-hidden="true" />}
      {count !== undefined ? count : children}
    </span>
  );
}
