import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function ReviewsLoading() {
  return (
    <div className="control-page-loading" aria-label="Loading reviews…">
      <div className="control-page-header-skeleton">
        <Skeleton width={120} height={14} />
        <Skeleton width={200} height={28} />
      </div>
      <div className="control-metric-strip-skeleton">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="control-metric-skeleton-card">
            <Skeleton width={70} height={12} />
            <Skeleton width={40} height={28} />
          </div>
        ))}
      </div>
      <div className="control-table-skeleton">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}
