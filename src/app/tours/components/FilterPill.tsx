import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type FilterPillProps = {
  label: string;
  onRemove: () => void;
};

export function FilterPill({ label, onRemove }: FilterPillProps) {
  return (
    <div className="tours-filter-pill border-border/70 bg-background/96 inline-flex max-w-full items-center gap-1 rounded-full border p-1 shadow-xs">
      <Badge
        variant="secondary"
        className="text-foreground max-w-[15rem] rounded-full border-0 bg-transparent px-2.5 py-1 text-sm font-medium shadow-none"
      >
        <span className="truncate">{label}</span>
      </Badge>
      <Button
        type="button"
        aria-label={`Remove ${label} filter`}
        onClick={onRemove}
        variant="ghost"
        size="icon-sm"
        pill
        className="text-muted-foreground hover:text-foreground size-7 shrink-0"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
