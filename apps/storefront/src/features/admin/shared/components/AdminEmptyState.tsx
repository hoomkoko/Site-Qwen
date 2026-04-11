import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function AdminEmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
}) {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
      <div className="flex max-w-sm flex-col gap-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
          <Icon className="size-5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {description ? <p className="text-sm text-slate-500">{description}</p> : null}
        </div>
        {action ? <Button onClick={action.onClick}>{action.label}</Button> : null}
      </div>
    </div>
  );
}
