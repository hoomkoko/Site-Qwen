'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { newsletterApi } from '@/lib/api-client';
import { Facebook, Instagram, Phone, Youtube, Music2, Send } from 'lucide-react';

export default function Footer() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [subMsg, setSubMsg] = useState('');
  const [subSuccess, setSubSuccess] = useState(false);

  const handleNewsletter = async () => {
    if (!email) return;
    try {
      await newsletterApi.subscribe(email);
      setSubMsg(t('newsletter_thanks') || 'Thank you for subscribing!');
      setSubSuccess(true);
      setEmail('');
    } catch {
      setSubMsg('Already subscribed');
      setSubSuccess(false);
    }
    setTimeout(() => setSubMsg(''), 3000);
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleNewsletter();
  };

  const discoverLinks = [
    { label: 'Experiences', href: '/tours' },
    { label: 'Destinations', href: '/destinations' },
    { label: 'Collections', href: '/collections' },
    { label: 'Plan your trip', href: '/packages' },
  ];

  const supportLinks = [
    { label: 'FAQ', href: '/faqs' },
    { label: 'Contact', href: '/contact' },
    { label: 'Cancellation Policy', href: '/policies' },
    { label: 'My bookings', href: '/profile?tab=bookings' },
  ];

  const companyLinks = [
    { label: 'About', href: '/about' },
    { label: 'Travel Guides', href: '/blog' },
    { label: 'Affiliate Program', href: '/contact' },
    { label: 'Partner Websites', href: 'partners' },
  ];

  const legalLinks = [
    { label: 'Terms and Conditions', href: '/terms' },
    { label: 'Privacy Policy', href: '/policies' },
    { label: 'Cookie Policy', href: '/policies' },
    { label: 'Returns and Refunds', href: '/policies' },
  ];

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">

          {/* ── Brand column: social + address ── */}
          <div className="footer-col brand-col">
            <div className="footer-social-block">
              <h4 className="footer-heading">{t('social media')}</h4>
              <div className="footer-social-icons">
                <a href="https://www.facebook.com/sealandtriptursab/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={20} /></a>
                <a href="https://www.instagram.com/sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={20} /></a>
                <a href="https://wa.me/905527419093" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Phone size={20} /></a>
                <a href="https://www.youtube.com/@SealandTrip" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube size={20} /></a>
                <a href="https://www.tiktok.com/@sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Music2 size={20} /></a>
              </div>
            </div>
            <div className="footer-address-block">
              <h4 className="footer-heading">{t('address')}</h4>
              <p>Hobyar, Ankara Caddesi, Cağaloğlu Ykş.<br />NO: 19/A, 34112 İstanbul - Turkey</p>
            </div>
          </div>

          <nav className="footer-col" aria-label="Discover footer navigation">
            <h4 className="footer-heading">Discover</h4>
            <ul className="footer-links">
              {discoverLinks.map((item) => (
                <li key={item.label}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Support footer navigation">
            <h4 className="footer-heading">Support</h4>
            <ul className="footer-links">
              {supportLinks.map((item) => (
                <li key={item.label}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Company footer navigation">
            <h4 className="footer-heading">Company</h4>
            <ul className="footer-links">
              {companyLinks.filter((item) => item.href !== 'partners').map((item) => (
                <li key={item.label}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Legal footer navigation">
            <h4 className="footer-heading">Legal</h4>
            <ul className="footer-links">
              {legalLinks.map((item) => (
                <li key={item.label}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>

          {/* ── Newsletter ── */}
          <div className="footer-col footer-newsletter-col">
            <h4 className="footer-heading">{t('newsletter') || 'Newsletter'}</h4>
            <p className="footer-newsletter-desc">
              {t('newsletter_sub') || 'Get exclusive deals and travel tips straight to your inbox.'}
            </p>
            <div className="footer-newsletter-form">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={handleEmailKeyDown}
                placeholder={t('email_placeholder') || 'your@email.com'}
                className="footer-newsletter-input"
                aria-label="Newsletter email"
              />
              <button
                className="footer-newsletter-btn"
                onClick={handleNewsletter}
                aria-label="Subscribe"
              >
                <Send size={16} />
              </button>
            </div>
            {subMsg && (
              <p className={`footer-newsletter-msg${subSuccess ? ' success' : ' error'}`}>
                {subMsg}
              </p>
            )}

            <div className="footer-partners">
              <span className="footer-heading">Partner Websites</span>
              <div className="footer-partners__links">
                <a href="https://www.tripadvisor.com/Attraction_Review-g293974-d23335315-Reviews-SeaLand_Trip-Istanbul.html" target="_blank" rel="noopener noreferrer">TripAdvisor</a>
                <a href="https://www.getyourguide.com/sea-land-travel-agency-s259500/" target="_blank" rel="noopener noreferrer">GetYourGuide</a>
                <a href="https://getexperience.com/experiences/3741?date=2026/03/16" target="_blank" rel="noopener noreferrer">GetExperience.com</a>
                <a href="https://alle.travel/en/istanbul/activities/43154-sightseeing-cruise-with-audio-guide-tea?event_date=2026-03-15&option_id=43154&event_id=35500041&ticket_id_2433=1" target="_blank" rel="noopener noreferrer">Alle.Travel</a>
              </div>
            </div>
          </div>

        </div>

        {/* ── Bottom bar ── */}
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} SeaLand Trip. {t('rights_reserved')}</p>
          <Image src="/logolar/tursab.png" alt="TURSAB" width={120} height={50} style={{ objectFit: 'contain' }} />
          <Image src="/logolar/iyzico_logo.png" alt="Iyzico Secure Payment" width={240} height={25} style={{ maxWidth: '100%', height: 'auto' }} />
        </div>
      </div>
    </footer>
  );
}
