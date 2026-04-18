import { Skeleton } from '@/components/ui/skeleton';

export default function HomepageLoading() {
  return (
    <div className="control-page-loading" aria-label="Loading homepage editor…">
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
