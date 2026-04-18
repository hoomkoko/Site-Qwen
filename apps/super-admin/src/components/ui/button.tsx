'use client';

import { forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    iconLeft,
    iconRight,
    disabled,
    children,
    className,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      data-variant={variant}
      data-size={size}
      data-loading={loading ? 'true' : undefined}
      disabled={disabled || loading}
      className={['ui-button', className].filter(Boolean).join(' ')}
      {...props}
    >
      {loading && <span className="ui-button-spinner" aria-hidden="true" />}
      {!loading && iconLeft && (
        <span className="ui-button-icon" aria-hidden="true">
          {iconLeft}
        </span>
      )}
      {children && <span className="ui-button-label">{children}</span>}
      {!loading && iconRight && (
        <span className="ui-button-icon" aria-hidden="true">
          {iconRight}
        </span>
      )}
    </button>
  );
});

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', className, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      data-size={size}
      aria-label={label}
      className={['ui-icon-button', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </button>
  );
});
