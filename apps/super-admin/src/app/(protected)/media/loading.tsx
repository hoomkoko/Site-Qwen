import { Skeleton } from '@/components/ui/skeleton';

export default function MediaLoading() {
  return (
    <div className="control-page-loading" aria-label="Loading media library…">
      <div className="control-page-header-skeleton">
        <Skeleton width={120} height={14} />
        <Skeleton width={240} height={28} />
      </div>
      <div className="control-media-grid-skeleton">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} height={160} radius="md" />
        ))}
      </div>
    </div>
  );
}
