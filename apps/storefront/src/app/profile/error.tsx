'use client';

export default function ProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Profil bilgilerinizi getirirken bir hata oluştu.'
      : error.message || 'Profil bilgilerinizi getirirken bir hata oluştu.';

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
          Profil yüklenemedi
        </h2>
        <p style={{ color: '#64748b', marginBottom: '1rem' }}>{message}</p>
        {error.digest && (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Hata Kodu: {error.digest}</p>
        )}
        <button
          onClick={reset}
          style={{
            marginTop: '1rem',
            padding: '0.75rem 2rem',
            background: '#5945ae',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: '1rem',
          }}
        >
          Tekrar dene
        </button>
      </div>
    </div>
  );
}
