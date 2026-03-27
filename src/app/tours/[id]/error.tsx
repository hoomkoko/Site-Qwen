'use client';

import Link from 'next/link';

export default function TourDetailError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--secondary)' }}>Something went wrong</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>We couldn&apos;t load this tour. Please try again.</p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button onClick={reset} className="btn btn-primary" style={{ cursor: 'pointer' }}>
          Try Again
        </button>
        <Link href="/tours" className="btn btn-secondary">
          Browse All Tours
        </Link>
      </div>
    </div>
  );
}
