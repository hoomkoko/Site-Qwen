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
    <div>
      <section
        className="flex h-[40vh] items-center justify-center text-center text-white"
        style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #309cc7 100%)' }}
      >
        <div>
          <h1 className="font-heading mb-4 text-[clamp(1.75rem,4vw,2.75rem)]">
            {t('forgot_password') || 'Forgot Password'}
          </h1>
          <p className="opacity-80">
            {t('reset_password_desc') || 'Enter your email to reset your password'}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-120 px-6 pt-12 pb-16">
        {sent ? (
          <div className="rounded-3xl border border-[#eef2f6] bg-white p-12 text-center shadow-sm">
            <CheckCircle size={56} className="text-success mx-auto mb-4" />
            <h2 className="mb-4 text-[1.4rem] font-bold text-gray-800">
              {t('check_email') || 'Check Your Email'}
            </h2>
            <p className="mb-8 leading-relaxed text-gray-500">
              {t('reset_email_sent') ||
                "If an account with that email exists, we've sent a password reset link. Please check your inbox and spam folder."}
            </p>
            <Link
              href="/"
              className="text-teal inline-flex items-center gap-2 font-semibold no-underline"
            >
              <ArrowLeft size={18} /> {t('back_to_home') || 'Back to Home'}
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#eef2f6] bg-white p-10 shadow-sm">
            <div className="mb-8 text-center">
              <Mail size={40} className="text-teal mx-auto mb-2" />
              <p className="text-[0.95rem] text-gray-500">
                {t('forgot_password_instruction') ||
                  "Enter the email address associated with your account and we'll send you a reset link."}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                <label className="mb-1.5 block text-[0.85rem] font-semibold text-gray-600">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="focus:border-teal w-full rounded-[14px] border-2 border-gray-100 px-4 py-3.5 text-[0.95rem] transition-colors outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="bg-primary hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-[14px] px-4 py-4 text-base font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? t('sending') || 'Sending...' : t('send_reset_link') || 'Send Reset Link'}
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
