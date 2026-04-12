'use client';

import React, { useState } from 'react';
import Link from 'next/link';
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
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-110 rounded-xl bg-white p-10 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="font-heading mb-2 text-[2rem]">{t('welcome_back')}</h1>
          <p className="text-gray-500">{t('signin_to_manage')}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[0.9rem] font-bold">{t('email_address')}</label>
            <input
              type="email"
              name="email"
              placeholder="name@example.com"
              required
              className="focus:border-teal rounded-[15px] border border-gray-200 px-4 py-4 text-base outline-none focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[0.9rem] font-bold">Password</label>
            <input
              type="password"
              name="password"
              placeholder="********"
              required
              className="focus:border-teal rounded-[15px] border border-gray-200 px-4 py-4 text-base outline-none focus:outline-none"
            />
          </div>

          {error && <p className="m-0 text-center text-[0.9rem] text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-primary hover:bg-primary/90 rounded-full px-6 py-5 text-base font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? '...' : t('login')}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-500">
          <Link href="/" className="text-teal font-bold no-underline">
            {'<-'} {t('go_home') || 'Ana Sayfa'}
          </Link>
        </p>
      </div>
    </div>
  );
}
