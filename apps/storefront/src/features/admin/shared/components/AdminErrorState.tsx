import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function AdminErrorState({
  title = 'Something went wrong',
  message = 'The admin data could not be loaded.',
  onRetry,
  actionLabel = 'Try again',
  details,
  className,
}: {
  title?: string;
  message?: ReactNode;
  onRetry?: () => void;
  actionLabel?: string;
  details?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-h-[320px] items-center justify-center', className)}>
      <div className="flex max-w-md flex-col gap-4 rounded-2xl border bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <AlertTriangle className="size-5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          {message ? <div className="text-sm text-slate-500">{message}</div> : null}
          {details ? <div className="text-xs text-slate-400">{details}</div> : null}
        </div>
        {onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            {actionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
