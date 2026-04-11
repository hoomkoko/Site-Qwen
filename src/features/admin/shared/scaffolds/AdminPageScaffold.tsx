import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface AdminPageScaffoldProps {
  eyebrow?: ReactNode;
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
}

export function AdminPageScaffold({
  eyebrow,
  title,
  description,
  meta,
  actions,
  children,
  className,
  headerClassName,
  contentClassName,
}: AdminPageScaffoldProps) {
  return (
    <section className={cn('admin-page-scaffold flex flex-col gap-4', className)}>
      <div className={cn('admin-page-lead', headerClassName)}>
        {eyebrow ? <div className="admin-page-kicker">{eyebrow}</div> : null}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="space-y-2">
              <h1 className="admin-page-title">{title}</h1>
              {description ? <p className="admin-page-description">{description}</p> : null}
            </div>
            {meta ? <div className="admin-inline-meta">{meta}</div> : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </div>

      <div className={cn('admin-page-body flex flex-col gap-4', contentClassName)}>{children}</div>
    </section>
  );
}
