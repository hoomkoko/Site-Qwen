'use client';

import type { FieldErrors, FieldValues } from 'react-hook-form';
import { AlertTriangle } from 'lucide-react';

import { cn } from '@/lib/utils';

function flattenValidationMessages(
  value: unknown,
  path: string[] = [],
  messages: string[] = []
): string[] {
  if (!value || typeof value !== 'object') {
    return messages;
  }

  if ('message' in value && typeof value.message === 'string' && value.message.trim().length > 0) {
    const prefix = path.length > 0 ? `${path.join(' > ')}: ` : '';
    messages.push(`${prefix}${value.message}`.trim());
    return messages;
  }

  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      flattenValidationMessages(entry, [...path, `Item ${index + 1}`], messages);
    });
    return messages;
  }

  Object.entries(value).forEach(([key, entry]) => {
    if (key === 'root') {
      flattenValidationMessages(entry, path, messages);
      return;
    }

    const label = key
      .replace(/\.(\d+)/g, ' $1')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    flattenValidationMessages(entry, [...path, label], messages);
  });

  return messages;
}

export function getAdminValidationMessages<TFieldValues extends FieldValues>(
  errors: FieldErrors<TFieldValues>
) {
  return Array.from(new Set(flattenValidationMessages(errors)));
}

export interface AdminValidationSummaryProps<TFieldValues extends FieldValues> {
  errors: FieldErrors<TFieldValues>;
  title?: string;
  className?: string;
}

export function AdminValidationSummary<TFieldValues extends FieldValues>({
  errors,
  title = 'Complete the required fields before saving.',
  className,
}: AdminValidationSummaryProps<TFieldValues>) {
  const messages = getAdminValidationMessages(errors);

  if (messages.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className={cn('rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900', className)}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{title}</p>
          <ul className="mt-2 space-y-1 text-sm text-red-800">
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
