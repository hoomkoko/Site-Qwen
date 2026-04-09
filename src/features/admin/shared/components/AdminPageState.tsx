'use client';

import { Loader2, AlertTriangle, Inbox, ShieldAlert, RotateCcw, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/* ------------------------------------------------------------------ */
/*  Shared page-level states — loading, empty, error, permission      */
/* ------------------------------------------------------------------ */

export interface AdminPageLoadingProps {
  message?: string;
  className?: string;
}

export function AdminPageLoading({
  message = 'Loading content…',
  className,
}: AdminPageLoadingProps) {
  return (
    <Card
      className={cn('flex flex-col items-center justify-center gap-3 py-20', className)}
      role="status"
      aria-label={message}
    >
      <Loader2 className="text-primary/50 size-6 animate-spin" />
      <p className="text-muted-foreground text-sm">{message}</p>
    </Card>
  );
}

export interface AdminEmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}

export function AdminPageEmpty({
  title = 'Nothing here yet',
  description = 'Items you create will appear in this area.',
  action,
  icon: Icon = Inbox,
  className,
}: AdminEmptyStateProps) {
  return (
    <Card
      className={cn('flex flex-col items-center justify-center gap-3 py-16 text-center', className)}
      role="region"
      aria-label={title}
    >
      <div className="text-muted-foreground/40 bg-muted rounded-full p-4">
        <Icon className="size-7" />
      </div>
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </Card>
  );
}

export interface AdminPageErrorProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function AdminPageError({
  title = 'Something went wrong',
  message = "We couldn't load this content. Please try again.",
  onRetry,
  className,
}: AdminPageErrorProps) {
  return (
    <Card
      className={cn(
        'flex flex-col items-center justify-center gap-3 border-red-200 py-16 text-center',
        className
      )}
      role="alert"
      aria-labelledby="admin-error-title"
    >
      <div className="rounded-full bg-red-50 p-4 text-red-500">
        <AlertTriangle className="size-7" />
      </div>
      <div>
        <h3 id="admin-error-title" className="font-medium text-red-800">
          {title}
        </h3>
        <p className="text-muted-foreground mt-1 text-sm">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="mr-1 size-3.5" />
          Try again
        </Button>
      ) : null}
    </Card>
  );
}

export interface AdminPageForbiddenProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  className?: string;
}

export function AdminPageForbidden({
  title = 'Access denied',
  description = "You don't have permission to view this page. Contact your admin if you think this is a mistake.",
  backHref = '/admin',
  backLabel = 'Back to Dashboard',
  className,
}: AdminPageForbiddenProps) {
  return (
    <Card
      className={cn(
        'flex flex-col items-center justify-center gap-3 border-amber-200 py-20 text-center',
        className
      )}
      role="alert"
      aria-labelledby="admin-permission-title"
    >
      <div className="rounded-full bg-amber-50 p-4 text-amber-500">
        <ShieldAlert className="size-7" />
      </div>
      <div>
        <h3 id="admin-permission-title" className="font-medium text-amber-800">
          {title}
        </h3>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </div>
      {backHref ? (
        <Button variant="outline" size="sm" asChild>
          <a href={backHref}>
            <ArrowLeft className="mr-1 size-3.5" />
            {backLabel}
          </a>
        </Button>
      ) : null}
    </Card>
  );
}

/** Convenience composite for pages that need all four states. */
export function AdminPageState({
  isLoading,
  isEmpty,
  hasError,
  isForbidden,
  loadingProps,
  emptyProps,
  errorProps,
  forbiddenProps,
}: {
  isLoading?: boolean;
  isEmpty?: boolean;
  hasError?: boolean;
  isForbidden?: boolean;
  loadingProps?: AdminPageLoadingProps;
  emptyProps?: AdminEmptyStateProps;
  errorProps?: AdminPageErrorProps;
  forbiddenProps?: AdminPageForbiddenProps;
}) {
  if (isForbidden) return <AdminPageForbidden {...forbiddenProps} />;
  if (hasError) return <AdminPageError {...errorProps} />;
  if (isLoading) return <AdminPageLoading {...loadingProps} />;
  if (isEmpty) return <AdminPageEmpty {...emptyProps} />;
  return null;
}
