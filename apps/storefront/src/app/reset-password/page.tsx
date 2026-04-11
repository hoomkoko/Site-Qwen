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
      fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}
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
      <div>
        <section
          className="flex h-[40vh] items-center justify-center text-center text-white"
          style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #309cc7 100%)' }}
        >
          <div>
            <h1 className="font-heading mb-4 text-[3.5rem]">
              {t('reset_password') || 'Reset Password'}
            </h1>
          </div>
        </section>
        <div className="mx-auto max-w-120 px-6 pt-12 pb-16 text-center">
          <div className="rounded-3xl border border-[#eef2f6] bg-white p-12 shadow-sm">
            <p className="text-error mb-4 text-[1.1rem] font-semibold">Invalid Reset Link</p>
            <p className="mb-8 text-gray-500">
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
    <div>
      <section
        className="flex h-[40vh] items-center justify-center text-center text-white"
        style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #309cc7 100%)' }}
      >
        <div>
          <h1 className="font-heading mb-4 text-[3.5rem]">
            {t('reset_password') || 'Reset Password'}
          </h1>
          <p className="opacity-80">{t('enter_new_password') || 'Enter your new password below'}</p>
        </div>
      </section>

      <div className="mx-auto max-w-120 px-6 pt-12 pb-16">
        {success ? (
          <div className="rounded-3xl border border-[#eef2f6] bg-white p-12 text-center shadow-sm">
            <CheckCircle size={56} className="text-success mx-auto mb-4" />
            <h2 className="mb-4 text-[1.4rem] font-bold text-gray-800">
              {t('password_reset_success') || 'Password Reset Successfully!'}
            </h2>
            <p className="mb-8 leading-relaxed text-gray-500">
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
          <div className="rounded-3xl border border-[#eef2f6] bg-white p-10 shadow-sm">
            <div className="mb-8 text-center">
              <Lock size={40} className="text-teal mx-auto mb-2" />
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-5">
                <label className="mb-1.5 block text-[0.85rem] font-semibold text-gray-600">
                  {t('new_password') || 'New Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min 8 chars, A-Z, a-z, 0-9"
                    className="focus:border-teal w-full rounded-[14px] border-2 border-gray-100 py-3.5 pr-12 pl-4 text-[0.95rem] transition-colors outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer border-none bg-transparent p-1 text-gray-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <label className="mb-1.5 block text-[0.85rem] font-semibold text-gray-600">
                  {t('confirm_password') || 'Confirm Password'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Repeat your new password"
                  className="focus:border-teal w-full rounded-[14px] border-2 border-gray-100 px-4 py-3.5 text-[0.95rem] transition-colors outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="bg-primary hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-[14px] px-4 py-4 text-base font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? t('resetting') || 'Resetting...'
                  : t('reset_password') || 'Reset Password'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-[0.9rem] text-gray-500 no-underline"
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
