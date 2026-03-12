'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { State } from '@/lib/state';
import { Facebook, Instagram, Phone, Youtube, Music2, ArrowRight } from 'lucide-react';

export default function Footer() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [subMsg, setSubMsg] = useState('');

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    const result = State.subscribeNewsletter(email);
    if (result.success) {
      setSubMsg(t('newsletter_thanks') || 'Thank you for subscribing!');
      setEmail('');
    } else {
      setSubMsg(result.message || 'Already subscribed');
    }
    setTimeout(() => setSubMsg(''), 3000);
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col brand-col">
            <Image src="/images/SealandLogo.png" alt="SeaLand Trip Logo" className="footer-logo" width={160} height={40} />
            <p className="footer-desc">{t('footer_desc')}</p>
            <div className="social-links">
              <a href="https://www.facebook.com/sealandtriptursab/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={20} /></a>
              <a href="https://www.instagram.com/sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={20} /></a>
              <a href="https://wa.me/905527419093" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Phone size={20} /></a>
              <a href="https://www.youtube.com/@SealandTrip" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube size={20} /></a>
              <a href="https://www.tiktok.com/@sealandtrip" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Music2 size={20} /></a>
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('support')}</h4>
            <ul className="footer-links">
              <li><Link href="/about">{t('contact_us')}</Link></li>
              <li><Link href="/faqs">{t('faqs')}</Link></li>
              <li><Link href="/policies">{t('refund')}</Link></li>
              <li><Link href="/policies">{t('privacy')}</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('company')}</h4>
            <ul className="footer-links">
              <li><Link href="/about">{t('about_us')}</Link></li>
              <li><Link href="/blog">{t('blog')}</Link></li>
              <li><Link href="/about">{t('careers')}</Link></li>
              <li><Link href="/about">{t('partners')}</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">{t('newsletter_title')}</h4>
            <p className="newsletter-desc">{t('newsletter_desc')}</p>
            <form className="newsletter-form" onSubmit={handleNewsletter}>
              <input type="email" placeholder={t('email_placeholder')} value={email} onChange={(e) => setEmail(e.target.value)} required />
              <button type="submit" className="btn btn-primary">{t('join')}</button>
            </form>
            {subMsg && <p style={{ fontSize: '0.85rem', color: 'var(--primary)', marginTop: '0.5rem' }}>{subMsg}</p>}
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} SeaLand Trip. {t('rights_reserved')}</p>
          <div className="footer-certs">
            <Image src="/images/tursab.png" alt="TURSAB" width={60} height={40} style={{ objectFit: 'contain' }} />
          </div>
        </div>
      </div>
    </footer>
  );
}
