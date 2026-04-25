'use client';

import { useEffect } from 'react';

export default function ProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Super admin protected route error', error);
  }, [error]);

  const fallbackMessage = 'A protected SeaLand admin page failed while loading.';
  const message =
    process.env.NODE_ENV === 'production'
      ? fallbackMessage
      : typeof error?.message === 'string' && error.message.trim().length > 0
        ? error.message
        : fallbackMessage;

  return (
    <div className="control-error-shell">
      <div className="control-error-card">
        <span className="control-error-eyebrow">Protected Surface Error</span>
        <h1>This workspace couldn&apos;t load</h1>
        <p>{message}</p>
        {error?.digest ? <p className="control-error-digest">Digest: {error.digest}</p> : null}
        <div className="control-error-actions">
          <button type="button" className="control-primary-link" onClick={() => reset()}>
            Reload workspace
          </button>
          <a href="/dashboard" className="control-secondary-link">
            Back to dashboard
          </a>
        </div>
      </div>
    </div>
  );
}
