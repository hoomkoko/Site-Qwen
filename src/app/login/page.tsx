'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const email = form.get('email') as string;
    const password = form.get('password') as string;

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      router.push('/');
    } else {
      setError(result.message || t('login_failed'));
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: '#f8f9fa',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '2.5rem',
          background: 'white',
          borderRadius: '20px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1
            style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '0.5rem' }}
          >
            {t('welcome_back')}
          </h1>
          <p style={{ color: '#666' }}>{t('signin_to_manage')}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('email_address')}</label>
            <input
              type="email"
              name="email"
              placeholder="name@example.com"
              required
              style={{
                padding: '1rem',
                borderRadius: '15px',
                border: '1px solid #ddd',
                outline: 'none',
                fontSize: '1rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>Password</label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              required
              style={{
                padding: '1rem',
                borderRadius: '15px',
                border: '1px solid #ddd',
                outline: 'none',
                fontSize: '1rem',
              }}
            />
          </div>

          {error && (
            <p style={{ color: '#ef4444', textAlign: 'center', fontSize: '0.9rem', margin: 0 }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-primary hover:bg-primary/90 rounded-full px-6 py-5 text-base font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              padding: '1.2rem',
              fontWeight: 700,
              fontSize: '1rem',
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? '...' : t('login')}
          </button>
        </form>

        <p style={{ textAlign: 'center', color: '#666', marginTop: '1.5rem' }}>
          <a href="/" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
            ← {t('go_home') || 'Ana Sayfa'}
          </a>
        </p>
      </div>
    </div>
  );
}
