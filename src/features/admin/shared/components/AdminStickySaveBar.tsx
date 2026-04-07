import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export function AdminStickySaveBar({
  isDirty,
  isSaving,
  lastSavedAt,
  onSave,
  onReset,
  saveLabel = 'Save changes',
  className,
}: {
  isDirty: boolean;
  isSaving?: boolean;
  lastSavedAt?: Date | null;
  onSave: () => void;
  onReset?: () => void;
  saveLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'sticky bottom-4 z-20 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-white/80',
        !isDirty && !isSaving ? 'opacity-90' : '',
        className
      )}
    >
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-medium text-slate-900">
          {isDirty ? 'You have unpublished changes.' : 'All changes are saved.'}
        </p>
        <p className="text-xs text-slate-500">
          {isSaving
            ? 'Saving the latest updates...'
            : lastSavedAt
              ? `Last saved ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Save when you are ready to publish the latest updates.'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {onReset ? (
          <Button variant="outline" onClick={onReset} disabled={isSaving || !isDirty}>
            Reset
          </Button>
        ) : null}
        <Button onClick={onSave} disabled={isSaving || !isDirty}>
          {isSaving ? <Spinner data-icon="inline-start" /> : <Save data-icon="inline-start" />}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
