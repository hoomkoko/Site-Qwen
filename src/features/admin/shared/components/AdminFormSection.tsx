import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function AdminFormSection({
  title,
  description,
  actions,
  children,
  footer,
  className,
  surface = 'default',
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  surface?: 'default' | 'plain';
}) {
  if (surface === 'plain') {
    return (
      <section className={cn('flex flex-col gap-5', className)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2>
            {description ? <p className="text-sm leading-6 text-slate-500">{description}</p> : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
        <div className="flex flex-col gap-5">{children}</div>
        {footer ? <div className="border-t border-slate-100 pt-4">{footer}</div> : null}
      </section>
    );
  }

  return (
    <Card className={cn('shadow-none', className)}>
      <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-xl tracking-tight">{title}</CardTitle>
          {description ? (
            <CardDescription className="leading-6">{description}</CardDescription>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </CardHeader>
      <CardContent className={cn('flex flex-col gap-6 pt-6', footer ? 'pb-4' : '')}>
        {children}
      </CardContent>
      {footer ? <div className="border-t border-slate-100 px-6 py-4">{footer}</div> : null}
    </Card>
  );
}
