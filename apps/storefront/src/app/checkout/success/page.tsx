'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { CheckCircle, Calendar, ArrowRight } from 'lucide-react';

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}

function SuccessContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const bookingIds = (searchParams.get('bookingIds') || '').split(',').filter(Boolean);

  return (
    <div>
      <section
        className="info-hero"
        style={{
          height: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
          color: 'white',
          marginBottom: '3rem',
        }}
      >
        <div>
          <CheckCircle size={64} style={{ marginBottom: '1rem' }} />
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
              fontFamily: 'var(--font-heading)',
              marginBottom: '1rem',
            }}
          >
            {t('payment_success') || 'Payment Successful!'}
          </h1>
          <p style={{ opacity: 0.9, fontSize: '1.1rem' }}>
            {t('booking_confirmed_desc') ||
              'Your booking has been confirmed. Thank you for choosing Sealand Trip!'}
          </p>
        </div>
      </section>

      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '0 1.5rem 4rem' }}>
        <div
          style={{
            background: 'white',
            borderRadius: '24px',
            padding: '2.5rem',
            border: '1px solid #eef2f6',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            textAlign: 'center',
          }}
        >
          <p
            style={{ color: '#475569', fontSize: '1rem', lineHeight: 1.7, marginBottom: '1.5rem' }}
          >
            {t('confirmation_email_sent') ||
              'A confirmation email has been sent to your email address with the booking details.'}
          </p>

          {bookingIds.length > 0 && (
            <div
              style={{
                background: '#f0fdf4',
                borderRadius: '12px',
                padding: '1rem 1.5rem',
                marginBottom: '2rem',
                border: '1px solid #bbf7d0',
              }}
            >
              <p style={{ color: '#166534', fontSize: '0.9rem', fontWeight: 600 }}>
                {bookingIds.length} {bookingIds.length === 1 ? 'booking' : 'bookings'} confirmed
              </p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/profile?tab=bookings"
              className="bg-primary hover:bg-primary/90 inline-flex items-center gap-2 rounded-[14px] px-6 py-3.5 font-semibold text-white no-underline transition-colors"
            >
              <Calendar size={18} /> {t('view_bookings') || 'View My Bookings'}
            </Link>
            <Link
              href="/tours"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.9rem 1.5rem',
                borderRadius: '14px',
                textDecoration: 'none',
                fontWeight: 600,
                color: 'var(--primary)',
                border: '2px solid var(--primary)',
                background: 'white',
              }}
            >
              {t('explore_more') || 'Explore More Tours'} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
