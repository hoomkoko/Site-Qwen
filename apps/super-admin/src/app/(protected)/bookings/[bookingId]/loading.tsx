import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function BookingDetailLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading booking detail…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={140} height={12} />
        <Skeleton width={300} height={28} />
        <Skeleton width={180} height={14} />
      </div>
      <div className="control-tab-skeleton">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} width={90} height={32} />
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
