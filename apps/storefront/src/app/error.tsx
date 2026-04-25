'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Something went wrong. Please try again.'
      : error.message || 'Something went wrong. Please try again.';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        padding: '2rem',
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 600 }}>
        <h2 style={{ fontSize: '1.5rem', color: '#1e293b', marginBottom: '1rem' }}>
          Something went wrong
        </h2>
        <p style={{ color: '#64748b', marginBottom: '1rem' }}>{message}</p>
        {error.digest && (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Error ID: {error.digest}</p>
        )}
        <button
          onClick={reset}
          style={{
            marginTop: '1rem',
            padding: '0.75rem 2rem',
            background: '#0284c7',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: '1rem',
          }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}
