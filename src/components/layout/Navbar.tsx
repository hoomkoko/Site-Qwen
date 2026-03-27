'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { postsApi } from '@/lib/api-client';
import {
  ChevronDown, Heart, ShoppingCart, Search, X, User, Calendar,
  ShieldCheck, LogOut, ArrowRight, Facebook, Instagram, Phone,
  Youtube, Music2,
} from 'lucide-react';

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

  const pathname = usePathname();
  const router = useRouter();
  const isTransparentPage = pathname === '/';

  const megaRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const currRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) setMegaOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (currRef.current && !currRef.current.contains(e.target as Node)) setCurrOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // Close all dropdowns on route change
  useEffect(() => {
    setProfileOpen(false);
    setMegaOpen(false);
    setLangOpen(false);
    setCurrOpen(false);
  }, [pathname]);

  // Expose cart/auth openers via custom events instead of global window functions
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
  const langFlags: Record<string, string> = { en: '🇬🇧', tr: '🇹🇷', ru: '🇷🇺', es: '🇪🇸', fr: '🇫🇷' };
  const currSymbols: Record<string, string> = { USD: '$', TRY: '₺', EUR: '€', GBP: '£' };
  const currFlags: Record<string, string> = { USD: '🇺🇸', TRY: '🇹🇷', EUR: '🇪🇺', GBP: '🇬🇧' };

  const [recentPosts, setRecentPosts] = useState<any[]>([]);

  useEffect(() => {
    postsApi.list({ limit: '3', status: 'published' }).then(res => {
      const posts = res.posts || res || [];
      setRecentPosts(posts.filter((p: any) => p.status === 'published').slice(0, 3));
    }).catch(() => {});
  }, []);

  return (
    <>
      <header className={`navbar${!isTransparentPage ? ' scrolled' : ''}`}>
        <div className="container">
          <div className="nav-left">
            <div className="logo">
              <Link href="/"><Image src="/logolar/SealandLogo.png" alt="SeaLand Trip Logo" width={160} height={40} priority /></Link>
            </div>
            <div className="discover-dropdown-wrapper" ref={megaRef}>
              <button className="discover-toggle-btn" onClick={(e) => { e.stopPropagation(); setMegaOpen(!megaOpen); }}>
                {t('discover')} <ChevronDown size={16} />
              </button>
              {megaOpen && (
                <div className="mega-menu active">
                  <div className="mega-menu-content">
                    <div className="mega-tabs" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: 'none', padding: '0 1rem' }}>
                      <button className={`mega-tab-btn${megaTab === 'tours' ? ' active' : ''}`} onClick={() => setMegaTab('tours')} style={{ borderRadius: '12px', padding: '1.5rem' }}>{t('mega_tours')}</button>
                      <button className={`mega-tab-btn${megaTab === 'packages' ? ' active' : ''}`} onClick={() => setMegaTab('packages')} style={{ borderRadius: '12px', padding: '0.5rem' }}>{t('mega_packages')}</button>
                      <button className={`mega-tab-btn${megaTab === 'activities' ? ' active' : ''}`} onClick={() => setMegaTab('activities')} style={{ borderRadius: '12px', padding: '0.5rem' }}>{t('mega_activities')}</button>
                      <button className={`mega-tab-btn${megaTab === 'hotels' ? ' active' : ''}`} onClick={() => setMegaTab('hotels')} style={{ borderRadius: '12px', padding: '0.5rem' }}>{t('mega_hotels')}</button>
                      <button className={`mega-tab-btn${megaTab === 'rental_cars' ? ' active' : ''}`} onClick={() => setMegaTab('rental_cars')} style={{ borderRadius: '12px', padding: '0.5rem' }}>{t('mega_rental_cars')}</button>
                      <button className={`mega-tab-btn${megaTab === 'blog' ? ' active' : ''}`} onClick={() => setMegaTab('blog')} style={{ borderRadius: '12px', padding: '0.5rem', whiteSpace: 'nowrap' }}>{t('mega_blog')}</button>
                    </div>
                    <div className="mega-grid-container">
                      {megaTab === 'tours' && (
                        <div className="mega-grid active">
                          <div className="mega-col">
                            <h4>{t('mega_cat')}</h4>
                            <ul>
                              <li><Link href="/tours?category=Sunset%20Cruises" onClick={() => setMegaOpen(false)}>{t('sunset_cruises')}</Link></li>
                              <li><Link href="/tours?category=Dinner%20Shows" onClick={() => setMegaOpen(false)}>{t('dinner_shows')}</Link></li>
                              <li><Link href="/tours?category=Private%20Yachts" onClick={() => setMegaOpen(false)}>{t('private_yachts')}</Link></li>
                              <li><Link href="/tours?category=City%20Tours" onClick={() => setMegaOpen(false)}>{t('city_tours')}</Link></li>
                            </ul>
                          </div>
                          <div className="mega-col">
                            <h4>{t('mega_pop')}</h4>
                            <ul>
                              <li><Link href="/tours?q=Sunset" onClick={() => setMegaOpen(false)}>{t('sunset_luxury')}</Link></li>
                              <li><Link href="/tours?q=Dinner" onClick={() => setMegaOpen(false)}>{t('turkish_night')}</Link></li>
                              <li><Link href="/tours?q=Island" onClick={() => setMegaOpen(false)}>{t('islands_trip')}</Link></li>
                              <li><Link href="/tours?q=Palace" onClick={() => setMegaOpen(false)}>{t('palace_tour')}</Link></li>
                            </ul>
                          </div>
                          <div className="mega-col">
                            <h4>{t('mega_exclusive')}</h4>
                            <ul>
                              <li><Link href="/tours?q=VIP" onClick={() => setMegaOpen(false)}>{t('vip_charter')}</Link></li>
                              <li><Link href="/tours?location=Bursa" onClick={() => setMegaOpen(false)}>{t('bursa_trip')}</Link></li>
                              <li><Link href="/tours?location=Sapanca" onClick={() => setMegaOpen(false)}>{t('sapanca_trip')}</Link></li>
                              <li><Link href="/tours?location=Cappadocia" onClick={() => setMegaOpen(false)}>{t('cappa_trip')}</Link></li>
                            </ul>
                          </div>
                        </div>
                      )}
                      {megaTab === 'packages' && (
                        <div className="mega-grid active">
                          <div className="mega-col" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem 0' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{t('mega_packages')}</h4>
                            <p style={{ color: '#666', marginBottom: '1.5rem' }}>{t('discover_packages_tips') || 'Explore our exclusive bundled combo tours.'}</p>
                            <Link href="/tours" className="btn btn-primary" onClick={() => setMegaOpen(false)}>{t('view_all')}</Link>
                          </div>
                        </div>
                      )}
                      {megaTab === 'activities' && (
                        <div className="mega-grid active">
                          <div className="mega-col" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem 0' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{t('mega_activities')}</h4>
                            <p style={{ color: '#666', marginBottom: '1.5rem' }}>{t('discover_tips')}...</p>
                            <Link href="/activities" className="btn btn-primary" onClick={() => setMegaOpen(false)}>{t('view_all')}</Link>
                          </div>
                        </div>
                      )}
                      {megaTab === 'hotels' && (
                        <div className="mega-grid active">
                          <div className="mega-col" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem 0' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{t('mega_hotels')}</h4>
                            <p style={{ color: '#666', marginBottom: '1.5rem' }}>Find the best places to stay.</p>
                            <Link href="/hotels" className="btn btn-primary" onClick={() => setMegaOpen(false)}>{t('view_all')}</Link>
                          </div>
                        </div>
                      )}
                      {megaTab === 'rental_cars' && (
                        <div className="mega-grid active">
                          <div className="mega-col" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem 0' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{t('mega_rental_cars')}</h4>
                            <p style={{ color: '#666', marginBottom: '1.5rem' }}>Premium fleets for your journey.</p>
                            <Link href="/rental_cars" className="btn btn-primary" onClick={() => setMegaOpen(false)}>{t('view_all')}</Link>
                          </div>
                        </div>
                      )}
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
