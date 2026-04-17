'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { postsApi, toursApi, type ApiPost, type ApiTour } from '@/lib/api-client';
import {
  ChevronDown,
  Heart,
  ShoppingCart,
  User,
  Calendar,
  ShieldCheck,
  LogOut,
  Home,
  Map,
  Globe,
} from 'lucide-react';
import { LangCurrencyModal } from './LangCurrencyModal';
import { MegaMenu } from './MegaMenu';
import { MobileDrawer } from './MobileDrawer';
import { AuthModal } from '@/components/auth/AuthModal';
import { CartSidebar } from '@/components/cart/CartSidebar';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { DEFAULT_WHATSAPP } from '@/lib/constants';
import { cn } from '@/lib/utils';

const currSymbols: Record<string, string> = {
  USD: '$',
  TRY: '\u20BA',
  EUR: '\u20AC',
  GBP: '\u00A3',
};

export default function Navbar() {
  const { t, lang } = useI18n();
  const { currency } = useCurrency();
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const siteSettings = useSiteSettings();
  const waNumber = siteSettings.whatsapp_number || DEFAULT_WHATSAPP;
  const phoneDisplay = siteSettings.phone_number || '+90 543 936 63 70';

  const [megaOpen, setMegaOpen] = useState(false);
  const [megaTab, setMegaTab] = useState('tours');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModal, setAuthModal] = useState<'login' | 'signup' | null>(null);
  const [mobOpen, setMobOpen] = useState(false);
  const [mobExpanded, setMobExpanded] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const pathname = usePathname();
  const isHomePage = pathname === '/';

  const activeSection = pathname.startsWith('/tours')
    ? 'tours'
    : pathname.startsWith('/blog')
      ? 'blog'
      : pathname.startsWith('/activities')
        ? 'activities'
        : pathname.startsWith('/hotels')
          ? 'hotels'
          : pathname.startsWith('/rental_cars')
            ? 'rental_cars'
            : null;

  const megaRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const resolvedMegaTab = activeSection || megaTab;

  /* scroll listener */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* close everything on route change */
  useEffect(() => {
    queueMicrotask(() => {
      setMegaOpen(false);
      setLangModalOpen(false);
      setProfileOpen(false);
      setMobOpen(false);
    });
  }, [pathname]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) setMegaOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node))
        setProfileOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setLangModalOpen(false);
        setProfileOpen(false);
        setMobOpen(false);
      }
    };
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('keydown', key);
    };
  }, []);

  // Expose cart/auth openers via custom events
  useEffect(() => {
    const handleOpenCart = () => setCartOpen(true);
    const handleOpenAuth = (e: Event) => setAuthModal((e as CustomEvent).detail || 'login');
    window.addEventListener('openCart', handleOpenCart);
    window.addEventListener('openAuth', handleOpenAuth);
    return () => {
      window.removeEventListener('openCart', handleOpenCart);
      window.removeEventListener('openAuth', handleOpenAuth);
    };
  }, []);

  const [recentPosts, setRecentPosts] = useState<ApiPost[]>([]);
  const [featuredTours, setFeaturedTours] = useState<ApiTour[]>([]);

  useEffect(() => {
    postsApi
      .list({ limit: '3', status: 'published' })
      .then((res) => {
        const posts = res.posts || res || [];
        setRecentPosts(posts.filter((p: ApiPost) => p.status === 'published').slice(0, 3));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    toursApi
      .list({ limit: '3', status: 'active' })
      .then((res) => {
        const tours = res.tours || res || [];
        setFeaturedTours(Array.isArray(tours) ? (tours as ApiTour[]).slice(0, 3) : []);
      })
      .catch(() => {});
  }, []);

  const closeMob = useCallback(() => setMobOpen(false), []);
  const navClass = `navbar site-header${scrolled || !isHomePage ? ' scrolled' : ''}`;
  const mobileCartBadgeKey = useMemo(() => `mobile-cart-${cartCount}`, [cartCount]);
  const desktopCartBadgeKey = useMemo(() => `desktop-cart-${cartCount}`, [cartCount]);

  return (
    <>
      {/* Skip to content */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* MOBILE NAVBAR */}
      <nav className="navbar-mobile site-mobile-header" aria-label="Mobile navigation header">
        <a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mob-phone-strip"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <span>{phoneDisplay}</span>
          <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>Chat on WhatsApp</span>
        </a>
        <div className="mob-topbar">
          <Link href="/" onClick={closeMob} aria-label="Go to homepage">
            <Image
              src="/logolar/SealandLogo.png"
              alt="SeaLand Trip"
              width={160}
              height={40}
              style={{ width: 'auto', height: 'auto' }}
            />
          </Link>
          <div className="mob-topbar-right">
            <button
              className="mob-sel-btn"
              onClick={() => setLangModalOpen(true)}
              aria-label={`Language: ${lang.toUpperCase()}`}
            >
              <Globe size={13} />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button
              className="mob-sel-btn"
              onClick={() => setLangModalOpen(true)}
              aria-label={`Currency: ${currency}`}
            >
              <span>
                {currSymbols[currency]} {currency}
              </span>
            </button>
            <button
              className="mob-icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping cart, ${cartCount} items`}
            >
              <ShoppingCart size={20} color="white" />
              {cartCount > 0 && (
                <span
                  key={mobileCartBadgeKey}
                  className={cn('mob-badge', 'pulse')}
                  aria-live="polite"
                >
                  {cartCount}
                </span>
              )}
            </button>
            <button
              className={cn('mob-burger', { open: mobOpen })}
              onClick={() => setMobOpen((o) => !o)}
              aria-label={mobOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobOpen}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
        <MobileDrawer
          open={mobOpen}
          onClose={closeMob}
          user={user}
          isAdmin={isAdmin}
          onLogout={logout}
          onOpenAuth={setAuthModal}
          mobExpanded={mobExpanded}
          setMobExpanded={setMobExpanded}
          recentPosts={recentPosts}
        />
      </nav>

      {/* DESKTOP NAVBAR */}
      <header className={navClass} role="banner">
        <div className="site-header-inner container">
          <div className="nav-left">
            <div className="logo">
              <Link
                href="/"
                onClick={() => setMegaOpen(false)}
                aria-label="SeaLand Trip — go to homepage"
              >
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand Trip Logo"
                  width={160}
                  height={40}
                  priority
                  style={{ width: 'auto', height: 'auto' }}
                  className="logo-img"
                />
              </Link>
            </div>
            <MegaMenu
              megaOpen={megaOpen}
              megaTab={resolvedMegaTab}
              setMegaTab={setMegaTab}
              setMegaOpen={setMegaOpen}
              activeSection={activeSection}
              featuredTours={featuredTours}
              recentPosts={recentPosts}
              megaRef={megaRef}
              scrolled={scrolled}
              isHomePage={isHomePage}
            />
          </div>
          {/* Right action strip */}
          <div className="nav-actions">
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-whatsapp-btn"
              aria-label="Chat on WhatsApp"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              {phoneDisplay}
            </a>

            {/* Language / Currency trigger */}
            <button
              onClick={() => setLangModalOpen(true)}
              className="nav-lang-currency-btn"
              type="button"
              aria-label="Change language or currency"
              style={{
                alignItems: 'center',
                gap: '0.375rem',
                padding: '0.5rem 0.75rem',
                borderRadius: 999,
                border: 'none',
                background: 'transparent',
                color: scrolled || !isHomePage ? '#475569' : 'rgba(255,255,255,0.9)',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background 0.15s, color 0.15s',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  scrolled || !isHomePage ? '#f1f5f9' : 'rgba(255,255,255,0.12)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
              }}
            >
              <Globe size={16} />
              <span>
                {lang.toUpperCase()} / {currency} {currSymbols[currency]}
              </span>
            </button>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="nav-icon-btn"
              aria-label="View wishlist"
              onClick={() => setMegaOpen(false)}
            >
              <Heart size={20} />
            </Link>

            {/* Cart */}
            <div className="cart-wrapper">
              <button
                className="nav-icon-btn"
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Shopping cart, ${cartCount} item${cartCount !== 1 ? 's' : ''}`}
              >
                <ShoppingCart size={20} />
                {cartCount > 0 && (
                  <span
                    key={desktopCartBadgeKey}
                    className={cn('cart-badge', 'pulse')}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {/* Auth */}
            {user ? (
              <div className="user-profile-dropdown" ref={profileRef}>
                <button
                  className="profile-toggle"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setProfileOpen((o) => !o);
                  }}
                  aria-expanded={profileOpen}
                  aria-haspopup="true"
                  aria-label={`User menu for ${user.name}`}
                >
                  <div className="profile-avatar" aria-hidden="true">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="user-name-text">{user.name}</span>
                  <ChevronDown size={14} className={cn('sel-chevron', { open: profileOpen })} />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-header">
                      <p className="profile-signed-as">{t('signed_in_as')}</p>
                      <p className="profile-email">{user.email}</p>
                    </div>
                    <div className="profile-menu-items">
                      <Link
                        href="/profile?tab=info"
                        className="profile-menu-item"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setMegaOpen(false);
                        }}
                      >
                        <User size={15} /> {t('profile')}
                      </Link>
                      <Link
                        href="/profile?tab=bookings"
                        className="profile-menu-item"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setMegaOpen(false);
                        }}
                      >
                        <Calendar size={15} /> {t('bookings')}
                      </Link>
                      <Link
                        href="/wishlist"
                        className="profile-menu-item"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setMegaOpen(false);
                        }}
                      >
                        <Heart size={15} /> Wishlist
                      </Link>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          className="profile-menu-item profile-menu-item--admin"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            setMegaOpen(false);
                          }}
                        >
                          <ShieldCheck size={15} /> Admin Panel
                        </Link>
                      )}
                    </div>
                    <hr className="profile-divider" />
                    <button
                      className="profile-logout"
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                      }}
                    >
                      <LogOut size={15} /> {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-buttons">
                <button
                  className="auth-sign-in"
                  type="button"
                  onClick={() => setAuthModal('login')}
                  aria-label="Sign in"
                >
                  {t('login')}
                </button>
                <button
                  className="auth-sign-up"
                  type="button"
                  onClick={() => setAuthModal('signup')}
                  aria-label="Create account"
                >
                  {t('signup')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <AuthModal
        type={authModal}
        onClose={() => setAuthModal(null)}
        onSwitch={(type) => setAuthModal(type)}
      />

      <LangCurrencyModal open={langModalOpen} onClose={() => setLangModalOpen(false)} />

      <CartSidebar open={cartOpen} onClose={() => setCartOpen(false)} />

      {/* Mobile tab bar */}
      <nav className="mob-tab-bar" aria-label="Mobile bottom navigation">
        {[
          { href: '/', icon: Home, label: 'Home' },
          { href: '/tours', icon: Map, label: 'Tours' },
          { href: '/wishlist', icon: Heart, label: 'Saved' },
          { href: '#lang', icon: Globe, label: 'Lang', onClick: () => setLangModalOpen(true) },
          {
            href: user ? '/profile' : '#',
            icon: User,
            label: user ? 'Profile' : 'Login',
            onClick: !user ? () => setAuthModal('login') : undefined,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive =
            !tab.href.startsWith('#') &&
            (tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={['mob-tab-item', isActive && 'mob-tab-active'].filter(Boolean).join(' ')}
              onClick={(e) => {
                if (tab.onClick) {
                  e.preventDefault();
                  tab.onClick();
                }
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={22} aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
