import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function TaxonomyLoading() {
  return (
    <div className="control-page-loading" aria-label="Loading taxonomy…">
      <div className="control-page-header-skeleton">
        <Skeleton width={100} height={14} />
        <Skeleton width={280} height={28} />
      </div>
      <div className="control-split-pane-skeleton">
        <div className="control-table-skeleton">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
        <div className="control-table-skeleton">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
