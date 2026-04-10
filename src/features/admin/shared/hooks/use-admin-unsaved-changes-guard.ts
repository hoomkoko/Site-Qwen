'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useAdminUnsavedChangesGuard({
  isDirty,
  onSave,
}: {
  isDirty: boolean;
  onSave: () => Promise<boolean> | boolean;
}) {
  const pendingActionRef = useRef<null | (() => void)>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty) {
        return;
      }

      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);

  const requestTransition = useCallback(
    (action: () => void) => {
      if (!isDirty) {
        action();
        return;
      }

      pendingActionRef.current = action;
      setDialogOpen(true);
    },
    [isDirty]
  );

  const discardAndContinue = useCallback(() => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setDialogOpen(false);
    action?.();
  }, []);

  const saveAndContinue = useCallback(async () => {
    setIsContinuing(true);

    try {
      const saved = await onSave();
      if (!saved) {
        return;
      }

      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      setDialogOpen(false);
      action?.();
    } finally {
      setIsContinuing(false);
    }
  }, [onSave]);

  const saveBeforeContinuing = useCallback(
    async (action: () => void) => {
      if (isDirty) {
        const saved = await onSave();
        if (!saved) {
          return false;
        }
      }

      action();
      return true;
    },
    [isDirty, onSave]
  );

  return {
    dialogOpen,
    setDialogOpen,
    isContinuing,
    requestTransition,
    discardAndContinue,
    saveAndContinue,
    saveBeforeContinuing,
  };
}
