'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (res.ok) {
        setSent(true);
      } else {
        toast(data.error || 'An error occurred', 'error');
      }
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-wrapper">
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
            {t('forgot_password') || 'Forgot Password'}
          </h1>
          <p style={{ opacity: 0.8 }}>
            {t('reset_password_desc') || 'Enter your email to reset your password'}
          </p>
        </div>
      </section>

      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 1.5rem 4rem' }}>
        {sent ? (
          <div
            style={{
              background: 'white',
              borderRadius: '24px',
              padding: '3rem 2rem',
              border: '1px solid #eef2f6',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
              textAlign: 'center',
            }}
          >
            <CheckCircle size={56} style={{ color: '#16a34a', marginBottom: '1rem' }} />
            <h2
              style={{
                fontSize: '1.4rem',
                fontWeight: 700,
                color: '#1e293b',
                marginBottom: '1rem',
              }}
            >
              {t('check_email') || 'Check Your Email'}
            </h2>
            <p style={{ color: '#64748b', lineHeight: 1.6, marginBottom: '2rem' }}>
              {t('reset_email_sent') ||
                "If an account with that email exists, we've sent a password reset link. Please check your inbox and spam folder."}
            </p>
            <Link
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: 'var(--primary)',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={18} /> {t('back_to_home') || 'Back to Home'}
            </Link>
          </div>
        ) : (
          <div
            style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2.5rem 2rem',
              border: '1px solid #eef2f6',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <Mail size={40} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
              <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
                {t('forgot_password_instruction') ||
                  "Enter the email address associated with your account and we'll send you a reset link."}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#475569',
                    marginBottom: '0.4rem',
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  style={{
                    width: '100%',
                    padding: '0.9rem 1rem',
                    border: '2px solid #f1f5f9',
                    borderRadius: '14px',
                    fontSize: '0.95rem',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
                  onBlur={(e) => (e.target.style.borderColor = '#f1f5f9')}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="bg-primary hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-[14px] px-4 py-4 text-base font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  width: '100%',
                  padding: '1rem',
                  fontSize: '1rem',
                  fontWeight: 700,
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  opacity: loading ? 0.6 : 1,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? t('sending') || 'Sending...' : t('send_reset_link') || 'Send Reset Link'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
              <Link
                href="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: '#64748b',
                  fontSize: '0.9rem',
                  textDecoration: 'none',
                }}
              >
                <ArrowLeft size={16} /> {t('back_to_home') || 'Back to Home'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
