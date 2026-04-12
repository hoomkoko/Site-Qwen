import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Spinner } from '@/components/ui/spinner';

export function AdminUnsavedChangesDialog({
  open,
  onOpenChange,
  onDiscard,
  onSave,
  isSaving,
  title = 'Leave with unsaved changes?',
  description = 'You have changes that have not been saved yet. Save now to keep your latest edits, or discard them and continue.',
  cancelLabel = 'Keep editing',
  saveLabel = 'Save and continue',
  discardLabel = 'Discard changes',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
  onSave: () => void;
  isSaving?: boolean;
  title?: string;
  description?: React.ReactNode;
  cancelLabel?: string;
  saveLabel?: string;
  discardLabel?: string;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSaving}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-slate-900 hover:bg-slate-800"
            onClick={(event) => {
              event.preventDefault();
              onSave();
            }}
            disabled={isSaving}
          >
            {isSaving ? <Spinner data-icon="inline-start" /> : null}
            {saveLabel}
          </AlertDialogAction>
          <AlertDialogAction
            className="bg-destructive hover:bg-destructive/90"
            onClick={onDiscard}
            disabled={isSaving}
          >
            {discardLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
