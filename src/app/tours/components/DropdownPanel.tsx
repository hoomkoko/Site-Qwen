import type { ReactNode } from 'react';

type DropdownPanelProps = {
  children: ReactNode;
  onClose: () => void;
  onReset: () => void;
  count: number;
};

export function DropdownPanel({ children, onClose, onReset, count }: DropdownPanelProps) {
  return (
    <div className="absolute top-[calc(100%+8px)] left-0 z-[500] flex min-w-[260px] flex-col rounded-2xl border border-gray-100 bg-white shadow-[0_8px_40px_rgba(0,0,0,0.14)]">
      <div className="border-b border-[#f0f0f0] px-5 pt-4 pb-2">{children}</div>
      <div className="flex items-center justify-between px-5 py-3">
        <button
          type="button"
          onClick={onReset}
          className="focus-visible:ring-teal/60 cursor-pointer border-0 bg-transparent text-[0.83rem] font-bold text-gray-600 underline transition-colors hover:text-gray-800 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={onClose}
          className="bg-teal hover:bg-teal/90 focus-visible:ring-teal/60 cursor-pointer rounded-full border-0 px-[1.2rem] py-2 text-[0.85rem] font-bold text-white transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Show {count} results
        </button>
      </div>
    </div>
  );
}
