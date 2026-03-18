'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { newsletterApi } from '@/lib/api-client';
import { Facebook, Instagram, Phone, Youtube, Music2, ArrowRight } from 'lucide-react';

export default function Footer() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [subMsg, setSubMsg] = useState('');

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await newsletterApi.subscribe(email);
      setSubMsg(t('newsletter_thanks') || 'Thank you for subscribing!');
      setEmail('');
    } catch {
      setSubMsg('Already subscribed');
    }
    setTimeout(() => setSubMsg(''), 3000);
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col brand-col">
            <div className="social-links">
              <h4 className="footer-heading">{t('social media')}</h4>
              <a href="https://www.facebook.com/sealandtriptursab/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={30} /></a>
              <a href="https://www.instagram.com/sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={30} /></a>
              <a href="https://wa.me/905527419093" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Phone size={30} /></a>
              <a href="https://www.youtube.com/@SealandTrip" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube size={30} /></a>
              <a href="https://www.tiktok.com/@sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Music2 size={30} /></a>
            </div>
            <div className="footer-address" style={{ marginTop: '2rem', color: '#c0c8d4ff', fontSize: '0.9rem', lineHeight: '1.5' }}>
              <h4 className="footer-heading">{t('address')}</h4>
              Hobyar, Ankara Caddesi, Cağaloğlu Ykş.<br />
              NO: 19/A, 34112 İstanbul - Turkey
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('partner websites')}</h4>
            <ul className="footer-links">
              <li><Link href="https://www.tripadvisor.com/Attraction_Review-g293974-d23335315-Reviews-SeaLand_Trip-Istanbul.html">{t('TripAdvisor')}</Link></li>
              <li><Link href="https://www.getyourguide.com/sea-land-travel-agency-s259500/">{t('GetYourGuide')}</Link></li>
              <li><Link href="https://getexperience.com/experiences/3741?date=2026/03/16">{t('GetExperience.com')}</Link></li>
              <li><Link href="https://alle.travel/en/istanbul/activities/43154-sightseeing-cruise-with-audio-guide-tea?event_date=2026-03-15&option_id=43154&event_id=35500041&ticket_id_2433=1">{t('Alle.Travel')}</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('more info')}</h4>
            <ul className="footer-links">
              <li><Link href="/about">{t('about_us')}</Link></li>
              <li><Link href="/contact">{t('contact_us')}</Link></li>
              <li><Link href="/blog">{t('blog')}</Link></li>
              <li><Link href="/faqs">{t('faqs')}</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('quick links')}</h4>
            <ul className="footer-links">
              <li><Link href="/policies">{t('Privacy Policy')}</Link></li>
              <li><Link href="/terms">{t('Terms and Conditions')}</Link></li>
              <li><Link href="/policies">{t('Returns and Refunds')}</Link></li>
            </ul>
          </div>

        </div>

        <div className="footer-bottom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', marginTop: '1rem' }}>
          <p>© {new Date().getFullYear()} SeaLand Trip. {t('rights_reserved')}</p>
          <Image src="/logolar/tursab.png" alt="TURSAB" width={120} height={50} style={{ objectFit: 'contain' }} />        
          <Image src="/logolar/iyzico_logo.png" alt="Iyzico Secure Payment" width={380} height={25} />
        </div>
      </div>
    </footer>
  );
}
