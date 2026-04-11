import { Button } from '@/components/ui/button';

export function AdminBulkActionsBar({
  count,
  actions,
  onClear,
  label,
}: {
  count: number;
  actions: React.ReactNode;
  onClear?: () => void;
  label?: string;
}) {
  if (count <= 0) {
    return null;
  }

  return (
    <div
      className="admin-bulk-actions-bar admin-panel-card mb-3 flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center md:justify-between"
      style={{
        background: 'linear-gradient(180deg, rgba(240, 249, 255, 0.94), rgba(255, 255, 255, 0.92))',
      }}
    >
      <span className="text-sm font-medium text-slate-700" aria-live="polite">
        {label ?? `${count} item${count === 1 ? '' : 's'} selected`}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {onClear ? (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
