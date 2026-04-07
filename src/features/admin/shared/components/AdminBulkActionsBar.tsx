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
    <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm md:flex-row md:items-center md:justify-between">
      <span className="text-sm font-medium text-slate-700">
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
