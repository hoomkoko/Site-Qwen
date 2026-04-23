'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks whether a form has unsaved changes and protects against accidental
 * browser unload.
 *
 * Usage:
 *   const { isDirty, isSubmitting, markDirty, markClean, markSubmitting, markSubmitComplete } =
 *     useUnsavedChanges();
 *   // Add onChange={markDirty} to your <form> element.
 *   // Add onSubmitCapture={markSubmitting} to your <form> element.
 *   // Call markClean() after a successful save.
 *   // Call markSubmitComplete() after a failed save to restore unload warnings.
 */
export function useUnsavedChanges() {
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Ref mirrors state so the beforeunload handler always reads the latest
  // value synchronously — avoids a race condition where markClean() queues a
  // React state update but the handler fires before the re-render removes it.
  const isDirtyRef = useRef(false);
  const isSubmittingRef = useRef(false);

  const markDirty = useCallback(() => {
    isDirtyRef.current = true;
    setIsDirty(true);
  }, []);

  const markSubmitting = useCallback(() => {
    isSubmittingRef.current = true;
    setIsSubmitting(true);
  }, []);

  const markSubmitComplete = useCallback(() => {
    isSubmittingRef.current = false;
    setIsSubmitting(false);
  }, []);

  const markClean = useCallback(() => {
    isDirtyRef.current = false;
    isSubmittingRef.current = false;
    setIsDirty(false);
    setIsSubmitting(false);
  }, []);

  // Register the handler once; it checks the ref at call-time rather than
  // relying on effect cleanup to deregister before navigation fires.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!isDirtyRef.current || isSubmittingRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return {
    isDirty,
    isSubmitting,
    markDirty,
    markClean,
    markSubmitting,
    markSubmitComplete,
  };
}
