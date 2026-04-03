'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import { Lock, ArrowLeft, CheckCircle, Eye, EyeOff } from 'lucide-react';

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast('Invalid reset link. Please request a new one.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast(t('password_mismatch') || 'Passwords do not match.', 'error');
      return;
    }

    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      toast(
        'Password must be at least 8 characters with uppercase, lowercase, and a number.',
        'error'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
      } else {
        toast(data.error || 'An error occurred', 'error');
      }
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="reset-password-wrapper">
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
              style={{
                fontSize: '3.5rem',
                fontFamily: 'var(--font-heading)',
                marginBottom: '1rem',
              }}
            >
              {t('reset_password') || 'Reset Password'}
            </h1>
          </div>
        </section>
        <div
          style={{
            maxWidth: '480px',
            margin: '0 auto',
            padding: '0 1.5rem 4rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '24px',
              padding: '3rem 2rem',
              border: '1px solid #eef2f6',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            }}
          >
            <p
              style={{
                color: '#dc2626',
                fontSize: '1.1rem',
                fontWeight: 600,
                marginBottom: '1rem',
              }}
            >
              Invalid Reset Link
            </p>
            <p style={{ color: '#64748b', marginBottom: '2rem' }}>
              This password reset link is invalid or has expired. Please request a new one.
            </p>
            <Link
              href="/forgot-password"
              className="bg-primary hover:bg-primary/90 inline-block rounded-[14px] px-8 py-3.5 font-semibold text-white no-underline transition-colors"
            >
              Request New Link
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="reset-password-wrapper">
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
            {t('reset_password') || 'Reset Password'}
          </h1>
          <p style={{ opacity: 0.8 }}>
            {t('enter_new_password') || 'Enter your new password below'}
          </p>
        </div>
      </section>

      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 1.5rem 4rem' }}>
        {success ? (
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
              {t('password_reset_success') || 'Password Reset Successfully!'}
            </h2>
            <p style={{ color: '#64748b', lineHeight: 1.6, marginBottom: '2rem' }}>
              {t('password_reset_login') ||
                'Your password has been updated. You can now log in with your new password.'}
            </p>
            <Link
              href="/"
              className="bg-primary hover:bg-primary/90 inline-block rounded-[14px] px-8 py-3.5 font-semibold text-white no-underline transition-colors"
            >
              {t('go_to_login') || 'Go to Login'}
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
              <Lock size={40} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#475569',
                    marginBottom: '0.4rem',
                  }}
                >
                  {t('new_password') || 'New Password'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min 8 chars, A-Z, a-z, 0-9"
                    style={{
                      width: '100%',
                      padding: '0.9rem 3rem 0.9rem 1rem',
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
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#94a3b8',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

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
                  {t('confirm_password') || 'Confirm Password'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Repeat your new password"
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
                {loading
                  ? t('resetting') || 'Resetting...'
                  : t('reset_password') || 'Reset Password'}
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
