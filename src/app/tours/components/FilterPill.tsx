import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type FilterPillProps = {
  label: string;
  onRemove: () => void;
};

export function FilterPill({ label, onRemove }: FilterPillProps) {
  return (
    <Badge className="border-border/70 bg-background text-foreground hover:bg-background h-9 gap-1 rounded-full border px-3 text-sm font-medium shadow-xs">
      {label}
      <button
        type="button"
        aria-label={`Remove ${label} filter`}
        onClick={onRemove}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex items-center rounded-full border-0 bg-transparent p-0 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </Badge>
  );
}
