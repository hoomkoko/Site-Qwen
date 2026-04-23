'use client';

import React from 'react';
import { useI18n } from '@/context/I18nContext';

export default function TermsPage() {
  const { t } = useI18n();

  return (
    <>
      <style jsx>{`
        .info-content {
          padding: 4rem 2rem;
          max-width: 900px;
          margin: 0 auto;
          background: white;
          border-radius: 20px;
          margin-bottom: 5rem;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.05);
        }
        .terms-section {
          margin-bottom: 3rem;
        }
        .terms-section h2 {
          font-family: var(--font-heading);
          font-size: 2rem;
          color: var(--secondary);
          margin-bottom: 1.5rem;
          border-bottom: 2px solid rgba(0, 0, 0, 0.05);
          padding-bottom: 0.5rem;
        }
        .terms-section h3 {
          font-size: 1.25rem;
          color: #334155;
          margin-bottom: 1rem;
          margin-top: 2rem;
        }
        .terms-section p,
        .terms-section ul {
          font-size: 1.05rem;
          line-height: 1.8;
          color: #475569;
          margin-bottom: 1rem;
        }
        .terms-section ul {
          list-style-position: inside;
          margin-left: 1rem;
        }
        .terms-section li {
          margin-bottom: 0.5rem;
        }
      `}</style>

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
          marginBottom: '3rem',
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
            {t('Terms and Conditions') || 'Terms and Conditions'}
          </h1>
          <p style={{ opacity: 0.8, fontSize: '1.2rem' }}>
            {t("Read SeaLand Trip's policies and user agreements.")}
          </p>
        </div>
      </section>

      <main className="info-content">
        <div className="terms-section">
          <h2>General Agreement</h2>
          <h3>Acceptance of Terms</h3>
          <p>
            By booking with SEALAND TRIP, you confirm your understanding and acceptance of these
            terms on behalf of yourself and all party members.
          </p>

          <h3>Contract Formation</h3>
          <p>
            A contract between you and SEALAND TRIP is formed when a confirmation invoice is issued,
            and a deposit is received. The terms are governed by Turkish Tourism Laws and the EU
            Directive 90/314 on package travel.
          </p>

          <h3>Booking Process & Information Accuracy</h3>
          <p>
            Bookings may be made directly with us or through a travel agent. To avoid additional
            charges, provide accurate personal details (e.g., name and birthdate) matching your
            identification when booking. We reserve the right to decline any booking without
            explanation.
          </p>
        </div>

        <div className="terms-section">
          <h2>Deposit and Payment Terms</h2>
          <p>
            A 30% non-refundable deposit is required at booking confirmation. Exceptions apply only
            if SEALAND TRIP cancels your tour, or if you cancel within 72 hours of booking (subject
            to bank fees).
          </p>

          <h3>Payments and Invoicing</h3>
          <ul>
            <li>All invoices are issued in EURO (€).</li>
            <li>30% non-refundable deposit at confirmation.</li>
            <li>Final balance due 60 days before departure.</li>
            <li>
              Payments can be made via credit card (MasterCard, Visa, American Express) or bank
              transfer. An American Express transaction incurs a 5% processing fee.
            </li>
          </ul>
        </div>

        <div className="terms-section">
          <h2>Cancellations and Modifications</h2>
          <h3>Cancellation by You</h3>
          <p>
            Cancellations must be submitted in writing. Written cancellations will be acknowledged
            within 48 hours. Cancellation penalties apply as follows:
          </p>
          <ul>
            <li>More than 60 days before departure: 30% deposit forfeited.</li>
            <li>60-46 days prior: 50% penalty.</li>
            <li>45-31 days prior: 75% penalty.</li>
            <li>30 days or less: 100% penalty.</li>
          </ul>

          <h3>Cancellation or Changes by Us</h3>
          <p>
            We strive to avoid material modifications or cancellations unless compelled by
            circumstances beyond our control. However, we reserve the right to change or cancel any
            tour, accommodation, or arrangement at any time before the tour begins. In cases of
            force majeure, SEALAND TRIP reserves the right to cancel the trip, and all payments made
            will be refunded.
          </p>
        </div>

        <div className="terms-section">
          <h2>Liability & Final Provisions</h2>
          <p>
            SEALAND TRIP is not responsible for losses arising from cancellations due to force
            majeure, including but not limited to natural disasters, political instability, or
            public health emergencies. We strongly recommend comprehensive travel insurance covering
            medical, repatriation, personal injury, liability, and death expenses.
          </p>
        </div>
      </main>
    </>
  );
}
