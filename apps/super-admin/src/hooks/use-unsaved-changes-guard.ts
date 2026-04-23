'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Warns the user before leaving a page with unsaved changes.
 *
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

  const confirmDiscard = useCallback((): boolean => {
    if (!isDirtyRef.current) return true;
    return window.confirm('You have unsaved changes. Discard them and leave?');
  }, []);

  return { confirmDiscard };
}
