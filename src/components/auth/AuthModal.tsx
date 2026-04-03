'use client';

import React, { useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { X } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useAuth } from '@/context/AuthContext';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false }) as any;
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

interface AuthModalProps {
  type: 'login' | 'signup' | null;
  onClose: () => void;
  onSwitch: (t: 'login' | 'signup') => void;
}

export function AuthModal({ type, onClose, onSwitch }: AuthModalProps) {
  const { t } = useI18n();
  const { login, register } = useAuth();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<any>(null);

  const onCaptchaVerify = useCallback((token: string) => setCaptchaToken(token), []);
  const onCaptchaExpire = useCallback(() => setCaptchaToken(null), []);

  if (!type) return null;
  const isLogin = type === 'login';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const form = new FormData(e.currentTarget);
    const email = form.get('email') as string;
    const password = form.get('password') as string;

    if (isLogin) {
      const result = await login(email, password);
      if (result.success) {
        onClose();
      } else {
        setError(t('login_failed'));
      }
    } else {
      const name = form.get('name') as string;
      const result = await register(email, password, name, captchaToken || undefined);
      if (result.success) {
        setSuccess(t('account_created_login'));
        setCaptchaToken(null);
        captchaRef.current?.resetCaptcha();
        setTimeout(() => onSwitch('login'), 1500);
      } else {
        setError(result.message || 'Error');
      }
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{ display: 'flex' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content glass" onClick={(e) => e.stopPropagation()}>
        <button className="close-modal" onClick={onClose} aria-label="Close">
          <X size={24} />
        </button>
        <div
          className="auth-form"
          style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
        >
          <div style={{ textAlign: 'center' }}>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '2rem',
                marginBottom: '0.5rem',
              }}
            >
              {isLogin ? t('welcome_back') : t('create_account')}
            </h2>
            <p style={{ color: '#666' }}>{isLogin ? t('signin_to_manage') : t('join_exclusive')}</p>
          </div>
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}
          >
            {!isLogin && (
              <div
                className="form-group"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
              >
                <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('full_name')}</label>
                <input
                  type="text"
                  name="name"
                  placeholder="John Doe"
                  required
                  style={{
                    padding: '1rem',
                    borderRadius: '15px',
                    border: '1px solid #ddd',
                    outline: 'none',
                  }}
                />
              </div>
            )}
            <div
              className="form-group"
              style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
            >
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
                }}
              />
            </div>
            <div
              className="form-group"
              style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
            >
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
                }}
              />
            </div>
            {!isLogin && HCAPTCHA_SITE_KEY && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <HCaptcha
                  sitekey={HCAPTCHA_SITE_KEY}
                  onVerify={onCaptchaVerify}
                  onExpire={onCaptchaExpire}
                  ref={captchaRef as any}
                />
              </div>
            )}
            {error && (
              <p style={{ color: '#ef4444', textAlign: 'center', fontSize: '0.9rem' }}>{error}</p>
            )}
            {success && (
              <p style={{ color: '#22c55e', textAlign: 'center', fontSize: '0.9rem' }}>{success}</p>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '1.2rem', fontWeight: 700 }}
            >
              {isLogin ? t('login') : t('signup')}
            </button>
          </form>
          <p style={{ textAlign: 'center', color: '#666' }}>
            {isLogin ? t('no_account') : t('already_account')}{' '}
            <button
              onClick={() => {
                setError('');
                setSuccess('');
                onSwitch(isLogin ? 'signup' : 'login');
              }}
              style={{
                color: 'var(--primary)',
                fontWeight: 700,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              {isLogin ? t('signup') : t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
