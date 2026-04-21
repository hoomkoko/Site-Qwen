'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { XCircle, RefreshCw, ArrowLeft } from 'lucide-react';

export default function CheckoutFailurePage() {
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
      <FailureContent />
    </Suspense>
  );
}

function FailureContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason') || 'unknown';

  const reasonMessages: Record<string, string> = {
    no_token: 'Payment session expired. Please try again.',
    payment_failed: 'Payment could not be processed. Please check your card details.',
    server_error: 'A server error occurred. Please try again later.',
    unknown: 'An unexpected error occurred during payment.',
  };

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
          background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
          color: 'white',
          marginBottom: '3rem',
        }}
      >
        <div>
          <XCircle size={64} style={{ marginBottom: '1rem' }} />
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
              fontFamily: 'var(--font-heading)',
              marginBottom: '1rem',
            }}
          >
            {t('payment_failed') || 'Payment Failed'}
          </h1>
          <p style={{ opacity: 0.9, fontSize: '1.1rem' }}>
            {t('payment_failed_desc') || 'Your payment could not be processed'}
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
          <div
            style={{
              background: '#fef2f2',
              borderRadius: '12px',
              padding: '1rem 1.5rem',
              marginBottom: '2rem',
              border: '1px solid #fecaca',
            }}
          >
            <p style={{ color: '#991b1b', fontSize: '0.95rem' }}>
              {reasonMessages[reason] || reasonMessages.unknown}
            </p>
          </div>

          <p
            style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}
          >
            {t('payment_retry_message') ||
              'No charges have been made to your account. You can try again or contact our support team for assistance.'}
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/checkout"
              className="bg-primary hover:bg-primary/90 inline-flex items-center gap-2 rounded-[14px] px-6 py-3.5 font-semibold text-white no-underline transition-colors"
            >
              <RefreshCw size={18} /> {t('try_again') || 'Try Again'}
            </Link>
            <Link
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.9rem 1.5rem',
                borderRadius: '14px',
                textDecoration: 'none',
                fontWeight: 600,
                color: '#64748b',
                border: '2px solid #e2e8f0',
                background: 'white',
              }}
            >
              <ArrowLeft size={18} /> {t('back_to_home') || 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
