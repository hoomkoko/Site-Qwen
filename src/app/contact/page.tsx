'use client';

import React, { useState, useRef, useCallback } from 'react';
import dynamicImport from 'next/dynamic';
import { useI18n } from '@/context/I18nContext';
import { contactApi } from '@/lib/api-client';
import { MapPin, Phone, Mail, Clock, ArrowRight, MessageCircle } from 'lucide-react';

type HCaptchaHandle = {
  resetCaptcha: () => void;
};

type HCaptchaProps = {
  sitekey: string;
  onVerify: (token: string) => void;
  onExpire: () => void;
};

const HCaptcha = dynamicImport<HCaptchaProps & React.RefAttributes<HCaptchaHandle>>(
  () =>
    import('@hcaptcha/react-hcaptcha').then(
      (mod) =>
        mod.default as unknown as React.ComponentType<
          HCaptchaProps & React.RefAttributes<HCaptchaHandle>
        >
    ),
  { ssr: false }
);
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

export default function ContactPage() {
  const { t } = useI18n();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<HCaptchaHandle | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const onCaptchaVerify = useCallback((token: string) => setCaptchaToken(token), []);
  const onCaptchaExpire = useCallback(() => setCaptchaToken(null), []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    setMessage(null);

    const form = new FormData(e.currentTarget);
    try {
      await contactApi.send({
        name: form.get('name') as string,
        email: form.get('email') as string,
        phone: (form.get('phone') as string) || undefined,
        subject: 'Contact Form',
        message: form.get('message') as string,
        captchaToken: captchaToken || undefined,
      });
      setMessage({ type: 'success', text: 'Message sent successfully!' });
      formRef.current?.reset();
      setCaptchaToken(null);
      captchaRef.current?.resetCaptcha();
    } catch {
      setMessage({ type: 'error', text: 'Failed to send message. Please try again.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <style jsx>{`
        .contact-layout {
          display: flex;
          gap: 3rem;
          max-width: 1200px;
          margin: 0 auto 5rem;
          padding: 0 2rem;
          align-items: flex-start;
        }
        @media (max-width: 900px) {
          .contact-layout {
            flex-direction: column;
          }
        }
        .contact-side {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          min-width: 320px;
        }
        .contact-card {
          background: white;
          padding: 2rem;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.05);
          display: flex;
          align-items: flex-start;
          text-align: left;
          gap: 1.5rem;
          transition: transform 0.3s ease;
        }
        .contact-card:hover {
          transform: translateY(-5px);
        }
        .icon-container {
          width: 50px;
          height: 50px;
          background: rgba(48, 156, 199, 0.1);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary);
          flex-shrink: 0;
        }
        .contact-card h3 {
          font-family: var(--font-heading);
          font-size: 1.3rem;
          color: var(--secondary);
          margin-bottom: 0.5rem;
        }
        .contact-card p,
        .contact-card a {
          font-size: 1rem;
          color: #475569;
          line-height: 1.5;
          text-decoration: none;
        }
        .contact-card a:hover {
          color: var(--primary);
        }
        .map-section {
          width: 100%;
          height: 400px;
          margin-bottom: 5rem;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
        }
        .form-section {
          flex: 2;
          background: white;
          padding: 3.5rem;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.05);
          width: 100%;
        }
        .form-section h2 {
          font-family: var(--font-heading);
          font-size: 2rem;
          font-weight: 700;
          color: #1e293b;
          margin-bottom: 2rem;
        }
        .contact-form {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .form-row {
          display: flex;
          gap: 1.5rem;
        }
        .form-row > * {
          flex: 1;
        }
        .contact-form input,
        .contact-form textarea {
          width: 100%;
          padding: 1rem 1.2rem;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          font-size: 1rem;
          color: #334155;
          outline: none;
          font-family: var(--font-ui);
          transition: border-color 0.3s;
        }
        .contact-form input::placeholder,
        .contact-form textarea::placeholder {
          color: #64748b;
        }
        .contact-form input:focus,
        .contact-form textarea:focus {
          border-color: var(--primary);
        }
        .submit-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: #3b82f6;
          color: white;
          border: none;
          padding: 0.8rem 2rem;
          border-radius: 40px;
          font-size: 1.1rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.3s;
          align-self: flex-start;
          margin-top: 1rem;
        }
        .submit-btn:hover {
          background: #2563eb;
        }
        @media (max-width: 600px) {
          .form-row {
            flex-direction: column;
          }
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
            style={{ fontSize: '3.5rem', fontFamily: 'var(--font-heading)', marginBottom: '1rem' }}
          >
            {t('contact_us') || 'Contact Us'}
          </h1>
          <p style={{ opacity: 0.8, fontSize: '1.2rem' }}>
            {t('contact_desc') ||
              'Get in touch for booking inquiries, customized tour plans, and expert travel advice.'}
          </p>
        </div>
      </section>

      <main className="container">
        <div className="map-section">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3010.370360879326!2d28.97495!3d41.0129!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14cab9eb26477163%3A0xa6ddac045055b1a6!2sHobyar%2C%20Ca%C4%9Falo%C4%9Flu%20Yk%C5%9F.%2034112%20Fatih%2F%C4%B0stanbul!5e0!3m2!1sen!2str!4v1700000000000!5m2!1sen!2str"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>

        <div className="contact-layout">
          <div className="contact-side">
            <div className="contact-card">
              <div className="icon-container">
                <MapPin size={24} />
              </div>
              <div>
                <h3>Address</h3>
                <p>
                  Hobyar, Cağaloğlu Yokuşu
                  <br />
                  Çele Han, NO: 19/A
                  <br />
                  34112 Fatih / İstanbul
                </p>
              </div>
            </div>

            <div className="contact-card">
              <div className="icon-container">
                <Phone size={24} />
              </div>
              <div>
                <h3>Phone Number</h3>
                <p>
                  <a href="tel:+905343926735">+90 534 392 67 35</a>
                  <br />
                  <a href="tel:+905439366370">+90 543 936 63 70</a>
                </p>
              </div>
            </div>

            <div className="contact-card">
              <div className="icon-container">
                <Mail size={24} />
              </div>
              <div>
                <h3>Email</h3>
                <p>
                  <a href="mailto:info@sealandtrip.com">info@sealandtrip.com</a>
                </p>
              </div>
            </div>

            <div className="contact-card">
              <div className="icon-container">
                <Clock size={24} />
              </div>
              <div>
                <h3>Business Hours</h3>
                <p>
                  Mon - Sat
                  <br />
                  08:00 AM - 00:00 PM
                </p>
              </div>
            </div>

            <a
              href="https://wa.me/905343926735?text=Hi%2C%20I%20want%20to%20learn%20about%20your%20tours"
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card"
              style={{
                background: '#25d366',
                color: 'white',
                textDecoration: 'none',
                transition: 'transform 0.2s',
              }}
            >
              <div
                className="icon-container"
                style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}
              >
                <MessageCircle size={24} />
              </div>
              <div>
                <h3 style={{ color: 'white' }}>WhatsApp</h3>
                <p style={{ color: 'rgba(255,255,255,0.9)' }}>
                  Chat with us instantly
                  <br />
                  for quick answers!
                </p>
              </div>
            </a>
          </div>

          <div className="form-section">
            <h2>Send a message</h2>
            <form className="contact-form" ref={formRef} onSubmit={handleSubmit}>
              <div className="form-row">
                <input type="text" name="name" placeholder="Your name*" required />
                <input type="tel" name="phone" placeholder="Phone number" />
              </div>
              <div className="form-row">
                <input type="email" name="email" placeholder="Your email*" required />
              </div>
              <div className="form-row">
                <textarea name="message" placeholder="Message" rows={11} required></textarea>
              </div>
              {HCAPTCHA_SITE_KEY && (
                <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0' }}>
                  <HCaptcha
                    sitekey={HCAPTCHA_SITE_KEY}
                    onVerify={onCaptchaVerify}
                    onExpire={onCaptchaExpire}
                    ref={captchaRef}
                  />
                </div>
              )}
              {message && (
                <p
                  style={{
                    color: message.type === 'success' ? '#22c55e' : '#ef4444',
                    textAlign: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  {message.text}
                </p>
              )}
              <button type="submit" className="submit-btn" disabled={sending}>
                <span>{sending ? 'Sending...' : 'Submit'}</span> <ArrowRight size={20} />
              </button>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
