'use client';
export const dynamic = "force-dynamic";

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { SearchX } from 'lucide-react';

export default function RentalCarsPage() {
  const { t } = useI18n();

  return (
    <>
      <section className="info-hero" style={{
        height: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)', color: 'white',
      }}>
        <div>
          <h1 style={{ fontSize: '3.5rem', fontFamily: "'Playfair Display', serif", marginBottom: '1rem' }}>{t('mega_rental_cars')}</h1>
          <p style={{ opacity: 0.8 }}>Premium fleets for your journey.</p>
        </div>
      </section>

      <section className="container" style={{ padding: '4rem 0' }}>
        <div style={{ textAlign: 'center', padding: '5rem 2rem', background: '#fafafa', borderRadius: 30, border: '2px dashed #eee' }}>
          <SearchX size={48} style={{ color: '#ccc', marginBottom: '1rem', display: 'inline-block' }} />
          <h3 style={{ color: 'var(--secondary)', marginBottom: '1rem' }}>Coming Soon</h3>
          <p style={{ color: '#666', marginBottom: '2rem' }}>Car rental integration is under development.</p>
          <Link href="/tours" className="btn btn-primary" style={{ padding: '0.8rem 2rem', textDecoration: 'none' }}>
            Explore Tours Instead
          </Link>
        </div>
      </section>
    </>
  );
}
