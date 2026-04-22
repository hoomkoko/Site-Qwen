'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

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
  // Ref mirrors state so the beforeunload handler always reads the latest
  // value synchronously — avoids a race condition where markClean() queues a
  // React state update but the handler fires before the re-render removes it.
  const isDirtyRef = useRef(false);

  const markDirty = useCallback(() => {
    isDirtyRef.current = true;
    setIsDirty(true);
  }, []);

  const markClean = useCallback(() => {
    isDirtyRef.current = false;
    setIsDirty(false);
  }, []);

  // Register the handler once; it checks the ref at call-time rather than
  // relying on effect cleanup to deregister before navigation fires.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!isDirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return { isDirty, markDirty, markClean };
}
