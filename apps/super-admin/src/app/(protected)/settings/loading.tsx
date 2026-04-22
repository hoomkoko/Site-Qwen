import { Skeleton } from '@/components/ui/skeleton';

export default function SettingsLoading() {
  return (
    <div className="control-page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading settings…</span>
      <div className="control-page-header-skeleton">
        <Skeleton width={100} height={14} />
        <Skeleton width={180} height={28} />
      </div>
      <div className="control-tab-bar-skeleton">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} width={100} height={32} radius="sm" />
        ))}
      </div>
      <div className="control-settings-form-skeleton">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="control-settings-field-skeleton">
            <Skeleton width={140} height={14} />
            <Skeleton height={36} radius="sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
