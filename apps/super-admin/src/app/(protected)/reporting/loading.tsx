import { Skeleton } from '@/components/ui/skeleton';

export default function ReportingLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading reporting…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={120} height={14} />
        <Skeleton width={220} height={28} />
      </div>
      <div className="control-metric-strip-skeleton">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="control-metric-skeleton-card">
            <Skeleton width={90} height={12} />
            <Skeleton width={80} height={36} />
          </div>
        ))}
      </div>
      <div className="control-chart-skeleton">
        <Skeleton height={240} radius="md" />
      </div>
    </div>
  );
}
