import { Filter } from 'lucide-react';

import { cn } from '@/lib/utils';

export function AdminFiltersBar({
  children,
  className,
  leading,
  trailing,
}: {
  children?: React.ReactNode;
  className?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'mb-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 md:flex-row md:items-center md:justify-between',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {leading ?? (
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Filter className="size-4" />
            <span>Filters</span>
          </div>
        )}
        {children}
      </div>
      {trailing ? <div className="flex flex-wrap items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
