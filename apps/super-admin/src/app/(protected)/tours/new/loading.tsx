import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function NewTourLoading() {
  return (
    <div className="control-page-loading" aria-label="Loading new tour wizard…">
      <div className="control-page-header-skeleton">
        <Skeleton width={100} height={12} />
        <Skeleton width={240} height={28} />
      </div>
      <div className="control-table-skeleton">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}
