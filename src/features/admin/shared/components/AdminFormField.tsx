'use client';

import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectTrigger, SelectValue } from '@/components/ui/select';

/* ------------------------------------------------------------------ */
/*  Admin Form Field wrapper                                            */
/* ------------------------------------------------------------------ */

export interface AdminFormFieldProps {
  id?: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  className?: string;
  labelClassName?: string;
  children: React.ReactNode;
}

export const AdminFormField = forwardRef<HTMLDivElement, AdminFormFieldProps>(
  function AdminFormField(
    { id, label, description, error, required, hint, className, labelClassName, children },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const descriptionId = `${fieldId}-desc`;
    const errorId = `${fieldId}-error`;
    const hintId = `${fieldId}-hint`;

    return (
      <div ref={ref} className={cn('flex flex-col gap-2', className)}>
        <div className="flex items-baseline gap-2">
          <Label htmlFor={fieldId} className={cn('text-sm font-medium', labelClassName)}>
            {label}
            {required ? (
              <span className="text-destructive ml-0.5" aria-hidden="true">
                *
              </span>
            ) : null}
          </Label>
        </div>

        {description ? (
          <p id={descriptionId} className="text-muted-foreground text-sm">
            {description}
          </p>
        ) : null}

        <div
          aria-describedby={
            [error ? errorId : null, hint ? hintId : null, description ? descriptionId : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-invalid={!!error}
        >
          {children}
        </div>

        {error ? (
          <p id={errorId} role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-muted-foreground text-sm">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

/* ------------------------------------------------------------------ */
/*  Convenience sub-components                                          */
/* ------------------------------------------------------------------ */

export interface AdminFormInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'id'
> {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  fieldId?: string;
}

export const AdminFormInput = forwardRef<HTMLInputElement, AdminFormInputProps>(
  function AdminFormInput(
    { label, description, error, required, hint, fieldId, className, ...props },
    ref
  ) {
    return (
      <AdminFormField
        id={fieldId}
        label={label}
        description={description}
        error={error}
        required={required}
        hint={hint}
      >
        <Input ref={ref} className={className} {...props} />
      </AdminFormField>
    );
  }
);

export interface AdminFormTextareaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id'
> {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  fieldId?: string;
}

export const AdminFormTextarea = forwardRef<HTMLTextAreaElement, AdminFormTextareaProps>(
  function AdminFormTextarea(
    { label, description, error, required, hint, fieldId, className, ...props },
    ref
  ) {
    return (
      <AdminFormField
        id={fieldId}
        label={label}
        description={description}
        error={error}
        required={required}
        hint={hint}
      >
        <Textarea ref={ref} className={className} {...props} />
      </AdminFormField>
    );
  }
);

export interface AdminFormSelectProps {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const AdminFormSelect = forwardRef<HTMLDivElement, AdminFormSelectProps>(
  function AdminFormSelect(
    {
      label,
      description,
      error,
      required,
      hint,
      placeholder,
      value,
      onValueChange,
      children,
      className,
    },
    ref
  ) {
    return (
      <AdminFormField
        label={label}
        description={description}
        error={error}
        required={required}
        hint={hint}
        className={className}
      >
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent ref={ref}>{children}</SelectContent>
        </Select>
      </AdminFormField>
    );
  }
);
