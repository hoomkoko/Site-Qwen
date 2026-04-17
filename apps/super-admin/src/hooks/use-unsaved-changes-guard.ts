'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Warns the user before leaving a page with unsaved changes.
 *
 * Hooks into the browser `beforeunload` event when `isDirty` is true.
 * Returns a `confirmDiscard` helper you can call before programmatic navigation.
 *
 * Usage:
 *   const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
 *   // Then before Link/router.push: if (!confirmDiscard()) return;
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const isDirtyRef = useRef(isDirty);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirtyRef.current) return;
      e.preventDefault();
      // Modern browsers show their own generic message; setting returnValue triggers the dialog.
      e.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const confirmDiscard = useCallback((): boolean => {
    if (!isDirtyRef.current) return true;
    return window.confirm('You have unsaved changes. Discard them and leave?');
  }, []);

  return { confirmDiscard };
}
