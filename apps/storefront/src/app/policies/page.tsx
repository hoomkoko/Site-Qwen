'use client';

import React from 'react';
import { useI18n } from '@/context/I18nContext';

export default function PoliciesPage() {
  const { t } = useI18n();

  return (
    <>
      <section
        className="info-hero"
        style={{
          height: '50vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
          color: 'white',
        }}
      >
        <h1 style={{ fontSize: '3rem', fontFamily: 'var(--font-heading)' }}>
          Privacy &amp; Refund Policies
        </h1>
      </section>

      <article
        className="policy-container"
        style={{ maxWidth: 900, margin: '0 auto', padding: '6rem 2rem' }}
      >
        <section id="refund-policy" className="policy-section" style={{ marginBottom: '6rem' }}>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '2.5rem',
              color: 'var(--secondary)',
              marginBottom: '2rem',
            }}
          >
            {t('refund')}
          </h2>
          <p style={{ color: '#4b5563', lineHeight: 2, marginBottom: '1.5rem' }}>
            At SeaLand Trip, we strive to provide the best possible experience. However, we
            understand that plans can change.
          </p>
          <ul style={{ color: '#4b5563', lineHeight: 2.2, paddingLeft: '1.5rem' }}>
            <li>
              <strong>Full Refund:</strong> Cancellations made at least 24 hours before the tour
              start time are eligible for a 100% refund.
            </li>
            <li>
              <strong>Late Cancellations:</strong> Cancellations made less than 24 hours before the
              start time are non-refundable.
            </li>
            <li>
              <strong>No-Shows:</strong> If you do not arrive at the designated meeting point at the
              scheduled time, no refund will be issued.
            </li>
            <li>
              <strong>Weather conditions:</strong> In the event of extreme weather that prevents
              safe sailing, we will offer an alternative date or a full refund.
            </li>
          </ul>
        </section>

        <section id="privacy-policy" className="policy-section">
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '2.5rem',
              color: 'var(--secondary)',
              marginBottom: '2rem',
            }}
          >
            {t('privacy')}
          </h2>
          <p style={{ color: '#4b5563', lineHeight: 2, marginBottom: '1.5rem' }}>
            Your privacy is important to us. We only collect the information necessary to provide
            you with our services.
          </p>
          <p style={{ color: '#4b5563', lineHeight: 2, marginBottom: '1.5rem' }}>
            <strong>Information Collection:</strong> We collect your name, email, and phone number
            when you make a booking to communicate tour details and send confirmation.
          </p>
          <p style={{ color: '#4b5563', lineHeight: 2, marginBottom: '1.5rem' }}>
            <strong>Data Security:</strong> We use industry-standard SSL encryption to protect your
            personal and payment data during transactions.
          </p>
          <p style={{ color: '#4b5563', lineHeight: 2 }}>
            <strong>Third Parties:</strong> We do not sell or share your personal information with
            third parties for marketing purposes. Your data is only shared with essential partners
            (like payment processors) to complete your booking.
          </p>
        </section>
      </article>
    </>
  );
}
