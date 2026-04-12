import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface AdminStatItem {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  hint?: React.ReactNode;
}

export function AdminStatsStrip({
  items,
  className,
}: {
  items: AdminStatItem[];
  className?: string;
}) {
  return (
    <div className={cn('admin-stats-strip grid gap-3 md:grid-cols-2 xl:grid-cols-4', className)}>
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div key={item.label} className="admin-stat-card flex items-start gap-3">
            {Icon ? (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Icon className="size-4" />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                {item.label}
              </p>
              <p className="mt-1 text-xl leading-tight font-semibold text-slate-900">
                {item.value}
              </p>
              {item.hint ? (
                <p className="mt-1 text-xs leading-5 text-slate-500">{item.hint}</p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
