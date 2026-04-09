'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { newsletterApi } from '@/lib/api-client';
import { Facebook, Instagram, Phone, Youtube, Music2, Send } from 'lucide-react';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { DEFAULT_WHATSAPP } from '@/lib/constants';

export default function Footer() {
  const { t } = useI18n();
  const siteSettings = useSiteSettings();
  const waNumber = siteSettings.whatsapp_number || DEFAULT_WHATSAPP;
  const companyAddress =
    siteSettings.company_address ||
    'Hobyar, Ankara Caddesi, Cağaloğlu Ykş.\nNO: 19/A, 34112 İstanbul - Turkey';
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

  return (
    <footer className="footer site-footer">
      <div className="site-footer-inner container">
        <div className="footer-grid">
          {/* ── Brand column: social + address ── */}
          <div className="footer-col brand-col">
            <div className="footer-social-block">
              <h4 className="footer-heading">{t('social media')}</h4>
              <div className="footer-social-icons">
                <a
                  href="https://www.facebook.com/sealandtriptursab/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <Facebook size={20} />
                </a>
                <a
                  href="https://www.instagram.com/sealandtrip"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <Instagram size={20} />
                </a>
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                >
                  <Phone size={20} />
                </a>
                <a
                  href="https://www.youtube.com/@SealandTrip"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                >
                  <Youtube size={20} />
                </a>
                <a
                  href="https://www.tiktok.com/@sealandtrip"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                >
                  <Music2 size={20} />
                </a>
              </div>
            </div>
            <div className="footer-address-block">
              <h4 className="footer-heading">{t('address')}</h4>
              <p>
                {companyAddress.split('\n').map((line, i) => (
                  <span key={i}>
                    {line}
                    {i === 0 && <br />}
                  </span>
                ))}
              </p>
            </div>
          </div>

          {/* ── Partner websites ── */}
          <div className="footer-col">
            <h4 className="footer-heading">{t('partner websites')}</h4>
            <ul className="footer-links">
              <li>
                <Link href="https://www.tripadvisor.com/Attraction_Review-g293974-d23335315-Reviews-SeaLand_Trip-Istanbul.html">
                  {t('TripAdvisor')}
                </Link>
              </li>
              <li>
                <Link href="https://www.getyourguide.com/sea-land-travel-agency-s259500/">
                  {t('GetYourGuide')}
                </Link>
              </li>
              <li>
                <Link href="https://getexperience.com/experiences/3741?date=2026/03/16">
                  {t('GetExperience.com')}
                </Link>
              </li>
              <li>
                <Link href="https://alle.travel/en/istanbul/activities/43154-sightseeing-cruise-with-audio-guide-tea?event_date=2026-03-15&option_id=43154&event_id=35500041&ticket_id_2433=1">
                  {t('Alle.Travel')}
                </Link>
              </li>
            </ul>
          </div>

          {/* ── More info ── */}
          <div className="footer-col">
            <h4 className="footer-heading">{t('more info')}</h4>
            <ul className="footer-links">
              <li>
                <Link href="/about">{t('about_us')}</Link>
              </li>
              <li>
                <Link href="/contact">{t('contact_us')}</Link>
              </li>
              <li>
                <Link href="/blog">{t('blog')}</Link>
              </li>
              <li>
                <Link href="/faqs">{t('faqs')}</Link>
              </li>
            </ul>
          </div>

          {/* ── Quick links ── */}
          <div className="footer-col">
            <h4 className="footer-heading">{t('quick links')}</h4>
            <ul className="footer-links">
              <li>
                <Link href="/policies">{t('Privacy Policy')}</Link>
              </li>
              <li>
                <Link href="/terms">{t('Terms and Conditions')}</Link>
              </li>
              <li>
                <Link href="/policies">{t('Returns and Refunds')}</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('footer_start_planning')}</h4>
            <ul className="footer-links">
              <li>
                <Link href="/tours?sort=rating">{t('footer_top_rated')}</Link>
              </li>
              <li>
                <Link href="/tours?category=Private%20Yachts">{t('footer_private_yachts')}</Link>
              </li>
              <li>
                <Link href="/tours?q=sunset">{t('footer_sunset_cruises')}</Link>
              </li>
              <li>
                <Link href="/tours">{t('footer_search_all')}</Link>
              </li>
            </ul>
          </div>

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
                onChange={(e) => setEmail(e.target.value)}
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
              <p className={`footer-newsletter-msg${subSuccess ? 'success' : 'error'}`}>{subMsg}</p>
            )}
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} SeaLand Trip. {t('rights_reserved')}
          </p>
          <Image
            src="/logolar/tursab.png"
            alt="TURSAB"
            width={120}
            height={50}
            style={{ objectFit: 'contain' }}
          />
          <Image
            src="/logolar/iyzico_logo.png"
            alt="Iyzico Secure Payment"
            width={240}
            height={25}
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>
      </div>
    </footer>
  );
}
