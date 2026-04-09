import { ArrowUpDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type SortOption = {
  value: string;
  label: string;
};

type SortSelectorProps = {
  value: string;
  onChange: (value: string) => void;
  options: SortOption[];
  triggerId?: string;
  labelledBy?: string;
};

export function SortSelector({
  value,
  onChange,
  options,
  triggerId,
  labelledBy,
}: SortSelectorProps) {
  return (
    <div className="tours-sort-selector max-w-full min-w-[220px]">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id={triggerId}
          aria-label={labelledBy ? undefined : 'Sort tours'}
          aria-labelledby={labelledBy}
          className="tours-sort-selector__trigger border-border/70 bg-background/80 h-11 rounded-full px-4 text-sm font-medium shadow-none"
        >
          <div className="flex min-w-0 items-center gap-2">
            <ArrowUpDown aria-hidden="true" className="shrink-0 opacity-60" />
            <SelectValue placeholder="Sort by" />
          </div>
        </SelectTrigger>
        <SelectContent className="tours-sort-selector__content border-border/70 bg-popover/95 shadow-dropdown rounded-3xl backdrop-blur-xl">
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} className="rounded-2xl">
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
