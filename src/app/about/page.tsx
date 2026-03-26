export const dynamic = "force-dynamic";
'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';

export default function AboutPage() {
  const { t } = useI18n();

  return (
    <>
      <style jsx>{`
        .info-hero {
          height: 50vh;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          background: linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.5)), url('/images/1.jpg') center/cover;
          color: white;
          position: relative;
        }
        .info-hero h1 {
          font-size: 4rem;
          font-family: 'Playfair Display', serif;
          letter-spacing: -1px;
        }
        .info-content { padding: 8rem 0; max-width: 1000px; margin: 0 auto; }
        .info-section { margin-bottom: 10rem; }
        .info-section h2 {
          font-family: 'Playfair Display', serif;
          font-size: 3.5rem;
          color: var(--secondary);
          margin-bottom: 2.5rem;
          text-align: left;
          position: relative;
        }
        .info-section h2::after {
          content: '';
          position: absolute;
          left: 0;
          bottom: -10px;
          width: 60px;
          height: 4px;
          background: var(--primary-grad);
          border-radius: 2px;
        }
        .info-section p {
          font-size: 1.2rem;
          line-height: 2;
          color: #4b5563;
          margin-bottom: 2rem;
        }
        .partner-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
          text-decoration: none;
          color: var(--secondary);
          transition: transform 0.3s ease, filter 0.3s ease, opacity 0.3s ease;
          filter: grayscale(100%);
          opacity: 0.6;
        }
        .partner-card:hover {
          filter: grayscale(0%);
          opacity: 1;
          transform: translateY(-5px);
        }
        .partner-name {
          font-size: 1.5rem;
          font-weight: bold;
          color: #64748b; /* Sleek slate gray */
          transition: color 0.3s ease;
        }
        .partner-card:hover .partner-name {
          color: var(--primary);
        }
      `}</style>

      <section className="info-hero">
        <div className="container">
          <h1>{t('about_us')}</h1>
        </div>
      </section>

      <section className="info-content container">
        <div className="info-section">
          <h2>{t('about_badge')}</h2>
          <p>SeaLand Trip was founded with a simple vision: to showcase the unparalleled beauty of Istanbul from its most magnificent vantage point—the Bosphorus. For over a decade, we have been providing premium yacht charter services and curated tours that blend luxury with authentic Turkish hospitality.</p>
          <p>As a TURSAB authorized agency, we take pride in our professionalism, safety standards, and the deep local knowledge our guides bring to every journey. Whether it&apos;s a romantic sunset cruise, a lively dinner show, or a private celebration, we ensure every detail is perfect.</p>
        </div>

        <div id="careers" className="info-section">
          <h2>{t('careers')}</h2>
          <p>Are you passionate about travel, hospitality, and the sea? We&apos;re always looking for talented individuals to join our crew, from experienced captains and guides to digital marketing experts.</p>
          <p style={{ textAlign: 'center', marginTop: '2rem', color: '#000' }}>Send your CV to <strong style={{ color: '#000' }}>info@sealandturkey.com</strong> and let&apos;s create unforgettable memories together.</p>
        </div>

        <div id="partners" className="info-section">
          <h2>{t('partners')}</h2>
          <p>We collaborate with the world&apos;s leading travel platforms and local hospitality experts to provide a seamless experience for our guests.</p>
          <div style={{ display: 'flex', gap: '3rem', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginTop: '3rem' }}>
            <Link href="https://www.tripadvisor.com/Attraction_Review-g293974-d23335315-Reviews-SeaLand_Trip-Istanbul.html" target="_blank" rel="noopener noreferrer" className="partner-card">
              <span className="partner-name">TripAdvisor</span>
            </Link>
            
            <Link href="https://www.getyourguide.com/sea-land-travel-agency-s259500/" target="_blank" rel="noopener noreferrer" className="partner-card">
              <span className="partner-name">GetYourGuide</span>
            </Link>
            
            <Link href="https://getexperience.com/experiences/3741?date=2026/03/16" target="_blank" rel="noopener noreferrer" className="partner-card">
              <span className="partner-name">GetExperience.com</span>
            </Link>
            
            <Link href="https://alle.travel/en/istanbul/activities/43154-sightseeing-cruise-with-audio-guide-tea?event_date=2026-03-15&option_id=43154&event_id=35500041&ticket_id_2433=1" target="_blank" rel="noopener noreferrer" className="partner-card">
              <span className="partner-name">Alle.Travel</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
