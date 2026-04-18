export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: 'sm' | 'md' | 'lg' | 'pill';
  className?: string;
}

export function Skeleton({ width, height, radius = 'sm', className }: SkeletonProps) {
  return (
    <span
      data-radius={radius}
      className={['ui-skeleton', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    />
  );
}

export function SkeletonText({ lines = 1, className }: { lines?: number; className?: string }) {
  return (
    <div className={['ui-skeleton-text', className].filter(Boolean).join(' ')} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} height={14} width={i === lines - 1 && lines > 1 ? '70%' : '100%'} />
      ))}
    </div>
  );
}

export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div className={['ui-skeleton-row', className].filter(Boolean).join(' ')} aria-hidden="true">
      <Skeleton width={32} height={32} radius="md" />
      <div className="ui-skeleton-row-lines">
        <Skeleton height={14} width="60%" />
        <Skeleton height={12} width="40%" />
      </div>
    </div>
  );
}
