'use client';

import React, { useState } from 'react';
import { useI18n } from '@/context/I18nContext';
import { ChevronDown } from 'lucide-react';

const FAQ_DATA = [
  {
    question: 'How do I book a tour?',
    answer:
      'You can book directly through our website by selecting your preferred tour, picking a date, and completing the secure checkout process. Alternatively, you can contact us via WhatsApp for personalized assistance.',
  },
  {
    question: 'What is your cancellation policy?',
    answer:
      'Most of our tours offer free cancellation up to 24 hours before the scheduled start time. Private yacht charters may have different policies which will be clearly stated during booking.',
  },
  {
    question: 'Where is the meeting point?',
    answer:
      'Meeting points vary depending on the tour. After booking, you will receive a confirmation email with a Google Maps link and detailed instructions on how to find your guide or yacht.',
  },
  {
    question: 'Do you offer private tours?',
    answer:
      'Yes! We specialize in private yacht charters and exclusive city tours. You can find these options in our "Private Yachts" category or contact us for a custom itinerary.',
  },
  {
    question: 'Is food included in the cruises?',
    answer:
      'Dinner cruises include a full Turkish meal and shows. Sunset cruises typically include snacks and beverages. Please check the "What\'s Included" section of each tour for specific details.',
  },
];

export default function FAQsPage() {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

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
        <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', fontFamily: 'var(--font-heading)' }}>
          {t('faqs')}
        </h1>
      </section>

      <section
        className="faq-container"
        style={{ maxWidth: 800, margin: '0 auto', padding: '6rem 2rem' }}
      >
        {FAQ_DATA.map((item, i) => (
          <div
            key={i}
            className="faq-item"
            style={{
              marginBottom: '1rem',
              background: 'white',
              borderRadius: 20,
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
              overflow: 'hidden',
            }}
          >
            <div
              className="faq-question"
              onClick={() => setOpenIndex(openIndex === i ? null : i)}
              style={{
                padding: '1.5rem 2rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '1.1rem',
                color: 'var(--secondary)',
              }}
            >
              {item.question}
              <ChevronDown
                size={20}
                style={{
                  transition: 'transform 0.3s',
                  transform: openIndex === i ? 'rotate(180deg)' : 'rotate(0)',
                }}
              />
            </div>
            {openIndex === i && (
              <div
                className="faq-answer"
                style={{ padding: '0 2rem 1.5rem', color: '#666', lineHeight: 1.8 }}
              >
                {item.answer}
              </div>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
