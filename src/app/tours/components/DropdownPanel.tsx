import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

type DropdownPanelProps = {
  children: ReactNode;
  onClose: () => void;
  onReset: () => void;
  count: number;
};

export function DropdownPanel({ children, onClose, onReset, count }: DropdownPanelProps) {
  return (
    <div className="border-border/70 bg-popover/95 shadow-dropdown absolute top-[calc(100%+0.8rem)] left-0 z-[500] flex max-w-[min(92vw,340px)] min-w-[280px] flex-col overflow-hidden rounded-[28px] border backdrop-blur-xl">
      <div className="flex flex-col gap-3 p-3">{children}</div>
      <Separator />
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Button
          type="button"
          onClick={onReset}
          variant="ghost"
          size="sm"
          pill
          className="text-muted-foreground hover:text-foreground px-0 text-sm font-semibold hover:bg-transparent"
        >
          Reset
        </Button>
        <Button type="button" onClick={onClose} size="sm" pill className="px-4">
          Show {count} results
        </Button>
      </div>
    </div>
  );
}
