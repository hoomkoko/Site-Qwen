'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { SearchX } from 'lucide-react';

export default function ActivitiesPage() {
  const { t } = useI18n();

  return (
    <>
      <section
        className="info-hero"
        style={{
          height: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
          color: 'white',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
              fontFamily: 'var(--font-heading)',
              marginBottom: '1rem',
            }}
          >
            {t('mega_activities')}
          </h1>
          <p style={{ opacity: 0.8 }}>Discover the best activities for your trip.</p>
        </div>
      </section>

      <section className="container" style={{ padding: '4rem 0' }}>
        <div
          style={{
            textAlign: 'center',
            padding: '5rem 2rem',
            background: '#fafafa',
            borderRadius: 30,
            border: '2px dashed #eee',
          }}
        >
          <SearchX
            size={48}
            style={{ color: '#ccc', marginBottom: '1rem', display: 'inline-block' }}
          />
          <h3 style={{ color: 'var(--secondary)', marginBottom: '1rem' }}>Coming Soon</h3>
          <p style={{ color: '#666', marginBottom: '2rem' }}>
            We are working on bringing you top quality activities.
          </p>
          <Link
            href="/tours"
            className="bg-primary hover:bg-primary/90 inline-flex rounded-full px-8 py-3 font-semibold text-white no-underline transition-colors"
          >
            Explore Tours Instead
          </Link>
        </div>
      </section>
    </>
  );
}
