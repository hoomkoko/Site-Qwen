'use client';

import Link from 'next/link';

export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Ödeme sayfası yüklenirken bir hata oluştu. Ödemeniz alınmadı.'
      : error.message || 'Ödeme sayfası yüklenirken bir hata oluştu. Ödemeniz alınmadı.';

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
          Ödeme işlemi başarısız
        </h2>
        <p style={{ color: '#64748b', marginBottom: '1rem' }}>{message}</p>
        {error.digest && (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Hata Kodu: {error.digest}</p>
        )}
        <div
          style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}
        >
          <button
            onClick={reset}
            style={{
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
          <Link
            href="/tours"
            style={{
              padding: '0.75rem 2rem',
              background: 'white',
              color: '#5945ae',
              border: '1px solid #5945ae',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: '1rem',
              textDecoration: 'none',
            }}
          >
            Turlara dön
          </Link>
        </div>
      </div>
    </div>
  );
}
