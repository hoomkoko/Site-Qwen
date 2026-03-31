'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useRecentlyViewed } from '@/context/RecentlyViewedContext';
import { destinationsApi, postsApi, toursApi } from '@/lib/api-client';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  Heart,
  Layers3,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  User,
  X,
} from 'lucide-react';

type DesktopPanel = 'experiences' | 'destinations' | 'plan' | null;
type MobileLayer = 'root' | 'experiences' | 'plan' | 'resources' | 'account';

const EXPERIENCE_LINKS = [
  {
    label: 'Sunset Cruises',
    description: 'Evening departures and dinner-led experiences.',
    href: '/tours?q=sunset',
  },
  {
    label: 'Private Yachts',
    description: 'High-intent private charters and premium escapes.',
    href: '/tours?q=private%20yacht',
  },
  {
    label: 'City Tours',
    description: 'Classic Istanbul first-timer routes and landmarks.',
    href: '/tours?q=city%20tour',
  },
  {
    label: 'Dinner Shows',
    description: 'Night experiences built around food and atmosphere.',
    href: '/tours?q=dinner',
  },
];

const QUICK_FILTER_LINKS = [
  { label: 'Under 3 hours', description: 'Fast booking decisions for tight itineraries.', href: '/tours?duration=short' },
  { label: 'Best for families', description: 'Low-friction picks with broad appeal.', href: '/tours?q=family' },
  { label: 'Tonight only', description: 'High-intent inventory for same-day browsing.', href: '/tours?q=tonight' },
  { label: 'Top rated', description: 'Review-led sorting for cautious buyers.', href: '/tours?sort=rating' },
];

const PLAN_LINKS = [
  {
    label: 'Day Trips',
    description: 'Short-format plans for travelers still shaping the day.',
    href: '/tours?duration=short',
  },
  {
    label: 'Multi-Day Packages',
    description: 'Bundle-led planning for users ready to commit to a route.',
    href: '/packages',
  },
  {
    label: 'Private Bookings',
    description: 'High-value private experiences and custom requests.',
    href: '/tours?q=private',
  },
];

const RESOURCE_LINKS = [
  { label: 'Travel Guides', href: '/blog' },
  { label: 'FAQ', href: '/faqs' },
  { label: 'Contact', href: '/contact' },
];

const RATES: Record<string, string> = {
  USD: 'Base currency',
  TRY: '1 USD = ₺32.40',
  EUR: '1 USD = €0.92',
  GBP: '1 USD = £0.79',
};

export default function Navbar() {
  const { t, lang, setLang, supportedLangs } = useI18n();
  const { currency, setCurrency, currencies } = useCurrency();
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const { items: recentlyViewedItems } = useRecentlyViewed();

  const [desktopPanel, setDesktopPanel] = useState<DesktopPanel>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [currOpen, setCurrOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModal, setAuthModal] = useState<'login' | 'signup' | null>(null);
  const [mobOpen, setMobOpen] = useState(false);
  const [mobileLayer, setMobileLayer] = useState<MobileLayer>('root');
  const [scrolled, setScrolled] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [featuredTours, setFeaturedTours] = useState<any[]>([]);
  const [featuredDestinations, setFeaturedDestinations] = useState<any[]>([]);

  const prevCartCount = useRef(cartCount);
  const drawerTouchStartX = useRef<number | null>(null);
  const drawerTouchEndX = useRef<number | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const isHomePage = pathname === '/';

  const activePrimaryNav =
    pathname.startsWith('/tours') || pathname.startsWith('/activities') ? 'experiences' :
    pathname.startsWith('/destinations') ? 'destinations' :
    pathname.startsWith('/collections') ? 'collections' :
    pathname.startsWith('/packages') ? 'plan' :
    null;

  const navRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const currRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (cartCount > prevCartCount.current) {
      setCartPulse(true);
      const timer = setTimeout(() => setCartPulse(false), 420);
      prevCartCount.current = cartCount;
      return () => clearTimeout(timer);
    }
    prevCartCount.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    setDesktopPanel(null);
    setLangOpen(false);
    setCurrOpen(false);
    setProfileOpen(false);
    setMobOpen(false);
    setMobileLayer('root');
  }, [pathname]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setDesktopPanel(null);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (currRef.current && !currRef.current.contains(e.target as Node)) setCurrOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDesktopPanel(null);
        setLangOpen(false);
        setCurrOpen(false);
        setProfileOpen(false);
        setMobOpen(false);
        setMobileLayer('root');
      }
    };
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('keydown', key);
    };
  }, []);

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

  const langNames: Record<string, string> = { en: 'English', tr: 'Türkçe', ru: 'Русский', es: 'Español', fr: 'Français' };
  const langFlags: Record<string, string> = {
    en: 'https://flagcdn.com/w20/gb.png',
    tr: 'https://flagcdn.com/w20/tr.png',
    ru: 'https://flagcdn.com/w20/ru.png',
    es: 'https://flagcdn.com/w20/es.png',
    fr: 'https://flagcdn.com/w20/fr.png',
  };
  const currSymbols: Record<string, string> = { USD: '$', TRY: '₺', EUR: '€', GBP: '£' };
  const currFlags: Record<string, string> = { USD: '🇺🇸', TRY: '🇹🇷', EUR: '🇪🇺', GBP: '🇬🇧' };

  useEffect(() => {
    postsApi.list({ limit: '4', status: 'published' }).then((res) => {
      const posts = res.posts || res || [];
<<<<<<< HEAD
      setRecentPosts(posts.filter((post: any) => post.status === 'published').slice(0, 4));
    }).catch(() => {});
=======
      setRecentPosts(posts.filter((p: any) => p.status === 'published').slice(0, 3));
    }).catch(() => { /* non-critical prefetch */ });
>>>>>>> d9feae202edcdae0ec187b35ebd1f751868f5795
  }, []);

  useEffect(() => {
    toursApi.list({ limit: '8', status: 'active', fields: 'light' }).then((res) => {
      const tours = res.tours || res || [];
<<<<<<< HEAD
      setFeaturedTours(Array.isArray(tours) ? tours.slice(0, 8) : []);
    }).catch(() => {});
=======
      setFeaturedTours(Array.isArray(tours) ? tours.slice(0, 3) : []);
    }).catch(() => { /* non-critical prefetch */ });
>>>>>>> d9feae202edcdae0ec187b35ebd1f751868f5795
  }, []);

  useEffect(() => {
    destinationsApi.list({ limit: '6' }).then((res) => {
      const destinations = res.destinations || res || [];
      setFeaturedDestinations(Array.isArray(destinations) ? destinations.slice(0, 6) : []);
    }).catch(() => {});
  }, []);

  const closeMob = useCallback(() => {
    setMobOpen(false);
    setMobileLayer('root');
  }, []);

  const navClass = `navbar${scrolled || !isHomePage ? ' scrolled' : ''}`;
  const searchVisible = !isHomePage || scrolled;

  const handleSearchSubmit = useCallback((event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const query = navSearch.trim();
    router.push(query ? `/tours?q=${encodeURIComponent(query)}` : '/tours');
    setDesktopPanel(null);
    closeMob();
  }, [closeMob, navSearch, router]);

  const handleDrawerTouchStart = useCallback((event: React.TouchEvent<HTMLDivElement>) => {
    drawerTouchStartX.current = event.touches[0]?.clientX ?? null;
    drawerTouchEndX.current = null;
  }, []);

  const handleDrawerTouchMove = useCallback((event: React.TouchEvent<HTMLDivElement>) => {
    drawerTouchEndX.current = event.touches[0]?.clientX ?? null;
  }, []);

  const handleDrawerTouchEnd = useCallback(() => {
    if (drawerTouchStartX.current === null || drawerTouchEndX.current === null) return;
    const delta = drawerTouchEndX.current - drawerTouchStartX.current;
    if (Math.abs(delta) > 70) closeMob();
  }, [closeMob]);

  const desktopDestinationCards = useMemo(() => {
    return featuredDestinations.map((destination: any, index) => ({
      id: destination.id || `${destination.name}-${index}`,
      name: destination.name,
      href: `/tours?q=${encodeURIComponent(destination.name)}`,
      image: destination.image || featuredTours[index]?.mainImage || featuredTours[index]?.image || '/images/1.jpg',
      count: Number(destination.tourCount || 0),
    }));
  }, [featuredDestinations, featuredTours]);

  const recentlyViewedPreview = recentlyViewedItems.slice(0, 4);

  const desktopPanelLabel =
    desktopPanel === 'experiences' ? 'Experiences navigation' :
    desktopPanel === 'destinations' ? 'Destinations navigation' :
    desktopPanel === 'plan' ? 'Planning navigation' :
    undefined;

  const mobilePanelOrder: MobileLayer[] = ['root', 'experiences', 'plan', 'resources', 'account'];

  const mobileDrawer = useMemo(() => (
    <>
      <div className={`mob-overlay${mobOpen ? ' mob-overlay--open' : ''}`} onClick={closeMob} aria-hidden="true" />
      <div
        className={`mob-fullscreen${mobOpen ? ' mob-fullscreen--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        onTouchStart={handleDrawerTouchStart}
        onTouchMove={handleDrawerTouchMove}
        onTouchEnd={handleDrawerTouchEnd}
      >
        <div className="mob-fs-header">
          <Image src="/logolar/SealandLogo.png" alt="SeaLand Trip" width={120} height={32} style={{ objectFit: 'contain' }} />
          <button className="mob-fs-close" onClick={closeMob} aria-label="Close menu">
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
            <button className="mob-fs-logout" onClick={() => { logout(); closeMob(); }}>
              <LogOut size={13} /> Logout
            </button>
          </div>
        ) : (
          <div className="mob-fs-auth">
            <button className="mob-fs-login" onClick={() => { setAuthModal('login'); closeMob(); }}>{t('login')}</button>
            <button className="mob-fs-signup" onClick={() => { setAuthModal('signup'); closeMob(); }}>{t('signup')}</button>
          </div>
        )}

        <div className="mob-fs-panels" style={{ transform: `translateX(-${mobilePanelOrder.indexOf(mobileLayer) * 100}%)` }}>
          <div className="mob-fs-panel">
            <nav className="mob-fs-nav" aria-label="Mobile navigation">
              <Link href="/tours" className="mob-fs-link" onClick={closeMob}>
                <span className="mob-fs-icon"><Search size={18} /></span>
                Search experiences
              </Link>
              <button className="mob-fs-link mob-fs-link--accordion" onClick={() => setMobileLayer('experiences')}>
                <span className="mob-fs-icon"><Compass size={18} /></span>
                Experiences
                <ChevronRight size={15} className="mob-fs-chevron open" />
              </button>
              <Link href="/destinations" className="mob-fs-link" onClick={closeMob}>
                <span className="mob-fs-icon"><MapPin size={18} /></span>
                Destinations
              </Link>
              <Link href="/collections" className="mob-fs-link" onClick={closeMob}>
                <span className="mob-fs-icon"><Layers3 size={18} /></span>
                Collections
              </Link>
              <button className="mob-fs-link mob-fs-link--accordion" onClick={() => setMobileLayer('plan')}>
                <span className="mob-fs-icon"><Sparkles size={18} /></span>
                Plan
                <ChevronRight size={15} className="mob-fs-chevron open" />
              </button>
              <button className="mob-fs-link mob-fs-link--accordion" onClick={() => setMobileLayer('resources')}>
                <span className="mob-fs-icon"><BookOpen size={18} /></span>
                Resources
                <ChevronRight size={15} className="mob-fs-chevron open" />
              </button>
              <button className="mob-fs-link mob-fs-link--accordion" onClick={() => setMobileLayer('account')}>
                <span className="mob-fs-icon"><User size={18} /></span>
                Account
                <ChevronRight size={15} className="mob-fs-chevron open" />
              </button>
              {isAdmin && (
                <Link href="/admin" className="mob-fs-link mob-fs-link--admin" onClick={closeMob}>
                  <span className="mob-fs-icon"><ShieldCheck size={18} /></span>
                  Admin panel
                </Link>
              )}
            </nav>

            {recentlyViewedPreview.length > 0 && (
              <div className="mob-fs-recent">
                <div className="mob-fs-sel-label">Recently viewed</div>
                <div className="mob-fs-recent-list">
                  {recentlyViewedPreview.map((item) => (
                    <Link key={item.id} href={item.href} className="mob-fs-recent-link" onClick={closeMob}>
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mob-fs-panel">
            <div className="mob-fs-panel-head">
              <button className="mob-fs-back" onClick={() => setMobileLayer('root')}>
                <ArrowLeft size={16} />
                Back
              </button>
              <span>Experiences</span>
            </div>
            <div className="mob-fs-panel-body">
              {EXPERIENCE_LINKS.map((item) => (
                <Link key={item.label} href={item.href} className="mob-fs-subcard" onClick={closeMob}>
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                </Link>
              ))}
              <div className="mob-fs-sel-label">Quick filters</div>
              {QUICK_FILTER_LINKS.map((item) => (
                <Link key={item.label} href={item.href} className="mob-fs-sublink" onClick={closeMob}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mob-fs-panel">
            <div className="mob-fs-panel-head">
              <button className="mob-fs-back" onClick={() => setMobileLayer('root')}>
                <ArrowLeft size={16} />
                Back
              </button>
              <span>Plan</span>
            </div>
            <div className="mob-fs-panel-body">
              {PLAN_LINKS.map((item) => (
                <Link key={item.label} href={item.href} className="mob-fs-subcard" onClick={closeMob}>
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mob-fs-panel">
            <div className="mob-fs-panel-head">
              <button className="mob-fs-back" onClick={() => setMobileLayer('root')}>
                <ArrowLeft size={16} />
                Back
              </button>
              <span>Resources</span>
            </div>
            <div className="mob-fs-panel-body">
              {RESOURCE_LINKS.map((item) => (
                <Link key={item.label} href={item.href} className="mob-fs-sublink" onClick={closeMob}>
                  {item.label}
                </Link>
              ))}
              {recentPosts.map((post: any) => (
                <Link key={post.id} href={`/blog/${post.slug}`} className="mob-fs-subcard" onClick={closeMob}>
                  <strong>{post.title}</strong>
                  <span>Latest from the travel guide</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mob-fs-panel">
            <div className="mob-fs-panel-head">
              <button className="mob-fs-back" onClick={() => setMobileLayer('root')}>
                <ArrowLeft size={16} />
                Back
              </button>
              <span>Account</span>
            </div>
            <div className="mob-fs-panel-body">
              {user ? (
                <>
                  <Link href="/profile?tab=bookings" className="mob-fs-sublink" onClick={closeMob}>My bookings</Link>
                  <Link href="/wishlist" className="mob-fs-sublink" onClick={closeMob}>Wishlist</Link>
                  <Link href="/profile?tab=info" className="mob-fs-sublink" onClick={closeMob}>Profile</Link>
                  {isAdmin && <Link href="/admin" className="mob-fs-sublink" onClick={closeMob}>Admin panel</Link>}
                  <button className="mob-fs-link mob-fs-link--logout" onClick={() => { logout(); closeMob(); }}>
                    <span className="mob-fs-icon"><LogOut size={18} /></span>
                    Logout
                  </button>
                </>
              ) : (
                <div className="mob-fs-auth-stack">
                  <button className="mob-fs-login" onClick={() => { setAuthModal('login'); closeMob(); }}>{t('login')}</button>
                  <button className="mob-fs-signup" onClick={() => { setAuthModal('signup'); closeMob(); }}>{t('signup')}</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mob-fs-selectors">
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Language</div>
            <div className="mob-fs-pills">
              {supportedLangs.map((entry) => (
                <button key={entry} className={`mob-fs-pill${lang === entry ? ' active' : ''}`} onClick={() => setLang(entry)}>
                  <img src={langFlags[entry]} alt={langNames[entry]} className="sel-flag-img" style={{ marginRight: 6 }} />
                  {langNames[entry]}
                </button>
              ))}
            </div>
          </div>
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Currency</div>
            <div className="mob-fs-pills">
              {currencies.map((entry) => (
                <button key={entry} className={`mob-fs-pill${currency === entry ? ' active' : ''}`} onClick={() => setCurrency(entry)}>
                  {currSymbols[entry]} {entry}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  ), [
    closeMob,
    currency,
    currencies,
    handleDrawerTouchEnd,
    handleDrawerTouchMove,
    handleDrawerTouchStart,
    isAdmin,
    lang,
    logout,
    mobileLayer,
    mobOpen,
    recentPosts,
    recentlyViewedPreview,
    setCurrency,
    setLang,
    supportedLangs,
    t,
    user,
  ]);

  return (
    <>
      <a href="#main-content" className="skip-to-content">Skip to main content</a>

      <nav className="navbar-mobile" aria-label="Mobile navigation header">
        <a href="https://wa.me/905439366370" target="_blank" rel="noopener noreferrer" className="mob-phone-strip">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          <span>+90 543 936 63 70</span>
          <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>Chat on WhatsApp</span>
        </a>
        <div className="mob-topbar">
          <Link href="/" onClick={closeMob} aria-label="Go to homepage">
            <img src="/logolar/SealandLogo.png" alt="SeaLand Trip" />
          </Link>
          <div className="mob-topbar-right">
            <Link href="/tours" className="mob-icon-btn" aria-label="Search experiences" onClick={closeMob}>
              <Search size={20} color="white" />
            </Link>
            <button className="mob-icon-btn" onClick={() => setCartOpen(true)} aria-label={`Shopping cart, ${cartCount} items`}>
              <ShoppingCart size={20} color="white" />
              {cartCount > 0 && <span className={`mob-badge${cartPulse ? ' pulse' : ''}`} aria-live="polite">{cartCount}</span>}
            </button>
            <button
              className={`mob-burger${mobOpen ? ' open' : ''}`}
              onClick={() => setMobOpen((open) => !open)}
              aria-label={mobOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobOpen}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
        {mobileDrawer}
      </nav>

      <header className={navClass} role="banner">
        <div className="container nav-shell" ref={navRef}>
          <div className="nav-left">
            <div className="logo">
              <Link href="/" onClick={() => setDesktopPanel(null)} aria-label="SeaLand Trip — go to homepage">
                <Image src="/logolar/SealandLogo.png" alt="SeaLand Trip Logo" width={160} height={40} priority className="logo-img" />
              </Link>
            </div>

            <nav className="nav-primary" aria-label="Primary navigation">
              <button
                className={`nav-primary__item${desktopPanel === 'experiences' || activePrimaryNav === 'experiences' ? ' is-active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDesktopPanel((current) => current === 'experiences' ? null : 'experiences');
                }}
                aria-expanded={desktopPanel === 'experiences'}
                aria-haspopup="true"
                aria-label="Open experiences navigation"
              >
                Experiences
                <ChevronDown size={15} className={`discover-chevron${desktopPanel === 'experiences' ? ' open' : ''}`} />
              </button>

              <button
                className={`nav-primary__item${desktopPanel === 'destinations' || activePrimaryNav === 'destinations' ? ' is-active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDesktopPanel((current) => current === 'destinations' ? null : 'destinations');
                }}
                aria-expanded={desktopPanel === 'destinations'}
                aria-haspopup="true"
                aria-label="Open destinations navigation"
              >
                Destinations
                <ChevronDown size={15} className={`discover-chevron${desktopPanel === 'destinations' ? ' open' : ''}`} />
              </button>

              <Link href="/collections" className={`nav-primary__link${activePrimaryNav === 'collections' ? ' is-active' : ''}`}>
                Collections
              </Link>

              <button
                className={`nav-primary__item${desktopPanel === 'plan' || activePrimaryNav === 'plan' ? ' is-active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDesktopPanel((current) => current === 'plan' ? null : 'plan');
                }}
                aria-expanded={desktopPanel === 'plan'}
                aria-haspopup="true"
                aria-label="Open planning navigation"
              >
                Plan
                <ChevronDown size={15} className={`discover-chevron${desktopPanel === 'plan' ? ' open' : ''}`} />
              </button>
            </nav>
          </div>

          {searchVisible && (
            <form className="nav-search-pill" role="search" onSubmit={handleSearchSubmit}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={navSearch}
                onChange={(event) => setNavSearch(event.target.value)}
                placeholder="Search cruises, private yachts, city tours..."
                aria-label="Search experiences"
              />
              <button type="submit">Search</button>
            </form>
          )}

          <div className="nav-actions">
            <a href="https://wa.me/905439366370" target="_blank" rel="noopener noreferrer" className="nav-whatsapp-btn" aria-label="Chat on WhatsApp">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              +90 543 936 63 70
            </a>

            <div className="header-selectors">
              <div className="selector-wrapper" ref={langRef}>
                <button
                  className={`selector-trigger${langOpen ? ' open' : ''}`}
                  onClick={(e) => { e.stopPropagation(); setLangOpen((open) => !open); setCurrOpen(false); setProfileOpen(false); }}
                  aria-expanded={langOpen}
                  aria-haspopup="listbox"
                  aria-label={`Language: ${langNames[lang]}`}
                >
                  <img src={langFlags[lang]} alt={langNames[lang]} className="sel-flag-img" />
                  <span className="sel-lang-name">{langNames[lang]}</span>
                  <ChevronDown size={11} className={`sel-chevron${langOpen ? ' open' : ''}`} />
                </button>
                {langOpen && (
                  <div className="selector-dropdown" role="listbox" aria-label="Select language">
                    {supportedLangs.map((entry) => (
                      <button
                        key={entry}
                        role="option"
                        aria-selected={entry === lang}
                        className={`selector-item${entry === lang ? ' active' : ''}`}
                        onClick={() => { setLang(entry); setLangOpen(false); }}
                      >
                        <img src={langFlags[entry]} alt={langNames[entry]} className="sel-flag-img" />
                        <span className="sel-item-name">{langNames[entry]}</span>
                        {entry === lang && <span className="sel-item-check" aria-hidden="true">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="selector-wrapper" ref={currRef}>
                <button
                  className={`selector-trigger${currOpen ? ' open' : ''}`}
                  onClick={(e) => { e.stopPropagation(); setCurrOpen((open) => !open); setLangOpen(false); setProfileOpen(false); }}
                  aria-expanded={currOpen}
                  aria-haspopup="listbox"
                  aria-label={`Currency: ${currency}`}
                >
                  <span className="sel-symbol">{currSymbols[currency]}</span>
                  <span className="sel-code">{currency}</span>
                  <ChevronDown size={11} className={`sel-chevron${currOpen ? ' open' : ''}`} />
                </button>
                {currOpen && (
                  <div className="selector-dropdown selector-dropdown--wide" role="listbox" aria-label="Select currency">
                    {currencies.map((entry) => (
                      <button
                        key={entry}
                        role="option"
                        aria-selected={entry === currency}
                        className={`selector-item${entry === currency ? ' active' : ''}`}
                        onClick={() => { setCurrency(entry); setCurrOpen(false); }}
                      >
                        <span className="sel-item-flag">{currFlags[entry]}</span>
                        <span className="sel-item-name">{entry} <span className="sel-item-sym">{currSymbols[entry]}</span></span>
                        <span className="sel-item-rate">{RATES[entry] || ''}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Link href="/wishlist" className="nav-icon-btn" aria-label="View wishlist" onClick={() => setDesktopPanel(null)}>
              <Heart size={20} />
            </Link>

            <div className="cart-wrapper">
              <button className="nav-icon-btn" onClick={() => setCartOpen(true)} aria-label={`Shopping cart, ${cartCount} item${cartCount !== 1 ? 's' : ''}`}>
                <ShoppingCart size={20} />
                {cartCount > 0 && <span className={`cart-badge${cartPulse ? ' pulse' : ''}`} aria-live="polite" aria-atomic="true">{cartCount}</span>}
              </button>
            </div>

            {user ? (
              <div className="user-profile-dropdown" ref={profileRef}>
                <button
                  className="profile-toggle"
                  onClick={(e) => { e.stopPropagation(); setProfileOpen((open) => !open); setLangOpen(false); setCurrOpen(false); }}
                  aria-expanded={profileOpen}
                  aria-haspopup="true"
                  aria-label={`User menu for ${user.name}`}
                >
                  <div className="profile-avatar" aria-hidden="true">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="user-name-text">{user.name}</span>
                  <ChevronDown size={14} className={`sel-chevron${profileOpen ? ' open' : ''}`} />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-header">
                      <p className="profile-signed-as">{t('signed_in_as')}</p>
                      <p className="profile-email">{user.email}</p>
                    </div>
                    <div className="profile-menu-items">
                      <Link href="/profile?tab=info" className="profile-menu-item" role="menuitem" onClick={() => { setProfileOpen(false); setDesktopPanel(null); }}><User size={15} /> {t('profile')}</Link>
                      <Link href="/profile?tab=bookings" className="profile-menu-item" role="menuitem" onClick={() => { setProfileOpen(false); setDesktopPanel(null); }}><Calendar size={15} /> {t('bookings')}</Link>
                      <Link href="/wishlist" className="profile-menu-item" role="menuitem" onClick={() => { setProfileOpen(false); setDesktopPanel(null); }}><Heart size={15} /> Wishlist</Link>
                      {isAdmin && (
                        <Link href="/admin" className="profile-menu-item profile-menu-item--admin" role="menuitem" onClick={() => { setProfileOpen(false); setDesktopPanel(null); }}>
                          <ShieldCheck size={15} /> Admin Panel
                        </Link>
                      )}
                    </div>
                    <hr className="profile-divider" />
                    <button className="profile-logout" role="menuitem" onClick={() => { logout(); setProfileOpen(false); }}>
                      <LogOut size={15} /> {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-buttons">
                <button className="auth-sign-in" onClick={() => setAuthModal('login')} aria-label="Sign in">{t('login')}</button>
                <button className="auth-sign-up" onClick={() => setAuthModal('signup')} aria-label="Create account">{t('signup')}</button>
              </div>
            )}
          </div>

          {desktopPanel && (
            <div className="nav-panel" role="dialog" aria-label={desktopPanelLabel}>
              {desktopPanel === 'experiences' && (
                <div className="nav-panel__content nav-panel__content--experiences">
                  <div className="nav-panel__column">
                    <div className="nav-panel__eyebrow">Featured categories</div>
                    <div className="nav-panel__feature-grid">
                      {EXPERIENCE_LINKS.map((item, index) => (
                        <Link key={item.label} href={item.href} className="nav-panel__feature-card" onClick={() => setDesktopPanel(null)}>
                          <img src={featuredTours[index]?.mainImage || featuredTours[index]?.image || '/images/1.jpg'} alt={item.label} loading="lazy" />
                          <div>
                            <strong>{item.label}</strong>
                            <span>{item.description}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="nav-panel__column">
                    <div className="nav-panel__eyebrow">Popular destinations</div>
                    <div className="nav-panel__list">
                      {desktopDestinationCards.map((destination) => (
                        <Link key={destination.id} href={destination.href} className="nav-panel__list-link" onClick={() => setDesktopPanel(null)}>
                          <span>{destination.name}</span>
                          <em>{destination.count > 0 ? `${destination.count} experiences` : 'Browse destination'}</em>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="nav-panel__column">
                    <div className="nav-panel__eyebrow">Quick-start filters</div>
                    <div className="nav-panel__stack">
                      {QUICK_FILTER_LINKS.map((item) => (
                        <Link key={item.label} href={item.href} className="nav-panel__tile" onClick={() => setDesktopPanel(null)}>
                          <strong>{item.label}</strong>
                          <span>{item.description}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {recentlyViewedPreview.length > 0 && (
                    <div className="nav-panel__recent-row">
                      <div className="nav-panel__eyebrow">Recently viewed</div>
                      <div className="nav-panel__recent-list">
                        {recentlyViewedPreview.map((item) => (
                          <Link key={item.id} href={item.href} className="nav-panel__recent-card" onClick={() => setDesktopPanel(null)}>
                            {item.image ? <img src={item.image} alt={item.title} loading="lazy" /> : <div className="nav-panel__recent-fallback" />}
                            <span>{item.title}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {desktopPanel === 'destinations' && (
                <div className="nav-panel__content nav-panel__content--destinations">
                  <div className="nav-panel__header">
                    <div>
                      <div className="nav-panel__eyebrow">Destination browse</div>
                      <h4>Visual browse by place</h4>
                    </div>
                    <Link href="/destinations" className="nav-panel__header-link" onClick={() => setDesktopPanel(null)}>
                      Open all destinations
                      <ArrowRight size={14} />
                    </Link>
                  </div>

                  <div className="nav-panel__destination-grid">
                    {desktopDestinationCards.map((destination) => (
                      <Link key={destination.id} href={destination.href} className="nav-panel__destination-card" onClick={() => setDesktopPanel(null)}>
                        <img src={destination.image} alt={destination.name} loading="lazy" />
                        <div>
                          <strong>{destination.name}</strong>
                          <span>{destination.count > 0 ? `${destination.count} experiences` : 'Browse this destination'}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {desktopPanel === 'plan' && (
                <div className="nav-panel__content nav-panel__content--plan">
                  <div className="nav-panel__header">
                    <div>
                      <div className="nav-panel__eyebrow">Planning flows</div>
                      <h4>Entry points built around trip shape</h4>
                    </div>
                  </div>

                  <div className="nav-panel__plan-grid">
                    {PLAN_LINKS.map((item) => (
                      <Link key={item.label} href={item.href} className="nav-panel__plan-card" onClick={() => setDesktopPanel(null)}>
                        <strong>{item.label}</strong>
                        <span>{item.description}</span>
                      </Link>
                    ))}
                  </div>

                  <div className="nav-panel__resources-strip">
                    {RESOURCE_LINKS.map((item) => (
                      <Link key={item.label} href={item.href} className="nav-panel__resource-link" onClick={() => setDesktopPanel(null)}>
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <AuthModal type={authModal} onClose={() => setAuthModal(null)} onSwitch={(type) => setAuthModal(type)} />
      <CartSidebar open={cartOpen} onClose={() => setCartOpen(false)} />

      <nav className="mob-tab-bar" aria-label="Mobile bottom navigation">
        <Link href="/tours" className={`mob-tab-item${pathname.startsWith('/tours') ? ' mob-tab-active' : ''}`} aria-current={pathname.startsWith('/tours') ? 'page' : undefined}>
          <Search size={22} aria-hidden="true" />
          <span>Search</span>
        </Link>
        <Link href="/wishlist" className={`mob-tab-item${pathname.startsWith('/wishlist') ? ' mob-tab-active' : ''}`} aria-current={pathname.startsWith('/wishlist') ? 'page' : undefined}>
          <Heart size={22} aria-hidden="true" />
          <span>Wishlist</span>
        </Link>
        <button type="button" className="mob-tab-item mob-tab-item--button" onClick={() => setCartOpen(true)} aria-label={`Open cart with ${cartCount} items`}>
          <ShoppingCart size={22} aria-hidden="true" />
          {cartCount > 0 && <span className="mob-tab-item__badge">{cartCount}</span>}
          <span>Cart</span>
        </button>
        {user ? (
          <Link href="/profile?tab=bookings" className={`mob-tab-item${pathname.startsWith('/profile') ? ' mob-tab-active' : ''}`} aria-current={pathname.startsWith('/profile') ? 'page' : undefined}>
            <Calendar size={22} aria-hidden="true" />
            <span>Bookings</span>
          </Link>
        ) : (
          <button type="button" className="mob-tab-item mob-tab-item--button" onClick={() => setAuthModal('login')}>
            <User size={22} aria-hidden="true" />
            <span>Login</span>
          </button>
        )}
      </nav>
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false }) as any;
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

function AuthModal({ type, onClose, onSwitch }: { type: 'login' | 'signup' | null; onClose: () => void; onSwitch: (t: 'login' | 'signup') => void }) {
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
    <div className="modal-overlay" style={{ display: 'flex' }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content glass" onClick={(e) => e.stopPropagation()}>
        <button className="close-modal" onClick={onClose} aria-label="Close"><X size={24} /></button>
        <div className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '0.5rem' }}>
              {isLogin ? t('welcome_back') : t('create_account')}
            </h2>
            <p style={{ color: '#666' }}>{isLogin ? t('signin_to_manage') : t('join_exclusive')}</p>
          </div>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {!isLogin && (
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('full_name')}</label>
                <input type="text" name="name" placeholder="John Doe" required style={{ padding: '1rem', borderRadius: '15px', border: '1px solid #ddd', outline: 'none' }} />
              </div>
            )}
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('email_address')}</label>
              <input type="email" name="email" placeholder="name@example.com" required style={{ padding: '1rem', borderRadius: '15px', border: '1px solid #ddd', outline: 'none' }} />
            </div>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>Password</label>
              <input type="password" name="password" placeholder="••••••••" required style={{ padding: '1rem', borderRadius: '15px', border: '1px solid #ddd', outline: 'none' }} />
            </div>
            {!isLogin && HCAPTCHA_SITE_KEY && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <HCaptcha sitekey={HCAPTCHA_SITE_KEY} onVerify={onCaptchaVerify} onExpire={onCaptchaExpire} ref={captchaRef as any} />
              </div>
            )}
            {error && <p style={{ color: '#ef4444', textAlign: 'center', fontSize: '0.9rem' }}>{error}</p>}
            {success && <p style={{ color: '#22c55e', textAlign: 'center', fontSize: '0.9rem' }}>{success}</p>}
            <button type="submit" className="btn btn-primary" style={{ padding: '1.2rem', fontWeight: 700 }}>
              {isLogin ? t('login') : t('signup')}
            </button>
          </form>
          <p style={{ textAlign: 'center', color: '#666' }}>
            {isLogin ? t('no_account') : t('already_account')}{' '}
            <button
              onClick={() => { setError(''); setSuccess(''); onSwitch(isLogin ? 'signup' : 'login'); }}
              style={{ color: 'var(--primary)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              {isLogin ? t('signup') : t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function CartSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { cart, removeFromCart } = useCart();
  const { formatPrice } = useCurrency();

  if (!open) return null;

  const total = cart.reduce((sum: number, item: any) => sum + (item.total || 0), 0);

  return (
    <>
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.3)', zIndex: 10000 }} onClick={onClose} />
      <div style={{ position: 'fixed', top: 0, right: 0, width: '420px', maxWidth: '100vw', height: '100vh', background: 'white', boxShadow: '-20px 0 60px rgba(0,0,0,0.15)', zIndex: 10001, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '2rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)' }}>{t('my_cart')}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '4rem' }}>{t('empty_cart')}</p>
          ) : (
            cart.map((item: any) => (
              <div key={item.cartId} className="cart-item" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <Image src={item.image || '/images/1.jpg'} alt={item.title || 'Tour'} width={80} height={80} style={{ borderRadius: '15px', objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '0.95rem', marginBottom: '0.2rem' }}>{item.title}</h4>
                  <p style={{ fontSize: '0.8rem', color: '#666' }}>{item.date} • {item.adults} {t('adults_plural')}</p>
                  <strong style={{ color: 'var(--primary)' }}>{formatPrice(item.total)}</strong>
                </div>
                <button onClick={() => removeFromCart(item.cartId)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div style={{ padding: '2rem', borderTop: '1px solid #eee', background: '#f8f9fa' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <span>{t('total_amount')}:</span>
              <strong style={{ fontSize: '1.5rem', color: 'var(--secondary)' }}>{formatPrice(total)}</strong>
            </div>
            <Link href="/checkout" className="btn btn-primary" style={{ width: '100%', padding: '1.2rem', textDecoration: 'none', display: 'block', textAlign: 'center' }} onClick={onClose}>
              {t('checkout_now')}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}