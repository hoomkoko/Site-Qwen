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
  /** 'default' renders a bordered Card; 'plain' renders minimal heading + spacing only */
  surface?: 'default' | 'plain';
}) {
  if (surface === 'plain') {
    return (
      <div className={cn('flex flex-col gap-4', className)}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
            {description ? <p className="text-sm text-slate-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
        <div className="flex flex-col gap-5">{children}</div>
        {footer ? <div className="border-t border-slate-100 pt-4">{footer}</div> : null}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </CardHeader>
      <CardContent className={cn('flex flex-col gap-6 pt-6', footer ? 'pb-4' : '')}>
        {children}
      </CardContent>
      {footer ? <div className="border-t border-slate-100 px-6 py-4">{footer}</div> : null}
    </Card>
  );
}
