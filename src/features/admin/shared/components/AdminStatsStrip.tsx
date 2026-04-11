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
          <div
            key={item.label}
            className="admin-stat-card flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
          >
            {Icon ? <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" /> : null}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-0.5 text-lg leading-tight font-semibold text-slate-900">
                {item.value}
              </p>
              {item.hint ? <p className="mt-0.5 text-xs text-slate-400">{item.hint}</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
