'use client';

export interface PageErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  surface?: string;
}

export function PageError({ error, reset, surface }: PageErrorProps) {
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred. Please try again.'
      : error.message || 'An unexpected error occurred. Please try again.';

  return (
    <div className="control-page-error" role="alert">
      <div className="control-page-error-icon" aria-hidden="true">
        ⚠
      </div>
      <h2 className="control-page-error-title">
        {surface ? `${surface} failed to load` : 'Something went wrong'}
      </h2>
      <p className="control-page-error-message">{message}</p>
      {error.digest && <p className="control-page-error-digest">Error ID: {error.digest}</p>}
      <button
        type="button"
        className="ui-button"
        data-variant="secondary"
        data-size="md"
        onClick={reset}
      >
        <span className="ui-button-label">Try again</span>
      </button>
    </div>
  );
}
