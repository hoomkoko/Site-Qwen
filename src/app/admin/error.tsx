'use client';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: '2rem' }}>
      <div style={{ textAlign: 'center', maxWidth: 600 }}>
        <h2 style={{ fontSize: '1.5rem', color: '#1e293b', marginBottom: '1rem' }}>Admin paneli hatası</h2>
        <p style={{ color: '#64748b', marginBottom: '1rem' }}>
          {error.message || 'Admin paneli yüklenirken bir sorun oluştu.'}
        </p>
        {error.digest && (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Hata Kodu: {error.digest}</p>
        )}
        <button
          onClick={reset}
          style={{ marginTop: '1rem', padding: '0.75rem 2rem', background: '#dc2626', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '1rem' }}
        >
          Tekrar dene
        </button>
      </div>
    </div>
  );
}
