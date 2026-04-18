'use client';

import { forwardRef, useId } from 'react';

type FieldTone = 'default' | 'danger' | 'success';

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  tone?: FieldTone;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, tone = 'default', ...props },
  ref
) {
  return <input ref={ref} className={cx('ui-input', className)} data-tone={tone} {...props} />;
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  tone?: FieldTone;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, tone = 'default', ...props },
  ref
) {
  return (
    <textarea ref={ref} className={cx('ui-textarea', className)} data-tone={tone} {...props} />
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  tone?: FieldTone;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, tone = 'default', children, ...props },
  ref
) {
  return (
    <span className="ui-select-shell" data-tone={tone}>
      <select ref={ref} className={cx('ui-select', className)} {...props}>
        {children}
      </select>
    </span>
  );
});

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, label, hint, id, ...props },
  ref
) {
  const fallbackId = useId();
  const controlId = id ?? fallbackId;

  return (
    <label className={cx('ui-choice', className)} htmlFor={controlId}>
      <input ref={ref} id={controlId} type="checkbox" className="ui-choice-input" {...props} />
      <span className="ui-choice-control" aria-hidden="true" />
      {(label || hint) && (
        <span className="ui-choice-copy">
          {label ? <span className="ui-choice-label">{label}</span> : null}
          {hint ? <span className="ui-choice-hint">{hint}</span> : null}
        </span>
      )}
    </label>
  );
});

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { className, label, hint, id, ...props },
  ref
) {
  const fallbackId = useId();
  const controlId = id ?? fallbackId;

  return (
    <label className={cx('ui-choice ui-choice-radio', className)} htmlFor={controlId}>
      <input ref={ref} id={controlId} type="radio" className="ui-choice-input" {...props} />
      <span className="ui-choice-control" aria-hidden="true" />
      {(label || hint) && (
        <span className="ui-choice-copy">
          {label ? <span className="ui-choice-label">{label}</span> : null}
          {hint ? <span className="ui-choice-hint">{hint}</span> : null}
        </span>
      )}
    </label>
  );
});

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { className, label, hint, id, ...props },
  ref
) {
  const fallbackId = useId();
  const controlId = id ?? fallbackId;

  return (
    <label className={cx('ui-switch', className)} htmlFor={controlId}>
      <span className="ui-switch-copy">
        {label ? <span className="ui-choice-label">{label}</span> : null}
        {hint ? <span className="ui-choice-hint">{hint}</span> : null}
      </span>
      <span className="ui-switch-control-wrap">
        <input ref={ref} id={controlId} type="checkbox" className="ui-switch-input" {...props} />
        <span className="ui-switch-control" aria-hidden="true">
          <span className="ui-switch-thumb" />
        </span>
      </span>
    </label>
  );
});
