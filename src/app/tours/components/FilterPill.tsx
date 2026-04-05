import { X } from 'lucide-react';

type FilterPillProps = {
  label: string;
  onRemove: () => void;
};

export function FilterPill({ label, onRemove }: FilterPillProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-[10px] py-1 text-[0.8rem] font-semibold text-slate-600">
      {label}
      <button
        type="button"
        aria-label={`Remove ${label} filter`}
        onClick={onRemove}
        className="focus-visible:ring-teal/60 flex cursor-pointer items-center rounded-full border-0 bg-transparent p-0 text-gray-400 transition-colors hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}
