import { AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function AdminErrorState({
  title = 'Something went wrong',
  message = 'The admin data could not be loaded.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="flex max-w-md flex-col gap-4 rounded-2xl border bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <AlertTriangle className="size-5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{message}</p>
        </div>
        {onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    </div>
  );
}
