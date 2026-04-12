'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  X,
  LogOut,
  Compass,
  BookOpen,
  Zap,
  Building2,
  Search,
  User,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';

const langNames: Record<string, string> = {
  en: 'English',
  tr: 'Turkce',
  ru: 'Russki',
  es: 'Espanol',
  fr: 'Francais',
};
const langFlags: Record<string, string> = {
  en: 'https://flagcdn.com/w20/gb.png',
  tr: 'https://flagcdn.com/w20/tr.png',
  ru: 'https://flagcdn.com/w20/ru.png',
  es: 'https://flagcdn.com/w20/es.png',
  fr: 'https://flagcdn.com/w20/fr.png',
};
const currSymbols: Record<string, string> = {
  USD: '$',
  TRY: '\u20BA',
  EUR: '\u20AC',
  GBP: '\u00A3',
};

interface MobileUser {
  name?: string | null;
  email?: string | null;
}

interface MobilePost {
  id: string;
  slug: string;
  title: string;
}

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  user: MobileUser | null;
  isAdmin: boolean;
  onLogout: () => void;
  onOpenAuth: (type: 'login' | 'signup') => void;
  mobExpanded: string | null;
  setMobExpanded: React.Dispatch<React.SetStateAction<string | null>>;
  recentPosts: MobilePost[];
}

export function MobileDrawer({
  open,
  onClose,
  user,
  isAdmin,
  onLogout,
  onOpenAuth,
  mobExpanded,
  setMobExpanded,
  recentPosts,
}: MobileDrawerProps) {
  const { t, lang, setLang, supportedLangs } = useI18n();
  const { currency, setCurrency, currencies } = useCurrency();

  return (
    <>
      <div
        className={`mob-overlay${open ? 'mob-overlay--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`mob-fullscreen${open ? 'mob-fullscreen--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <div className="mob-fs-header">
          <Image
            src="/logolar/SealandLogo.png"
            alt="SeaLand Trip"
            width={120}
            height={32}
            style={{ objectFit: 'contain', width: 'auto', height: 'auto' }}
          />
          <button className="mob-fs-close" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        {user ? (
          <div className="mob-fs-user">
            <div className="mob-fs-avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</div>
            <div className="mob-fs-userinfo">
              <span className="mob-fs-username">{user.name}</span>
              <span className="mob-fs-useremail">{user.email}</span>
            </div>
            <button
              className="mob-fs-logout"
              onClick={() => {
                onLogout();
                onClose();
              }}
            >
              <LogOut size={13} /> Logout
            </button>
          </div>
        ) : (
          <div className="mob-fs-auth">
            <button
              className="mob-fs-login"
              onClick={() => {
                onOpenAuth('login');
                onClose();
              }}
            >
              {t('login')}
            </button>
            <button
              className="mob-fs-signup"
              onClick={() => {
                onOpenAuth('signup');
                onClose();
              }}
            >
              {t('signup')}
            </button>
          </div>
        )}

        <nav className="mob-fs-nav" aria-label="Mobile navigation">
          {/* Tours accordion */}
          <button
            className="mob-fs-link mob-fs-link--accordion"
            onClick={() => setMobExpanded((e) => (e === 'tours' ? null : 'tours'))}
            aria-expanded={mobExpanded === 'tours'}
          >
            <span className="mob-fs-icon">
              <Compass size={18} />
            </span>
            {t('mega_tours')}
            <ChevronRight
              size={15}
              className={`mob-fs-chevron${mobExpanded === 'tours' ? 'open' : ''}`}
            />
          </button>
          <div className={`mob-fs-sub${mobExpanded === 'tours' ? 'open' : ''}`}>
            <Link
              href="/tours?category=Sunset%20Cruises"
              className="mob-fs-sublink"
              onClick={onClose}
            >
              {t('sunset_cruises')}
            </Link>
            <Link
              href="/tours?category=Dinner%20Shows"
              className="mob-fs-sublink"
              onClick={onClose}
            >
              {t('dinner_shows')}
            </Link>
            <Link href="/tours?category=City%20Tours" className="mob-fs-sublink" onClick={onClose}>
              {t('city_tours')}
            </Link>
            <Link
              href="/tours?category=Private%20Yachts"
              className="mob-fs-sublink"
              onClick={onClose}
            >
              {t('private_yachts')}
            </Link>
            <Link href="/tours" className="mob-fs-sublink mob-fs-sublink--all" onClick={onClose}>
              View all tours <ArrowRight size={11} />
            </Link>
          </div>

          {/* Blog accordion */}
          <button
            className="mob-fs-link mob-fs-link--accordion"
            onClick={() => setMobExpanded((e) => (e === 'blog' ? null : 'blog'))}
            aria-expanded={mobExpanded === 'blog'}
          >
            <span className="mob-fs-icon">
              <BookOpen size={18} />
            </span>
            {t('mega_blog')}
            <ChevronRight
              size={15}
              className={`mob-fs-chevron${mobExpanded === 'blog' ? 'open' : ''}`}
            />
          </button>
          <div className={`mob-fs-sub${mobExpanded === 'blog' ? 'open' : ''}`}>
            {recentPosts.slice(0, 3).map((p) => (
              <Link
                key={p.id}
                href={`/blog/${p.slug}`}
                className="mob-fs-sublink"
                onClick={onClose}
              >
                {p.title}
              </Link>
            ))}
            <Link href="/blog" className="mob-fs-sublink mob-fs-sublink--all" onClick={onClose}>
              View all posts <ArrowRight size={11} />
            </Link>
          </div>

          <Link href="/activities" className="mob-fs-link" onClick={onClose}>
            <span className="mob-fs-icon">
              <Zap size={18} />
            </span>
            {t('mega_activities')}
          </Link>
          <Link href="/tours" className="mob-fs-link" onClick={onClose}>
            <span className="mob-fs-icon">
              <Search size={18} />
            </span>
            Search all experiences
          </Link>
          <Link href="/hotels" className="mob-fs-link" onClick={onClose}>
            <span className="mob-fs-icon">
              <Building2 size={18} />
            </span>
            {t('mega_hotels')}
          </Link>
          <Link href="/about" className="mob-fs-link" onClick={onClose}>
            <span className="mob-fs-icon">
              <User size={18} />
            </span>
            About
          </Link>
          {isAdmin && (
            <Link href="/admin" className="mob-fs-link mob-fs-link--admin" onClick={onClose}>
              <span className="mob-fs-icon">
                <ShieldCheck size={18} />
              </span>
              Admin Panel
            </Link>
          )}
        </nav>

        <div className="mob-fs-selectors">
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Language</div>
            <div className="mob-fs-pills">
              {supportedLangs.map((l) => (
                <button
                  key={l}
                  className={`mob-fs-pill${lang === l ? 'active' : ''}`}
                  onClick={() => setLang(l)}
                >
                  <Image
                    src={langFlags[l]}
                    alt={langNames[l]}
                    className="sel-flag-img"
                    style={{ marginRight: 6, width: 'auto', height: 'auto' }}
                    width={20}
                    height={15}
                    unoptimized
                  />
                  {langNames[l]}
                </button>
              ))}
            </div>
          </div>
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Currency</div>
            <div className="mob-fs-pills">
              {currencies.map((c) => (
                <button
                  key={c}
                  className={`mob-fs-pill${currency === c ? 'active' : ''}`}
                  onClick={() => setCurrency(c)}
                >
                  {currSymbols[c]} {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
