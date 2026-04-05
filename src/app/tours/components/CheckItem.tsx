import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

type CheckItemProps = {
  label: string;
  checked: boolean;
  onChange: () => void;
};

export function CheckItem({ label, checked, onChange }: CheckItemProps) {
  return (
    <label
      className={cn(
        'focus-within:ring-ring flex cursor-pointer items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 transition-[background-color,border-color,color] focus-within:ring-2 focus-within:ring-offset-2 focus-within:outline-none',
        checked
          ? 'border-primary/15 bg-primary/8 text-foreground'
          : 'text-muted-foreground hover:border-border/80 hover:bg-muted/60 hover:text-foreground'
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={() => onChange()}
        aria-label={label}
        className="size-4 rounded-[5px]"
      />
      <span className={cn('text-sm leading-none', checked ? 'font-semibold' : 'font-medium')}>
        {label}
      </span>
    </label>
  );
}
