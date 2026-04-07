import { Badge } from '@/components/ui/badge';

export interface AdminActivityItem {
  id: string;
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  timestamp?: React.ReactNode;
  badge?: React.ReactNode;
}

export function AdminActivityPanel({
  title = 'Recent activity',
  description = 'The latest operational updates across this admin area.',
  items,
}: {
  title?: string;
  description?: React.ReactNode;
  items: AdminActivityItem[];
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      <div className="divide-y divide-slate-100">
        {items.map((item) => (
          <div key={item.id} className="flex gap-3 px-5 py-4">
            <div className="flex flex-col items-center">
              <span className="mt-1 block size-2 rounded-full bg-slate-300" />
              <span className="mt-2 h-full w-px bg-slate-100" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                {item.badge ? item.badge : null}
              </div>
              {item.description ? (
                <div className="text-sm text-slate-600">{item.description}</div>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {item.meta}
                {item.timestamp ? <Badge variant="outline">{item.timestamp}</Badge> : null}
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">No activity yet.</div>
        ) : null}
      </div>
    </div>
  );
}
