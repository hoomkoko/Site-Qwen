'use client';

import { AlertTriangle, CircleX } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminErrorSummaryEntry {
  href: string;
  label: string;
  fieldId?: string;
}

export interface AdminErrorSummaryProps {
  title?: string;
  errors: AdminErrorSummaryEntry[];
  className?: string;
  onDismiss?: () => void;
}

export function AdminErrorSummary({
  title = 'There is a problem',
  errors,
  className,
  onDismiss,
}: AdminErrorSummaryProps) {
  if (errors.length === 0) return null;

  return (
    <div
      role="alert"
      aria-labelledby="error-summary-title"
      className={cn(
        'rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400" />
        <div className="min-w-0 flex-1">
          <h2
            id="error-summary-title"
            className="text-sm font-semibold text-red-900 dark:text-red-200"
          >
            {title}
          </h2>
          <ul className="mt-2 space-y-1">
            {errors.map((error, index) => (
              <li key={index}>
                <a
                  href={error.href}
                  className="text-sm text-red-700 underline decoration-red-300 hover:decoration-red-700 dark:text-red-300 dark:decoration-red-700 dark:hover:decoration-red-300"
                >
                  {error.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 rounded p-1 text-red-500 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900"
            aria-label="Dismiss error summary"
          >
            <CircleX className="size-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
