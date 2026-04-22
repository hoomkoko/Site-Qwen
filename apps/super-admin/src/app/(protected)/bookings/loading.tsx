import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function BookingsLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading bookings…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={120} height={14} />
        <Skeleton width={220} height={28} />
      </div>
      <div className="control-filter-bar-skeleton">
        <Skeleton width={240} height={36} radius="sm" />
        <Skeleton width={120} height={36} radius="sm" />
        <Skeleton width={160} height={36} radius="sm" />
      </div>
      <div className="control-table-skeleton">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}
