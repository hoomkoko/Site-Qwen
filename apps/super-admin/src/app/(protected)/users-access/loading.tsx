import { Skeleton, SkeletonRow } from '@/components/ui/skeleton';

export default function UsersAccessLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading users & roles…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={140} height={14} />
        <Skeleton width={220} height={28} />
      </div>
      <div className="control-tab-bar-skeleton">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} width={90} height={32} radius="sm" />
        ))}
      </div>
      <div className="control-table-skeleton">
        {Array.from({ length: 7 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}
