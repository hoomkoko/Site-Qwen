import type { LucideIcon } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div
      className={cn(
        'admin-stats-strip grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6',
        className
      )}
    >
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.label} className="admin-stat-card">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">{item.label}</CardTitle>
              {Icon ? (
                <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-2xl">
                  <Icon className="size-4" />
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-1">
              <p className="text-2xl font-semibold tracking-tight text-slate-900">{item.value}</p>
              {item.hint ? <p className="text-xs text-slate-500">{item.hint}</p> : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
