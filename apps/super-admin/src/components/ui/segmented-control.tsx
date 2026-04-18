'use client';

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export interface SegmentedControlOption {
  id: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  value: string;
  onValueChange: (id: string) => void;
  options: SegmentedControlOption[];
  className?: string;
}

export function SegmentedControl({
  value,
  onValueChange,
  options,
  className,
}: SegmentedControlProps) {
  return (
    <div className={cx('ui-segmented', className)} role="tablist" aria-label="Segmented control">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={option.disabled}
            className="ui-segmented-option"
            data-active={active ? 'true' : undefined}
            onClick={() => onValueChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
