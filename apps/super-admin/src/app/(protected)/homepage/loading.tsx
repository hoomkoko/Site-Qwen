import { Skeleton } from '@/components/ui/skeleton';

export default function HomepageLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading homepage editor…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={140} height={14} />
        <Skeleton width={260} height={28} />
      </div>
      <div className="control-editor-layout-skeleton">
        <div className="control-editor-sections-skeleton">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="control-editor-section-skeleton">
              <Skeleton height={72} radius="md" />
            </div>
          ))}
        </div>
        <Skeleton className="control-editor-preview-skeleton" radius="md" />
      </div>
    </div>
  );
}
