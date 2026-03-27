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
import { postsApi, toursApi } from '@/lib/api-client';
import {
  ChevronDown, Heart, ShoppingCart, X, User, Calendar,
  ShieldCheck, LogOut, ArrowRight, Home, Map,
  Compass, Gift, Zap, Building2, Car, BookOpen, ChevronRight,
} from 'lucide-react';

const TAB_ICONS: Record<string, React.ReactNode> = {
  tours:       <Compass   size={15} />,
  packages:    <Gift      size={15} />,
  activities:  <Zap       size={15} />,
  hotels:      <Building2 size={15} />,
  rental_cars: <Car       size={15} />,
  blog:        <BookOpen  size={15} />,
};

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

  const [megaOpen, setMegaOpen] = useState(false);
  const [megaTab, setMegaTab] = useState('tours');
  const [langOpen, setLangOpen] = useState(false);
  const [currOpen, setCurrOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModal, setAuthModal] = useState<'login' | 'signup' | null>(null);
  const [mobOpen, setMobOpen] = useState(false);
  const [mobExpanded, setMobExpanded] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const prevCartCount = useRef(cartCount);

  const pathname = usePathname();
  const router = useRouter();
  const isHomePage = pathname === '/';

  const activeSection =
    pathname.startsWith('/tours')       ? 'tours'       :
    pathname.startsWith('/blog')        ? 'blog'        :
    pathname.startsWith('/activities')  ? 'activities'  :
    pathname.startsWith('/hotels')      ? 'hotels'      :
    pathname.startsWith('/rental_cars') ? 'rental_cars' :
    null;

  useEffect(() => { if (activeSection) setMegaTab(activeSection); }, [activeSection]);

  const megaRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const currRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  /* scroll listener — always fixed, glass on scroll */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* cart pulse on count increase */
  useEffect(() => {
    if (cartCount > prevCartCount.current) {
      setCartPulse(true);
      const timer = setTimeout(() => setCartPulse(false), 420);
      prevCartCount.current = cartCount;
      return () => clearTimeout(timer);
    }
    prevCartCount.current = cartCount;
  }, [cartCount]);

  /* close everything on route change */
  useEffect(() => {
    setMegaOpen(false); setLangOpen(false);
    setCurrOpen(false); setProfileOpen(false); setMobOpen(false);
  }, [pathname]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) setMegaOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (currRef.current && !currRef.current.contains(e.target as Node)) setCurrOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false); setLangOpen(false);
        setCurrOpen(false); setProfileOpen(false); setMobOpen(false);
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

  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [featuredTours, setFeaturedTours] = useState<any[]>([]);

  useEffect(() => {
    postsApi.list({ limit: '3', status: 'published' }).then(res => {
      const posts = res.posts || res || [];
      setRecentPosts(posts.filter((p: any) => p.status === 'published').slice(0, 3));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    toursApi.list({ limit: '3', status: 'active' }).then(res => {
      const tours = res.tours || res || [];
      setFeaturedTours(Array.isArray(tours) ? tours.slice(0, 3) : []);
    }).catch(() => {});
  }, []);

  const closeMob = useCallback(() => setMobOpen(false), []);
  const navClass = `navbar${scrolled || !isHomePage ? ' scrolled' : ''}`;

  /* ─── Mobile full-screen drawer ─── */
  const mobileDrawer = useMemo(() => (
    <>
      <div
        className={`mob-overlay${mobOpen ? ' mob-overlay--open' : ''}`}
        onClick={closeMob}
        aria-hidden="true"
      />
      <div
        className={`mob-fullscreen${mobOpen ? ' mob-fullscreen--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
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

        <nav className="mob-fs-nav" aria-label="Mobile navigation">
          {/* Tours accordion */}
          <button
            className="mob-fs-link mob-fs-link--accordion"
            onClick={() => setMobExpanded(e => e === 'tours' ? null : 'tours')}
            aria-expanded={mobExpanded === 'tours'}
          >
            <span className="mob-fs-icon"><Compass size={18} /></span>
            {t('mega_tours')}
            <ChevronRight size={15} className={`mob-fs-chevron${mobExpanded === 'tours' ? ' open' : ''}`} />
          </button>
          <div className={`mob-fs-sub${mobExpanded === 'tours' ? ' open' : ''}`}>
            <Link href="/tours?category=Sunset%20Cruises" className="mob-fs-sublink" onClick={closeMob}>{t('sunset_cruises')}</Link>
            <Link href="/tours?category=Dinner%20Shows" className="mob-fs-sublink" onClick={closeMob}>{t('dinner_shows')}</Link>
            <Link href="/tours?category=City%20Tours" className="mob-fs-sublink" onClick={closeMob}>{t('city_tours')}</Link>
            <Link href="/tours?category=Private%20Yachts" className="mob-fs-sublink" onClick={closeMob}>{t('private_yachts')}</Link>
            <Link href="/tours" className="mob-fs-sublink mob-fs-sublink--all" onClick={closeMob}>View all tours <ArrowRight size={11} /></Link>
          </div>

          {/* Blog accordion */}
          <button
            className="mob-fs-link mob-fs-link--accordion"
            onClick={() => setMobExpanded(e => e === 'blog' ? null : 'blog')}
            aria-expanded={mobExpanded === 'blog'}
          >
            <span className="mob-fs-icon"><BookOpen size={18} /></span>
            {t('mega_blog')}
            <ChevronRight size={15} className={`mob-fs-chevron${mobExpanded === 'blog' ? ' open' : ''}`} />
          </button>
          <div className={`mob-fs-sub${mobExpanded === 'blog' ? ' open' : ''}`}>
            {recentPosts.slice(0, 3).map((p: any) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="mob-fs-sublink" onClick={closeMob}>{p.title}</Link>
            ))}
            <Link href="/blog" className="mob-fs-sublink mob-fs-sublink--all" onClick={closeMob}>View all posts <ArrowRight size={11} /></Link>
          </div>

          <Link href="/activities" className="mob-fs-link" onClick={closeMob}>
            <span className="mob-fs-icon"><Zap size={18} /></span>{t('mega_activities')}
          </Link>
          <Link href="/hotels" className="mob-fs-link" onClick={closeMob}>
            <span className="mob-fs-icon"><Building2 size={18} /></span>{t('mega_hotels')}
          </Link>
          <Link href="/about" className="mob-fs-link" onClick={closeMob}>
            <span className="mob-fs-icon"><User size={18} /></span>About
          </Link>
          {isAdmin && (
            <Link href="/admin" className="mob-fs-link mob-fs-link--admin" onClick={closeMob}>
              <span className="mob-fs-icon"><ShieldCheck size={18} /></span>Admin Panel
            </Link>
          )}
        </nav>

        <div className="mob-fs-selectors">
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Language</div>
            <div className="mob-fs-pills">
              {supportedLangs.map(l => (
                <button key={l} className={`mob-fs-pill${lang === l ? ' active' : ''}`} onClick={() => setLang(l)}>
                  <img src={langFlags[l]} alt={langNames[l]} className="sel-flag-img" style={{ marginRight: 6 }} />{langNames[l]}
                </button>
              ))}
            </div>
          </div>
          <div className="mob-fs-sel-group">
            <div className="mob-fs-sel-label">Currency</div>
            <div className="mob-fs-pills">
              {currencies.map(c => (
                <button key={c} className={`mob-fs-pill${currency === c ? ' active' : ''}`} onClick={() => setCurrency(c)}>
                  {currSymbols[c]} {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [mobOpen, mobExpanded, user, lang, currency, isAdmin, recentPosts, t]);

  return (
    <>
      {/* Skip to content */}
      <a href="#main-content" className="skip-to-content">Skip to main content</a>

      {/* ── MOBILE NAVBAR ── */}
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
            <button
              className="mob-icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping cart, ${cartCount} items`}
            >
              <ShoppingCart size={20} color="white" />
              {cartCount > 0 && (
                <span className={`mob-badge${cartPulse ? ' pulse' : ''}`} aria-live="polite">{cartCount}</span>
              )}
            </button>
            <button
              className={`mob-burger${mobOpen ? ' open' : ''}`}
              onClick={() => setMobOpen(o => !o)}
              aria-label={mobOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobOpen}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
        {mobileDrawer}
      </nav>

      {/* ── DESKTOP NAVBAR ── */}
      <header className={navClass} role="banner">
        <div className="container">
          <div className="nav-left">
            <div className="logo">
              <Link href="/" onClick={() => setMegaOpen(false)} aria-label="SeaLand Trip — go to homepage">
                <Image src="/logolar/SealandLogo.png" alt="SeaLand Trip Logo" width={160} height={40} priority className="logo-img" />
              </Link>
            </div>
            <div className="discover-dropdown-wrapper" ref={megaRef}>
              <button
                className={`discover-toggle-btn${activeSection ? ' discover-active' : ''}`}
                onClick={(e) => { e.stopPropagation(); setMegaOpen(o => !o); }}
                aria-expanded={megaOpen}
                aria-haspopup="true"
                aria-label="Open site navigation"
              >
                {t('discover')}
                <ChevronDown size={15} className={`discover-chevron${megaOpen ? ' open' : ''}`} />
                {activeSection && <span className="discover-active-dot" aria-hidden="true" />}
              </button>

              <div className={`mega-menu${megaOpen ? ' active' : ''}`} role="navigation" aria-label="Site navigation">
                <div className="mega-menu-content">
                  <div className="mega-tabs" role="tablist">
                    {[
                      { key: 'tours',       label: t('mega_tours') },
                      { key: 'packages',    label: t('mega_packages') },
                      { key: 'activities',  label: t('mega_activities') },
                      { key: 'hotels',      label: t('mega_hotels') },
                      { key: 'rental_cars', label: t('mega_rental_cars') },
                      { key: 'blog',        label: t('mega_blog') },
                    ].map(tab => (
                      <button
                        key={tab.key}
                        role="tab"
                        aria-selected={megaTab === tab.key}
                        className={`mega-tab-btn${megaTab === tab.key ? ' active' : ''}`}
                        onClick={() => setMegaTab(tab.key)}
                      >
                        <span className="mega-tab-icon" aria-hidden="true">{TAB_ICONS[tab.key]}</span>
                        {tab.label}
                        {activeSection === tab.key && <span className="mega-tab-active-dot" aria-hidden="true" />}
                      </button>
                    ))}
                  </div>

                  <div className="mega-grid-container" role="tabpanel">

                    {/* TOURS */}
                    {megaTab === 'tours' && (
                      <div className="mega-grid active">
                        <div className="mega-col mega-col--anim" style={{ '--delay': '0ms' } as React.CSSProperties}>
                          <h4>{t('mega_cat')}</h4>
                          <ul>
                            <li><Link href="/tours?category=Sunset%20Cruises" onClick={() => setMegaOpen(false)}>{t('sunset_cruises')}</Link></li>
                            <li><Link href="/tours?category=Dinner%20Shows" onClick={() => setMegaOpen(false)}>{t('dinner_shows')}</Link></li>
                            <li><Link href="/tours?category=Private%20Yachts" onClick={() => setMegaOpen(false)}>{t('private_yachts')}</Link></li>
                            <li><Link href="/tours?category=City%20Tours" onClick={() => setMegaOpen(false)}>{t('city_tours')}</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-col--anim" style={{ '--delay': '60ms' } as React.CSSProperties}>
                          <h4>{t('mega_pop')}</h4>
                          <ul>
                            <li><Link href="/tours?q=Sunset" onClick={() => setMegaOpen(false)}>{t('sunset_luxury')}</Link></li>
                            <li><Link href="/tours?q=Dinner" onClick={() => setMegaOpen(false)}>{t('turkish_night')}</Link></li>
                            <li><Link href="/tours?q=Island" onClick={() => setMegaOpen(false)}>{t('islands_trip')}</Link></li>
                            <li><Link href="/tours?q=Palace" onClick={() => setMegaOpen(false)}>{t('palace_tour')}</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-col--featured mega-col--anim" style={{ '--delay': '120ms' } as React.CSSProperties}>
                          <h4>{t('mega_exclusive') || 'Featured'}</h4>
                          <div className="mega-mini-cards">
                            {featuredTours.map((tour: any) => (
                              <Link key={tour.id} href={`/tours/${tour.slug || tour.id}`} className="mega-mini-card" onClick={() => setMegaOpen(false)}>
                                <img src={tour.image} alt={tour.title} className="mega-mini-card-img" loading="lazy" />
                                <div className="mega-mini-card-body">
                                  <span className="mega-mini-card-title">{tour.title}</span>
                                  <span className="mega-mini-card-price">From ${tour.price}</span>
                                </div>
                              </Link>
                            ))}
                          </div>
                          <Link href="/tours" className="mega-view-all" onClick={() => setMegaOpen(false)}>
                            View all <ArrowRight size={13} />
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* PACKAGES */}
                    {megaTab === 'packages' && (
                      <div className="mega-grid mega-grid--2col active">
                        <div className="mega-col mega-col--anim" style={{ '--delay': '0ms' } as React.CSSProperties}>
                          <h4>{t('mega_packages')}</h4>
                          <ul>
                            <li><Link href="/tours?type=package&q=Istanbul" onClick={() => setMegaOpen(false)}>Istanbul Combo</Link></li>
                            <li><Link href="/tours?type=package&q=Bosphorus" onClick={() => setMegaOpen(false)}>Bosphorus + Old City</Link></li>
                            <li><Link href="/tours?type=package&q=Cappadocia" onClick={() => setMegaOpen(false)}>Cappadocia Escape</Link></li>
                            <li><Link href="/tours?type=package&q=Bursa" onClick={() => setMegaOpen(false)}>Bursa Day Trip</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-cta-col mega-col--anim" style={{ '--delay': '60ms' } as React.CSSProperties}>
                          <div className="mega-cta-card">
                            <span className="mega-cta-badge">Best Value</span>
                            <h5 className="mega-cta-title">{t('discover_packages_tips') || 'Bundled tours at the best prices'}</h5>
                            <Link href="/tours" className="mega-cta-btn" onClick={() => setMegaOpen(false)}>
                              {t('view_all')} <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ACTIVITIES */}
                    {megaTab === 'activities' && (
                      <div className="mega-grid mega-grid--2col active">
                        <div className="mega-col mega-col--anim" style={{ '--delay': '0ms' } as React.CSSProperties}>
                          <h4>{t('mega_activities')}</h4>
                          <ul>
                            <li><Link href="/activities?cat=watersports" onClick={() => setMegaOpen(false)}>Watersports</Link></li>
                            <li><Link href="/activities?cat=hiking" onClick={() => setMegaOpen(false)}>Hiking &amp; Trekking</Link></li>
                            <li><Link href="/activities?cat=cultural" onClick={() => setMegaOpen(false)}>Cultural Experiences</Link></li>
                            <li><Link href="/activities?cat=nightlife" onClick={() => setMegaOpen(false)}>Night Life</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-cta-col mega-col--anim" style={{ '--delay': '60ms' } as React.CSSProperties}>
                          <div className="mega-cta-card">
                            <span className="mega-cta-badge">New</span>
                            <h5 className="mega-cta-title">{t('discover_tips') || 'Discover unique local activities'}</h5>
                            <Link href="/activities" className="mega-cta-btn" onClick={() => setMegaOpen(false)}>
                              {t('view_all')} <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* HOTELS */}
                    {megaTab === 'hotels' && (
                      <div className="mega-grid mega-grid--2col active">
                        <div className="mega-col mega-col--anim" style={{ '--delay': '0ms' } as React.CSSProperties}>
                          <h4>{t('mega_hotels')}</h4>
                          <ul>
                            <li><Link href="/hotels?type=boutique" onClick={() => setMegaOpen(false)}>Boutique Hotels</Link></li>
                            <li><Link href="/hotels?type=luxury" onClick={() => setMegaOpen(false)}>Luxury &amp; 5-Star</Link></li>
                            <li><Link href="/hotels?type=budget" onClick={() => setMegaOpen(false)}>Budget Friendly</Link></li>
                            <li><Link href="/hotels?type=apart" onClick={() => setMegaOpen(false)}>Apartments &amp; Villas</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-cta-col mega-col--anim" style={{ '--delay': '60ms' } as React.CSSProperties}>
                          <div className="mega-cta-card">
                            <span className="mega-cta-badge">Curated</span>
                            <h5 className="mega-cta-title">Find the best places to stay in Istanbul</h5>
                            <Link href="/hotels" className="mega-cta-btn" onClick={() => setMegaOpen(false)}>
                              {t('view_all')} <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* RENTAL CARS */}
                    {megaTab === 'rental_cars' && (
                      <div className="mega-grid mega-grid--2col active">
                        <div className="mega-col mega-col--anim" style={{ '--delay': '0ms' } as React.CSSProperties}>
                          <h4>{t('mega_rental_cars')}</h4>
                          <ul>
                            <li><Link href="/rental_cars?type=economy" onClick={() => setMegaOpen(false)}>Economy Cars</Link></li>
                            <li><Link href="/rental_cars?type=suv" onClick={() => setMegaOpen(false)}>SUV &amp; 4×4</Link></li>
                            <li><Link href="/rental_cars?type=premium" onClick={() => setMegaOpen(false)}>Premium Vehicles</Link></li>
                            <li><Link href="/rental_cars?type=van" onClick={() => setMegaOpen(false)}>Vans &amp; Minibuses</Link></li>
                          </ul>
                        </div>
                        <div className="mega-col mega-cta-col mega-col--anim" style={{ '--delay': '60ms' } as React.CSSProperties}>
                          <div className="mega-cta-card">
                            <span className="mega-cta-badge">Premium fleet</span>
                            <h5 className="mega-cta-title">Premium vehicles for every journey</h5>
                            <Link href="/rental_cars" className="mega-cta-btn" onClick={() => setMegaOpen(false)}>
                              {t('view_all')} <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* BLOG */}
                    {megaTab === 'blog' && (
                      <div className="mega-grid active blog-layout">
                        <div className="mega-featured-posts">
                          <div className="mega-header-flex">
                            <h4>{t('latest_insights')}</h4>
                            <Link href="/blog" className="view-all-btn-tiny" onClick={() => setMegaOpen(false)}>
                              {t('view_all_posts') || 'View All Posts'} <ArrowRight size={14} />
                            </Link>
                          </div>
                          <div className="mega-blog-cards">
                            {recentPosts.map((post: any) => (
                              <Link key={post.id} href={`/blog/${post.slug}`} className="mega-post-card-premium" onClick={() => setMegaOpen(false)}>
                                <div className="mp-img-wrapper">
                                  <Image src={post.image || '/images/placeholder-blog.jpg'} alt={post.title} fill sizes="200px" style={{ objectFit: 'cover' }} />
                                  <div className="mp-overlay" />
                                </div>
                                <div className="mp-content">
                                  <span className="mp-date">{post.date}</span>
                                  <h5>{post.title}</h5>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="nav-actions">
            <div className="header-selectors" style={{ display: 'flex', gap: '0.4rem', marginRight: '1rem' }}>
              {/* Language Selector */}
              <div className="custom-dropdown lang-selector" style={{ position: 'relative' }} ref={langRef}>
                <button className="dropdown-trigger" onClick={(e) => { e.stopPropagation(); setLangOpen(!langOpen); setCurrOpen(false); setProfileOpen(false); }}
                  style={{
                    background: langOpen ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: 'white', padding: '0.45rem 0.75rem', borderRadius: '12px', cursor: 'pointer',
                    fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px',
                    height: '36px', transition: 'all 0.25s ease', backdropFilter: 'blur(10px)',
                  }}>
                  <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>{langFlags[lang]}</span>
                  <span>{lang.toUpperCase()}</span>
                  <ChevronDown size={13} style={{ transition: 'transform 0.25s ease', transform: langOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
                </button>
                {langOpen && (
                  <div style={{
                    display: 'flex', flexDirection: 'column', position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                    background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
                    borderRadius: '16px', boxShadow: '0 20px 60px rgba(0,0,0,0.15), 0 0 0 1px rgba(255,255,255,0.2)',
                    width: '180px', padding: '6px', zIndex: 1000,
                    animation: 'dropIn 0.2s ease',
                  }}>
                    {supportedLangs.map((l) => (
                      <button key={l} onClick={() => { setLang(l); setLangOpen(false); }}
                        style={{
                          width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none',
                          background: l === lang ? 'linear-gradient(135deg, rgba(192,57,43,0.1), rgba(192,57,43,0.05))' : 'transparent',
                          borderRadius: '10px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600,
                          color: l === lang ? 'var(--primary)' : '#444',
                          display: 'flex', alignItems: 'center', gap: '10px', transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => { if (l !== lang) (e.currentTarget.style.background = 'rgba(0,0,0,0.04)'); }}
                        onMouseLeave={(e) => { if (l !== lang) (e.currentTarget.style.background = 'transparent'); }}
                      >
                        <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>{langFlags[l]}</span>
                        <span style={{ flex: 1 }}>{langNames[l]}</span>
                        {l === lang && <span style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* Currency Selector */}
              <div className="custom-dropdown curr-selector" style={{ position: 'relative' }} ref={currRef}>
                <button className="dropdown-trigger" onClick={(e) => { e.stopPropagation(); setCurrOpen(!currOpen); setLangOpen(false); setProfileOpen(false); }}
                  style={{
                    background: currOpen ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: 'white', padding: '0.45rem 0.75rem', borderRadius: '12px', cursor: 'pointer',
                    fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px',
                    height: '36px', transition: 'all 0.25s ease', backdropFilter: 'blur(10px)',
                  }}>
                  <span style={{ fontSize: '1rem', fontWeight: 700, opacity: 0.9 }}>{currSymbols[currency]}</span>
                  <span>{currency}</span>
                  <ChevronDown size={13} style={{ transition: 'transform 0.25s ease', transform: currOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
                </button>
                {currOpen && (
                  <div style={{
                    display: 'flex', flexDirection: 'column', position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                    background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
                    borderRadius: '16px', boxShadow: '0 20px 60px rgba(0,0,0,0.15), 0 0 0 1px rgba(255,255,255,0.2)',
                    width: '170px', padding: '6px', zIndex: 1000,
                    animation: 'dropIn 0.2s ease',
                  }}>
                    {currencies.map((c) => (
                      <button key={c} onClick={() => { setCurrency(c); setCurrOpen(false); }}
                        style={{
                          width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none',
                          background: c === currency ? 'linear-gradient(135deg, rgba(192,57,43,0.1), rgba(192,57,43,0.05))' : 'transparent',
                          borderRadius: '10px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600,
                          color: c === currency ? 'var(--primary)' : '#444',
                          display: 'flex', alignItems: 'center', gap: '10px', transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => { if (c !== currency) (e.currentTarget.style.background = 'rgba(0,0,0,0.04)'); }}
                        onMouseLeave={(e) => { if (c !== currency) (e.currentTarget.style.background = 'transparent'); }}
                      >
                        <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>{currFlags[c]}</span>
                        <span style={{ flex: 1 }}>{c}</span>
                        <span style={{ color: c === currency ? 'var(--primary)' : '#999', fontWeight: 700, fontSize: '0.85rem' }}>{currSymbols[c]}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Wishlist / Cart / Auth */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
              <Link href="/wishlist" className="nav-icon-btn" title={t('wishlist')} aria-label="Wishlist" style={{ color: 'white', display: 'flex', alignItems: 'center', position: 'relative' }}>
                <Heart size={20} />
              </Link>
              <div className="cart-wrapper" style={{ position: 'relative' }}>
                <button className="nav-icon-btn" onClick={() => setCartOpen(true)} title={t('cart_title')} aria-label="Shopping Cart" style={{ color: 'white', display: 'flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer' }}>
                  <ShoppingCart size={20} />
                  {cartCount > 0 && (
                    <span className="cart-badge" style={{ position: 'absolute', top: '-5px', right: '-8px', background: 'var(--primary)', color: 'white', fontSize: '10px', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--secondary)' }}>
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>

              {user ? (
                <div className="user-profile-dropdown" style={{ position: 'relative' }} ref={profileRef}>
                  <button className="profile-toggle" onClick={(e) => { e.stopPropagation(); setProfileOpen(!profileOpen); setLangOpen(false); setCurrOpen(false); }}
                    style={{ background: 'none', border: 'none', color: 'white', display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
                    <div className="avatar-small" style={{ width: '32px', height: '32px', background: 'rgba(255,255,255,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
                      {user.name?.charAt(0) || 'U'}
                    </div>
                    <span className="user-name-text" style={{ fontWeight: 700, fontSize: '0.9rem', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</span>
                    <ChevronDown size={16} />
                  </button>
                  {profileOpen && (
                    <div className="profile-menu glass" style={{ position: 'absolute', top: '120%', right: 0, background: 'white', borderRadius: '20px', boxShadow: '0 15px 45px rgba(0,0,0,0.1)', width: '240px', padding: '1.2rem', zIndex: 1000 }}>
                      <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #f0f0f0' }}>
                        <p style={{ fontSize: '0.8rem', color: '#999', marginBottom: '5px' }}>{t('signed_in_as')}</p>
                        <p style={{ fontWeight: 700, color: 'var(--secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <button className="menu-item" onClick={() => { setProfileOpen(false); router.push('/profile?tab=info'); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.8rem', borderRadius: '12px', color: 'var(--secondary)', textDecoration: 'none', fontWeight: 600, background: 'none', border: 'none', width: '100%', cursor: 'pointer', fontSize: 'inherit' }}>
                          <User size={18} style={{ color: 'var(--primary)' }} /> {t('profile')}
                        </button>
                        <button className="menu-item" onClick={() => { setProfileOpen(false); router.push('/profile?tab=bookings'); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.8rem', borderRadius: '12px', color: 'var(--secondary)', textDecoration: 'none', fontWeight: 600, background: 'none', border: 'none', width: '100%', cursor: 'pointer', fontSize: 'inherit' }}>
                          <Calendar size={18} style={{ color: 'var(--primary)' }} /> {t('bookings')}
                        </button>
                        {isAdmin && (
                          <button className="menu-item" onClick={() => { setProfileOpen(false); router.push('/admin'); }}
                            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.8rem', borderRadius: '12px', color: 'var(--secondary)', textDecoration: 'none', fontWeight: 600, borderLeft: '3px solid var(--primary)', background: 'rgba(178, 60, 50, 0.05)', border: 'none', width: '100%', cursor: 'pointer', fontSize: 'inherit' }}>
                            <ShieldCheck size={18} style={{ color: 'var(--primary)' }} /> Admin Panel
                          </button>
                        )}
                      </div>
                      <hr style={{ margin: '0.8rem 0', border: 'none', borderTop: '1px solid #f0f0f0' }} />
                      <button onClick={() => { logout(); setProfileOpen(false); }} className="menu-item"
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.8rem', borderRadius: '12px', color: '#ef4444', border: 'none', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', fontWeight: 600 }}>
                        <LogOut size={18} /> {t('logout')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                  <button className="login-btn" onClick={() => setAuthModal('login')}
                    style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: 'white', padding: '0.6rem 1.2rem', borderRadius: '50px', fontWeight: 700, cursor: 'pointer', height: '36px', display: 'flex', alignItems: 'center' }}>
                    {t('login')}
                  </button>
                  <button className="signup-btn" onClick={() => setAuthModal('signup')}
                    style={{ background: 'white', border: 'none', color: 'var(--primary)', padding: '0.6rem 1.2rem', borderRadius: '50px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', height: '36px', display: 'flex', alignItems: 'center' }}>
                    {t('signup')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal type={authModal} onClose={() => setAuthModal(null)} onSwitch={(type) => setAuthModal(type)} />

      {/* Cart Sidebar */}
      <CartSidebar open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

/* ─── Auth Modal ─── */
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
      if (result.success) { onClose(); }
      else { setError(t('login_failed')); }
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
        <button className="close-modal" onClick={onClose}><X size={24} /></button>
        <div className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2rem', marginBottom: '0.5rem' }}>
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
            <button onClick={() => { setError(''); setSuccess(''); onSwitch(isLogin ? 'signup' : 'login'); }}
              style={{ color: 'var(--primary)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}>
              {isLogin ? t('signup') : t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Cart Sidebar ─── */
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
          <h2 style={{ fontFamily: "'Playfair Display', serif" }}>{t('my_cart')}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '4rem' }}>{t('empty_cart')}</p>
          ) : (
            cart.map((item: any) => (
              <div key={item.cartId} className="cart-item" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <Image src={item.image} alt={item.title} width={80} height={80} style={{ borderRadius: '15px', objectFit: 'cover' }} />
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
