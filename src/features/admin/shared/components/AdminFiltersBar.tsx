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
        'admin-filters-bar flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 md:flex-row md:items-center md:justify-between',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {leading ?? (
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
            <Filter className="size-3.5" />
            <span>Filters</span>
          </div>
        )}
        {children}
      </div>
      {trailing ? <div className="flex flex-wrap items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
