import { cn } from '@/lib/utils';
import { Spinner } from '@/components/ui/spinner';

export function AdminLoadingState({
  label = 'Loading admin data...',
  description = 'Preparing the latest admin state.',
  className,
}: {
  label?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex min-h-[320px] items-center justify-center', className)}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
          <Spinner className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-slate-700">{label}</p>
          {description ? <p className="text-xs text-slate-500">{description}</p> : null}
        </div>
      </div>
    </div>
  );
}
