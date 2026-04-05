type CheckItemProps = {
  label: string;
  checked: boolean;
  onChange: () => void;
};

export function CheckItem({ label, checked, onChange }: CheckItemProps) {
  return (
    <label className="focus-within:ring-teal/60 flex cursor-pointer items-center gap-3 rounded-lg px-1 py-[0.55rem] transition-colors focus-within:ring-2 focus-within:ring-offset-2 focus-within:outline-none hover:bg-slate-50">
      <div
        aria-hidden="true"
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 transition-colors duration-150 ${
          checked ? 'border-teal bg-teal' : 'border-gray-300 bg-white'
        }`}
      >
        {checked && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden="true">
            <path
              d="M1 4L4 7.5L10 1"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span className={`text-[0.92rem] text-gray-800 ${checked ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>
    </label>
  );
}
