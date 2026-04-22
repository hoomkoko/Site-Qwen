import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading dashboard…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={160} height={14} />
        <Skeleton width={280} height={28} />
      </div>
      <div className="control-metric-strip-skeleton">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="control-metric-skeleton-card">
            <Skeleton width={80} height={12} />
            <Skeleton width={60} height={32} />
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
