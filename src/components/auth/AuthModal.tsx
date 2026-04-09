'use client';

import React, { useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { X } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useAuth } from '@/context/AuthContext';

type HCaptchaHandle = {
  resetCaptcha: () => void;
};

type HCaptchaProps = {
  sitekey: string;
  onVerify: (token: string) => void;
  onExpire: () => void;
};

const HCaptcha = dynamic<HCaptchaProps & React.RefAttributes<HCaptchaHandle>>(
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
  const captchaRef = useRef<HCaptchaHandle | null>(null);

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
      className="public-modal public-modal--auth"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="public-modal__panel public-auth-modal__panel"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="public-modal__close" onClick={onClose} type="button" aria-label="Close">
          <X size={24} />
        </button>
        <div className="public-auth-modal">
          <div className="public-auth-modal__intro">
            <h2 className="public-auth-modal__title">
              {isLogin ? t('welcome_back') : t('create_account')}
            </h2>
            <p className="public-auth-modal__subtitle">
              {isLogin ? t('signin_to_manage') : t('join_exclusive')}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="public-auth-modal__form">
            {!isLogin && (
              <div className="public-auth-modal__field">
                <label className="field-label" htmlFor="auth-name">
                  {t('full_name')}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  name="name"
                  placeholder="John Doe"
                  required
                  className="input"
                />
              </div>
            )}
            <div className="public-auth-modal__field">
              <label className="field-label" htmlFor="auth-email">
                {t('email_address')}
              </label>
              <input
                id="auth-email"
                type="email"
                name="email"
                placeholder="name@example.com"
                required
                className="input"
              />
            </div>
            <div className="public-auth-modal__field">
              <label className="field-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                name="password"
                placeholder="........"
                required
                className="input"
              />
            </div>
            {!isLogin && HCAPTCHA_SITE_KEY && (
              <div className="public-auth-modal__captcha">
                <HCaptcha
                  sitekey={HCAPTCHA_SITE_KEY}
                  onVerify={onCaptchaVerify}
                  onExpire={onCaptchaExpire}
                  ref={captchaRef}
                />
              </div>
            )}
            {error && <p className="public-auth-modal__message is-error">{error}</p>}
            {success && <p className="public-auth-modal__message is-success">{success}</p>}
            <button type="submit" className="btn-primary public-auth-modal__submit">
              {isLogin ? t('login') : t('signup')}
            </button>
          </form>
          <p className="public-auth-modal__switch-copy">
            {isLogin ? t('no_account') : t('already_account')}{' '}
            <button
              className="public-auth-modal__switch"
              onClick={() => {
                setError('');
                setSuccess('');
                onSwitch(isLogin ? 'signup' : 'login');
              }}
              type="button"
            >
              {isLogin ? t('signup') : t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
