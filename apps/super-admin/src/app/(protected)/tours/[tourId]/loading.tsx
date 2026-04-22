import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function TourStudioLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading tour studio…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={120} height={12} />
        <Skeleton width={320} height={28} />
        <Skeleton width={200} height={14} />
      </div>
      <div className="control-tab-skeleton">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} width={80} height={32} />
        ))}
      </div>
      <div className="control-table-skeleton">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}
