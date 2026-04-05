type SortOption = {
  value: string;
  label: string;
};

type SortSelectorProps = {
  value: string;
  onChange: (value: string) => void;
  options: SortOption[];
};

export function SortSelector({ value, onChange, options }: SortSelectorProps) {
  return (
    <select
      aria-label="Sort tours"
      name="tour-sort"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="focus-visible:ring-teal/60 ml-auto cursor-pointer rounded-full border border-[#e0e0e0] bg-[#fafafa] px-4 py-[0.55rem] text-[0.85rem] font-semibold text-slate-700 transition-colors hover:border-gray-400 hover:bg-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
