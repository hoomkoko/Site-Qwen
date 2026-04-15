'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Tracks whether a form has unsaved changes and protects against accidental
 * navigation (browser unload + confirm dialog on in-app back links).
 *
 * Usage:
 *   const { isDirty, markDirty, markClean } = useUnsavedChanges();
 *   // Add onChange={markDirty} to your <form> element.
 *   // Call markClean() after a successful save.
 */
export function useUnsavedChanges() {
  const [isDirty, setIsDirty] = useState(false);

  const markDirty = useCallback(() => setIsDirty(true), []);
  const markClean = useCallback(() => setIsDirty(false), []);

  // Block browser tab/window close when there are unsaved changes.
  useEffect(() => {
    if (!isDirty) return;

    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  return { isDirty, markDirty, markClean };
}
