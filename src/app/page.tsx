'use client';

import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { locationsApi, toursApi, reviewsApi, imagesApi, postsApi, categoriesApi } from '@/lib/api-client';
import {
  Search, ChevronLeft, ChevronRight, ChevronDown, ArrowRight, Heart, Clock, Star,
  Ticket, Map, CalendarCheck, Signpost, Ship, Sunset, Utensils, Compass, Mountain,
  Landmark, MessageCircle, Mail, Phone, BookOpen, Calendar
} from 'lucide-react';
import { sanitizeHtml } from '@/lib/security';
import '@/styles/home.css';

const HERO_FALLBACK = [8, 9, 10, 28, 14, 3, 17, 26, 6, 13, 20, 35, 43, 2, 11].map(n => `/fotolar/${n}.jpg`);

/** Safe translation: returns fallback if t() returns the raw key or empty */
function tr(val: string, key: string, fallback: string): string {
  return (!val || val === key) ? fallback : val;
}

export default function HomePage() {
  const { t, lang } = useI18n();
  const { formatPrice } = useCurrency();
  const router = useRouter();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [heroImages, setHeroImages] = useState<string[]>(HERO_FALLBACK);
  const [whySlide, setWhySlide] = useState(0);
  const WHY_ITEMS = 4;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heroImagesRef = useRef<string[]>(HERO_FALLBACK);

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => setCurrentSlide(prev => (prev + 1) % heroImagesRef.current.length), 7000);
  }, []);

  useEffect(() => {
    startTimer();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [startTimer]);

  const goToSlide = (i: number) => { setCurrentSlide(i); startTimer(); };
  /* ── Hero images — DB-first with fallback ── */
  useEffect(() => {
    imagesApi.list({ category: 'fotolar', limit: 20 })
      .then(data => {
        if (data?.images?.length >= 5) {
          const urls = data.images.map((img: { url: string }) => img.url);
          heroImagesRef.current = urls;
          setHeroImages(urls);
        }
      })
      .catch(() => { /* HERO_FALLBACK already set */ });
  }, []);
  /* ── Data fetching (API-first) ── */
  const [locations, setLocations] = useState<any[]>([]);
  const [allTours, setAllTours] = useState<any[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [blogPosts, setBlogPosts] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      locationsApi.list().catch(() => []),
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      reviewsApi.list({ featured: 'true', limit: '20' }).catch(() => ({ reviews: [] })),
      categoriesApi.list().catch(() => []),
      postsApi.list({ limit: '3', status: 'published' }).catch(() => ({ posts: [] })),
    ]).then(([locsRes, toursRes, reviewsRes, catsRes, postsRes]) => {
      setLocations(Array.isArray(locsRes) ? locsRes : locsRes.locations || []);
      const tours = (toursRes.tours || []).filter((t: any) => t.status === 'active' || !t.status);
      setAllTours(tours);
      const reviews = reviewsRes.reviews || [];
      reviews.sort((a: any, b: any) => {
        const aLang = a.language || '';
        const bLang = b.language || '';
        if (aLang === lang && bLang !== lang) return -1;
        if (bLang === lang && aLang !== lang) return 1;
        if (aLang === 'en' && bLang !== 'en') return -1;
        if (bLang === 'en' && aLang !== 'en') return 1;
        return 0;
      });
      setFeaturedReviews(reviews);
      setCategories(Array.isArray(catsRes) ? catsRes : catsRes.categories || []);
      const posts = postsRes.posts || (Array.isArray(postsRes) ? postsRes : []);
      setBlogPosts(posts.slice(0, 3));
    });
  }, [lang]);

  const topTours = useMemo(
    () => [...allTours].sort((a, b) => b.rating !== a.rating ? b.rating - a.rating : (b.reviewCount || b.reviews || 0) - (a.reviewCount || a.reviews || 0)).slice(0, 8),
    [allTours]
  );

  /* ── Category-level tour counts ── */
  const categoryTourCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allTours.forEach((tour: any) => {
      const catName = typeof tour.category === 'string' ? tour.category : (tour.category?.name || '');
      if (catName) counts[catName] = (counts[catName] || 0) + 1;
    });
    return counts;
  }, [allTours]);

  /* ── FAQ open state ── */
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  /* ── Search with autocomplete ── */
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);

  const handleSearch = (query?: string) => {
    const q = (query ?? searchQuery).trim();
    setShowSuggestions(false);
    if (q) {
      router.push(`/tours?q=${encodeURIComponent(q)}`);
    } else {
      document.getElementById('tours')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const tourMatches = allTours
      .filter((t: any) => t.title?.toLowerCase().includes(q))
      .slice(0, 4)
      .map((t: any) => ({ type: 'tour', label: t.title, sub: typeof t.location === 'string' ? t.location : (t.location?.name || ''), href: `/tours/${t.id}` }));
    const destMatches = locations
      .filter((l: any) => l.name?.toLowerCase().includes(q))
      .slice(0, 3)
      .map((l: any) => ({ type: 'dest', label: l.name, sub: 'Destination', href: `/tours?location=${encodeURIComponent(l.name)}` }));
    return [...destMatches, ...tourMatches].slice(0, 6);
  }, [searchQuery, allTours, locations]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setActiveSuggestion(-1);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'Enter') handleSearch();
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveSuggestion(i => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveSuggestion(i => Math.max(i - 1, -1)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSuggestion >= 0) {
        const s = suggestions[activeSuggestion];
        setSearchQuery(s.label);
        router.push(s.href);
        setShowSuggestions(false);
      } else handleSearch();
    }
    else if (e.key === 'Escape') { setShowSuggestions(false); setActiveSuggestion(-1); }
  };

  /* ── Scrollable sections ── */
  const destRef = useRef<HTMLDivElement>(null);
  const scrollDest = (dir: number) => {
    if (!destRef.current) return;
    const card = destRef.current.querySelector('.dest-card') as HTMLElement;
    const w = card ? card.offsetWidth + 40 : 350;
    destRef.current.scrollBy({ left: dir * w, behavior: 'smooth' });
  };

  const reviewRef = useRef<HTMLDivElement>(null);
  const scrollReviews = (dir: number) => {
    if (!reviewRef.current) return;
    const card = reviewRef.current.querySelector('.review-card') as HTMLElement;
    const w = card ? card.offsetWidth + 20 : 350;
    reviewRef.current.scrollBy({ left: dir * w, behavior: 'smooth' });
  };

  const taReviewsRef = useRef<HTMLDivElement>(null);
  const scrollTaReviews = (dir: number) => {
    if (!taReviewsRef.current) return;
    const card = taReviewsRef.current.querySelector('.ta-review-card') as HTMLElement;
    const w = card ? card.offsetWidth + 20 : 340;
    taReviewsRef.current.scrollBy({ left: dir * w, behavior: 'smooth' });
  };

  return (
    <div id="home">
      {/* ═══════════════════════════════════════════════════════
          1. HERO DISCOVERY SEARCH
          Keep: slider, search autocomplete, CTA
          Improve: hierarchy, scroll cue
      ═══════════════════════════════════════════════════════ */}
      <section className="hero">
        <div className="hero-overlay" />
        <div className="hero-slider">
          {heroImages.map((img, i) => {
            const shouldRender =
              i === currentSlide ||
              i === (currentSlide + 1) % heroImages.length ||
              i === (currentSlide - 1 + heroImages.length) % heroImages.length;
            if (!shouldRender) return null;
            return (
              <div key={i} className={`slide${i === currentSlide ? ' active' : ''}`}>
                <Image
                  src={img}
                  alt={`Istanbul tour slide ${i + 1}`}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  style={{ objectFit: 'cover', objectPosition: 'center' }}
                />
              </div>
            );
          })}
        </div>
        <div className="hero-content">
          <h1 className="reveal-text" dangerouslySetInnerHTML={{ __html: sanitizeHtml(tr(t('hero_title'), 'hero_title', 'Experience the Magic of <span class="accent-text">Türkiye</span>')) }} />
          <p className="reveal-text-sub">{tr(t('hero_subtitle'), 'hero_subtitle', 'Luxury Yacht Tours, Sunset Cruises & Unforgettable Bosphorus Memories')}</p>
          <div className="search-bar-container glass" ref={searchRef} style={{ position: 'relative' }}>
            <div className="search-item">
              <label>{tr(t('where_to'), 'where_to', 'Where to?')}</label>
              <input
                type="text"
                placeholder={t('search_placeholder') || 'Bosphorus, Dinner Cruise...'}
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setShowSuggestions(true); setActiveSuggestion(-1); }}
                onFocus={() => { if (searchQuery.length >= 2) setShowSuggestions(true); }}
                onKeyDown={handleKeyDown}
                autoComplete="off"
              />
            </div>
            <button className="search-btn" onClick={() => handleSearch()}><Search size={20} /></button>

            {showSuggestions && suggestions.length > 0 && (
              <div className="search-dropdown">
                <div className="search-dropdown-header">Suggestions</div>
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    className="search-suggestion"
                    data-active={activeSuggestion === i ? 'true' : 'false'}
                    onMouseDown={() => { setSearchQuery(s.label); router.push(s.href); setShowSuggestions(false); }}
                    onMouseEnter={() => setActiveSuggestion(i)}
                  >
                    <div className={`search-suggestion-icon search-suggestion-icon--${s.type}`}>
                      {s.type === 'dest'
                        ? <Map size={15} style={{ color: 'var(--primary)' }} />
                        : <Ticket size={15} style={{ color: '#16a34a' }} />}
                    </div>
                    <div className="search-suggestion-text">
                      <div className="search-suggestion-label">
                        {s.label.split(new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')).map((part: string, j: number) =>
                          part.toLowerCase() === searchQuery.toLowerCase()
                            ? <mark key={j} style={{ background: '#fef9c3', borderRadius: 2, padding: '0 1px' }}>{part}</mark>
                            : part
                        )}
                      </div>
                      <div className="search-suggestion-sub">{s.sub}</div>
                    </div>
                    <ArrowRight size={14} className="search-suggestion-arrow" />
                  </div>
                ))}
                <div className="search-dropdown-footer" onMouseDown={() => handleSearch()}>
                  <Search size={14} /> View all results for &quot;{searchQuery}&quot;
                </div>
              </div>
            )}
          </div>

          <div className="hero-cta-row">
            <Link href="/tours" className="btn-hero-outline">
              {tr(t('explore_all'), 'explore_all', 'Explore All Experiences')} <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <div
          className="hero-scroll-cue"
          aria-hidden="true"
          onClick={() => document.getElementById('intent-chips')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          <span>Scroll</span>
          <ChevronDown size={20} />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          2. QUICK INTENT CHIPS — discovery shortcuts
      ═══════════════════════════════════════════════════════ */}
      <section className="intent-chips" id="intent-chips">
        <div className="container">
          <div className="intent-chips__track">
            {[
              { icon: <Ship size={16} />, label: tr(t('chip_bosphorus'), 'chip_bosphorus', 'Bosphorus Cruises'), q: 'bosphorus' },
              { icon: <Sunset size={16} />, label: tr(t('chip_sunset'), 'chip_sunset', 'Sunset Tours'), q: 'sunset' },
              { icon: <Utensils size={16} />, label: tr(t('chip_dinner'), 'chip_dinner', 'Dinner Cruises'), q: 'dinner' },
              { icon: <Compass size={16} />, label: tr(t('chip_day_trips'), 'chip_day_trips', 'Day Trips'), q: 'day trip' },
              { icon: <Landmark size={16} />, label: tr(t('chip_cultural'), 'chip_cultural', 'Cultural Tours'), q: 'cultural' },
              { icon: <Mountain size={16} />, label: tr(t('chip_adventure'), 'chip_adventure', 'Adventures'), q: 'adventure' },
              { icon: <Star size={16} />, label: tr(t('chip_top_rated'), 'chip_top_rated', 'Top Rated'), q: '' },
              { icon: <Ticket size={16} />, label: tr(t('chip_packages'), 'chip_packages', 'Packages'), href: '/packages' },
            ].map((chip, i) => (
              <Link
                key={i}
                href={chip.href || `/tours${chip.q ? `?q=${encodeURIComponent(chip.q)}` : ''}`}
                className="intent-chip"
              >
                {chip.icon}
                {chip.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          3. WHY BOOK WITH SEALAND — trust strip
      ═══════════════════════════════════════════════════════ */}
      <section className="why-book-us">
        <div className="container">
          <h2 className="why-book-us__title">
            {tr(t('why_choose_title'), 'why_choose_title', 'Why book with SeaLand Trip?')}
          </h2>

          <div className="why-book-us__grid">
            {[
              { icon: <Ticket size={26} />, title: tr(t('pricing_title'), 'pricing_title', 'Best Prices'), desc: tr(t('pricing_desc'), 'pricing_desc', 'We guarantee the best prices for tours across Turkey — no hidden fees, no surprises.') },
              { icon: <Map size={26} />, title: tr(t('attractions_title'), 'attractions_title', 'Top Attractions'), desc: tr(t('attractions_desc'), 'attractions_desc', "Explore Istanbul's finest experiences — from Bosphorus cruises to ancient palaces.") },
              { icon: <CalendarCheck size={26} />, title: tr(t('booking_title'), 'booking_title', 'Easy Booking'), desc: tr(t('booking_desc'), 'booking_desc', 'Book in minutes with instant confirmation and free 24-hour cancellation.') },
              { icon: <Signpost size={26} />, title: tr(t('guided_title'), 'guided_title', 'Expert Guides'), desc: tr(t('guided_desc'), 'guided_desc', "Professional, multilingual guides who bring Istanbul's history to life.") },
            ].map((item, i) => (
              <div className="why-book-us__item" key={i}>
                <div className="why-book-us__icon">{item.icon}</div>
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>

          <div
            className="why-book-us__carousel"
            onTouchStart={e => { (e.currentTarget as any)._touchX = e.touches[0].clientX; }}
            onTouchEnd={e => {
              const startX = (e.currentTarget as any)._touchX;
              if (startX == null) return;
              const diff = e.changedTouches[0].clientX - startX;
              if (Math.abs(diff) < 40) return;
              if (diff < 0) setWhySlide(s => (s + 1) % WHY_ITEMS);
              else setWhySlide(s => (s - 1 + WHY_ITEMS) % WHY_ITEMS);
            }}
          >
            {[
              { icon: <Ticket size={28} />, title: tr(t('pricing_title'), 'pricing_title', 'Best Prices'), desc: tr(t('pricing_desc'), 'pricing_desc', 'We guarantee the best prices for tours across Turkey — no hidden fees, no surprises.') },
              { icon: <Map size={28} />, title: tr(t('attractions_title'), 'attractions_title', 'Top Attractions'), desc: tr(t('attractions_desc'), 'attractions_desc', "Explore Istanbul's finest experiences — from Bosphorus cruises to ancient palaces.") },
              { icon: <CalendarCheck size={28} />, title: tr(t('booking_title'), 'booking_title', 'Easy Booking'), desc: tr(t('booking_desc'), 'booking_desc', 'Book in minutes with instant confirmation and free 24-hour cancellation.') },
              { icon: <Signpost size={28} />, title: tr(t('guided_title'), 'guided_title', 'Expert Guides'), desc: tr(t('guided_desc'), 'guided_desc', "Professional, multilingual guides who bring Istanbul's history to life.") },
            ].map((item, i) => (
              <div key={i} className="why-book-us__slide" style={{ display: i === whySlide ? 'flex' : 'none' }}>
                <div className={`why-book-us__icon why-book-us__icon--${i + 1}`}>{item.icon}</div>
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            ))}
            <div className="why-book-us__dots">
              {Array.from({ length: WHY_ITEMS }).map((_, i) => (
                <button key={i} className={`why-book-us__dot${i === whySlide ? ' active' : ''}`} onClick={() => setWhySlide(i)} aria-label={`Slide ${i + 1}`} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          4. TOP DESTINATIONS
      ═══════════════════════════════════════════════════════ */}
      <section className="top-destinations container">
        <div className="section-header">
          <span className="badge">{tr(t('travel_guide'), 'travel_guide', 'Travel Guide')}</span>
          <h2>{tr(t('top_destinations'), 'top_destinations', 'Top Destinations')}</h2>
          <p>{tr(t('top_destinations_sub'), 'top_destinations_sub', "Unforgettable moments in the world's most beautiful spots.")}</p>
        </div>
        <div className="destinations-container-wrapper">
          <button className="dest-nav-btn prev" onClick={() => scrollDest(-1)}><ChevronLeft size={20} /></button>
          <div className="destinations-grid" ref={destRef}>
            {locations.filter((loc: any) => loc.image && loc.name).map((loc: any) => {
              const tourCount = allTours.filter((tour: any) => {
                const locName = typeof tour.location === 'string' ? tour.location : tour.location?.name;
                return locName && loc.name && locName.toLowerCase() === (typeof loc.name === 'string' ? loc.name.toLowerCase() : '');
              }).length;
              return (
                <Link key={loc.id} href={`/tours?location=${encodeURIComponent(loc.name)}`} className="dest-card" style={{ textDecoration: 'none' }}>
                  <div className="dest-card-img">
                    <Image src={loc.image || '/images/1.jpg'} alt={loc.name || 'Destination'} fill sizes="(max-width: 768px) 50vw, 25vw" style={{ objectFit: 'cover' }} />
                  </div>
                  <div className="dest-overlay">
                    <h3>{t((loc.langKey || (typeof loc.name === 'string' ? loc.name.toLowerCase() : ''))) || (loc.name || 'Destination')}</h3>
                    <span>{tourCount} {t('tours_plus') || 'Tours'}</span>
                  </div>
                </Link>
              );
            })}
          </div>
          <button className="dest-nav-btn next" onClick={() => scrollDest(1)}><ChevronRight size={20} /></button>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          5. BROWSE BY CATEGORY
      ═══════════════════════════════════════════════════════ */}
      {categories.length > 0 && (
        <section className="browse-categories">
          <div className="container">
            <div className="section-header">
              <span className="badge">{tr(t('explore'), 'explore', 'Explore')}</span>
              <h2>{tr(t('browse_by_category'), 'browse_by_category', 'Browse by Category')}</h2>
              <p>{tr(t('browse_category_sub'), 'browse_category_sub', 'Find the perfect experience for your style of travel.')}</p>
            </div>
            <div className="category-grid">
              {categories.map((cat: any) => {
                const catName = cat.name || '';
                const c = getCategoryColor(catName);
                const count = categoryTourCounts[catName] || 0;
                return (
                  <Link
                    key={cat.id}
                    href={`/tours?category=${encodeURIComponent(cat.slug || catName)}`}
                    className="category-card"
                  >
                    <div className="category-card__icon" style={{ background: c.bg, color: c.text }}>
                      {getCategoryIcon(catName)}
                    </div>
                    <span className="category-card__name">{catName}</span>
                    {count > 0 && <span className="category-card__count">{count} {count === 1 ? 'experience' : 'experiences'}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════
          6. BEST-SELLING EXPERIENCES (expanded to 8)
      ═══════════════════════════════════════════════════════ */}
      <section className="tours bestsellers container" id="tours">
        <div className="section-header-row">
          <div className="section-title-box">
            <span className="badge">{tr(t('best_sellers'), 'best_sellers', 'Best Sellers')}</span>
            <h2 className="section-main-title">{tr(t('top_rated'), 'top_rated', 'Top-Rated Experiences')}</h2>
          </div>
          <div className="section-action-box">
            <Link href="/tours" className="btn btn-outline">{tr(t('view_all_tours'), 'view_all_tours', 'View All Tours')} <ArrowRight size={15} /></Link>
          </div>
        </div>
        <div className="tour-grid tour-grid--home" id="tour-grid">
          {topTours.map((tour: any) => (
            <TourCard key={tour.id} tour={tour} formatPrice={formatPrice} t={t} />
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          7. LOVED BY TRAVELERS — unified social proof
      ═══════════════════════════════════════════════════════ */}
      <section className="social-proof">
        <div className="container">
          <div className="section-header">
            <span className="badge">{tr(t('social_proof_badge'), 'social_proof_badge', 'Loved by Travelers')}</span>
            <h2>{tr(t('social_proof_title'), 'social_proof_title', 'Trusted by Thousands of Happy Travelers')}</h2>
          </div>

          {/* Stats row */}
          <div className="proof-stats">
            <div className="proof-stat">
              <span className="proof-stat__value">4.8</span>
              <div className="proof-stat__stars">
                {[...Array(5)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
              </div>
              <span className="proof-stat__label">Average Rating</span>
            </div>
            <div className="proof-divider" />
            <div className="proof-stat">
              <span className="proof-stat__value">{allTours.reduce((sum: number, t: any) => sum + (t.reviewCount || 0), 0).toLocaleString()}+</span>
              <span className="proof-stat__label">Verified Reviews</span>
            </div>
            <div className="proof-divider" />
            <div className="proof-stat">
              <span className="proof-stat__value">4.5</span>
              <span className="proof-stat__label">TripAdvisor Score</span>
            </div>
          </div>

          {/* Trust badges row */}
          <div className="proof-badges">
            <span className="proof-badge">
              <svg width="18" height="18" viewBox="0 0 60 60" fill="none"><circle cx="30" cy="30" r="30" fill="#34E0A1"/><circle cx="19" cy="30" r="7" fill="white"/><circle cx="41" cy="30" r="7" fill="white"/><circle cx="19" cy="30" r="4" fill="#000"/><circle cx="41" cy="30" r="4" fill="#000"/><path d="M10 26 Q30 10 50 26" stroke="black" strokeWidth="2.5" fill="none"/></svg>
              TripAdvisor Excellent
            </span>
            <a href="https://www.tripadvisor.com/Attraction_Review-g293974-d28266909-Reviews-SeaLand_Trip-Istanbul.html" target="_blank" rel="noopener noreferrer" className="proof-badge" style={{ textDecoration: 'none' }}>
              Read all TripAdvisor reviews <ArrowRight size={12} />
            </a>
          </div>
        </div>
      </section>

      {/* Customer reviews carousel */}
      {featuredReviews.length > 0 && (
        <section className="featured-reviews-section container">
          <div style={{ position: 'relative', maxWidth: '1200px', margin: '0 auto' }}>
            <button className="reviews-nav-btn reviews-nav-btn--prev" onClick={() => scrollReviews(-1)} aria-label="Previous reviews">
              <ChevronLeft size={20} />
            </button>
            <div ref={reviewRef} className="featured-reviews-grid">
              {featuredReviews.map((r: any) => {
                const tour = allTours.find((t: any) => t.id == r.tourId);
                return (
                  <div key={r.id} className="review-card">
                    <div className="review-card-header">
                      <div className="review-card-avatar">
                        {(r.userName || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="review-card-name">{r.userName || 'Guest'}</span>
                        <div className="review-card-stars">
                          <div className="star-row">
                            {[...Array(5)].map((_, i) => <Star key={i} size={13} fill={i < r.rating ? 'currentColor' : 'none'} color={i < r.rating ? 'var(--accent-warm)' : '#e2e8f0'} />)}
                          </div>
                          {r.date && typeof r.date === 'string' && <span className="review-card-date">{r.date}</span>}
                        </div>
                      </div>
                    </div>
                    <p className="review-card-body">&quot;{typeof r.text === 'string' ? r.text : typeof r.body === 'string' ? r.body : 'Great experience!'}&quot;</p>
                    {tour && (
                      <div className="review-card-tour">
                        <span>Tour:</span>
                        <Link href={`/tours/${tour.id}`}>{tour.title}</Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <button className="reviews-nav-btn reviews-nav-btn--next" onClick={() => scrollReviews(1)} aria-label="Next reviews">
              <ChevronRight size={20} />
            </button>
          </div>
        </section>
      )}

      {/* TripAdvisor Reviews */}
      <section className="ta-reviews-section">
        <div className="container">
          <div className="ta-reviews-header">
            <div className="ta-reviews-summary">
              <div className="ta-logo-row">
                <svg width="26" height="26" viewBox="0 0 60 60" fill="none">
                  <circle cx="30" cy="30" r="30" fill="#34E0A1"/>
                  <circle cx="19" cy="30" r="7" fill="white"/>
                  <circle cx="41" cy="30" r="7" fill="white"/>
                  <circle cx="19" cy="30" r="4" fill="#000"/>
                  <circle cx="41" cy="30" r="4" fill="#000"/>
                  <path d="M10 26 Q30 10 50 26" stroke="black" strokeWidth="2.5" fill="none"/>
                </svg>
                <span className="ta-logo-text">TripAdvisor</span>
              </div>
              <div className="ta-score">4.5</div>
              <div className="ta-bubbles">
                {[1,2,3,4].map(i => (
                  <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill="#34E0A1"><circle cx="12" cy="12" r="10"/></svg>
                ))}
                <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#34E0A1" opacity="0.35"/></svg>
              </div>
              <p className="ta-score-label">Excellent · 100+ reviews</p>
            </div>
            <div className="ta-reviews-title-col">
              <h2 className="ta-section-title">What Travellers Are Saying</h2>
              <p className="ta-section-sub">Verified reviews from real TripAdvisor travellers</p>
            </div>
            <a href="https://www.tripadvisor.com/Attraction_Review-g293974-d28266909-Reviews-SeaLand_Trip-Istanbul.html" target="_blank" rel="noopener noreferrer" className="ta-cta-btn">
              Read all reviews
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
          </div>

          <div className="ta-reviews-carousel-wrapper">
            <button className="ta-nav-btn ta-nav-btn--prev" onClick={() => scrollTaReviews(-1)} aria-label="Previous reviews">
              <ChevronLeft size={20} />
            </button>
            <div className="ta-reviews-track" ref={taReviewsRef}>
              {([
                { name: 'Mihail P', location: '', initial: 'M', color: '#e05c5c', title: 'Bosphorus Ferry Tour', body: 'It was a great trip, I loved it. On the deck you can try on the outfit of the sultan and take a photo. For such a price and the presence of a Russian-speaking guide, I would definitely recommend this tour.', date: 'October 2025', trip: 'Traveled with family' },
                { name: 'Dea', location: 'Rome, Italy', initial: 'D', color: '#309cc7', title: 'Top', body: 'I absolutely recommend this tour operator. They helped us in every way to make our stay in Istanbul easier. Including airport transfer — one of the best and with very competitive prices. We will see you soon!', date: 'December 2025', trip: 'Traveled with friends' },
                { name: 'Melih U', location: '', initial: 'M', color: '#8b5cf6', title: 'There was no better', body: 'The Bosphorus tour definitely deserves the first slot on the Istanbul bucket list! The landscape from the ship delivers the elegance of both continents. The boat is clean, the staff is friendly, and the music selection is so welcoming.', date: 'October 2025', trip: 'Traveled with friends' },
                { name: 'Анжела К', location: 'Russia', initial: 'А', color: '#f59e0b', title: 'Walking in the Bosphorus', body: 'Beautiful mini travel while visiting Istanbul! Excellent service on board, free coffee and tea. The audio guide is available in various languages including Russian! We saw many sights in both the European and Asian parts of Istanbul!', date: 'November 2025', trip: 'Traveled as a couple' },
                { name: 'Roberto L', location: '', initial: 'R', color: '#10b981', title: 'Excellent Tour', body: "Excellent tour, highly recommended. The guide José is very friendly and solved all our doubts. The boat tours both sides with spectacular views. Free unlimited Turkish tea and coffee. Very economical — don't hesitate to buy the Sea & Land tour!", date: 'February 2026', trip: 'Traveled with friends' },
                { name: 'Amira M', location: '', initial: 'A', color: '#ec4899', title: 'Amazing', body: 'I had an incredible experience on this boat trip in Istanbul. The views were absolutely beautiful — seeing the Bosphorus, the bridges, and the mix of European and Asian sides felt magical. The staff were friendly and welcoming. Totally worth it!', date: 'November 2025', trip: 'Traveled with family' },
              ] as const).map((r, i) => (
                <div key={i} className="ta-review-card">
                  <div className="ta-card-bubbles">
                    {[1,2,3,4,5].map(b => (
                      <svg key={b} width="13" height="13" viewBox="0 0 24 24" fill="#34E0A1"><circle cx="12" cy="12" r="10"/></svg>
                    ))}
                  </div>
                  <h4 className="ta-card-title">&quot;{r.title}&quot;</h4>
                  <p className="ta-card-body">{r.body}</p>
                  <div className="ta-card-footer">
                    <div className="ta-card-avatar" style={{ background: r.color }}>{r.initial}</div>
                    <div className="ta-card-meta">
                      <span className="ta-card-name">{r.name}{r.location ? ` · ${r.location}` : ''}</span>
                      <span className="ta-card-date">{r.date} · {r.trip}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button className="ta-nav-btn ta-nav-btn--next" onClick={() => scrollTaReviews(1)} aria-label="Next reviews">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          8. TRAVEL GUIDES
      ═══════════════════════════════════════════════════════ */}
      {blogPosts.length > 0 && (
        <section className="travel-guides">
          <div className="container">
            <div className="section-header">
              <span className="badge">{tr(t('travel_guides_badge'), 'travel_guides_badge', 'Travel Guides')}</span>
              <h2>{tr(t('travel_guides_title'), 'travel_guides_title', 'Explore Our Travel Guides')}</h2>
              <p>{tr(t('travel_guides_sub'), 'travel_guides_sub', 'Tips, itineraries, and insider knowledge from our local experts.')}</p>
            </div>
            <div className="guides-grid">
              {blogPosts.map((post: any) => (
                <Link key={post.id || post.slug} href={`/blog/${post.slug}`} className="guide-card">
                  <div className="guide-card__img">
                    {post.coverImage && (
                      <Image
                        src={post.coverImage}
                        alt={post.title || 'Travel Guide'}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        style={{ objectFit: 'cover' }}
                        loading="lazy"
                      />
                    )}
                    {post.category && <span className="guide-card__category">{post.category}</span>}
                  </div>
                  <div className="guide-card__body">
                    <h3 className="guide-card__title">{post.title}</h3>
                    {post.excerpt && <p className="guide-card__excerpt">{post.excerpt}</p>}
                    <div className="guide-card__meta">
                      <BookOpen size={12} />
                      <span>{post.readingTime || '5 min read'}</span>
                      {post.publishedAt && (
                        <>
                          <Calendar size={12} />
                          <span>{new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <Link href="/blog" className="btn btn-outline">
                {tr(t('view_all_guides'), 'view_all_guides', 'View All Travel Guides')} <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════
          9. FAQ & SUPPORT ENTRY
      ═══════════════════════════════════════════════════════ */}
      <section className="faq-support">
        <div className="container">
          <div className="faq-support__inner">
            {/* FAQ mini-accordion */}
            <div className="faq-support__faq">
              <h3>{tr(t('faq_home_title'), 'faq_home_title', 'Frequently Asked Questions')}</h3>
              <div className="faq-mini-list">
                {[
                  { q: tr(t('faq_cancel_q'), 'faq_cancel_q', 'Can I cancel my booking for free?'), a: tr(t('faq_cancel_a'), 'faq_cancel_a', 'Yes! Most experiences offer free cancellation up to 24 hours before the start time. Check the specific tour page for details.') },
                  { q: tr(t('faq_payment_q'), 'faq_payment_q', 'What payment methods do you accept?'), a: tr(t('faq_payment_a'), 'faq_payment_a', 'We accept all major credit and debit cards through our secure payment provider. Payment is processed at the time of booking.') },
                  { q: tr(t('faq_confirm_q'), 'faq_confirm_q', 'How do I receive my booking confirmation?'), a: tr(t('faq_confirm_a'), 'faq_confirm_a', 'You\'ll receive an instant confirmation email with your e-ticket and all the details you need. You can also access your bookings from your profile.') },
                  { q: tr(t('faq_group_q'), 'faq_group_q', 'Do you offer private or group tours?'), a: tr(t('faq_group_a'), 'faq_group_a', 'Yes, we offer both private and group tour options. Private tours can be customized for your group — contact us for details and special pricing.') },
                ].map((item, i) => (
                  <div key={i} className="faq-mini-item" data-open={openFaq === i ? 'true' : 'false'}>
                    <button className="faq-mini-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                      {item.q}
                      <ChevronDown size={16} />
                    </button>
                    <div className="faq-mini-a">{item.a}</div>
                  </div>
                ))}
              </div>
              <Link href="/faqs" className="faq-mini-more">
                {tr(t('view_all_faqs'), 'view_all_faqs', 'View all FAQs')} <ArrowRight size={14} />
              </Link>
            </div>

            {/* Support contact card */}
            <div className="faq-support__contact">
              <h3>{tr(t('need_help'), 'need_help', 'Need Help?')}</h3>
              <p>{tr(t('support_desc'), 'support_desc', 'Our travel experts are here to help you plan the perfect experience. Reach out anytime.')}</p>
              <div className="support-channels">
                <a href="https://wa.me/905439366370" target="_blank" rel="noopener noreferrer" className="support-channel">
                  <div className="support-channel__icon support-channel__icon--whatsapp">
                    <MessageCircle size={20} />
                  </div>
                  <div className="support-channel__text">
                    <span className="support-channel__label">WhatsApp</span>
                    <span className="support-channel__value">+90 543 936 63 70</span>
                  </div>
                </a>
                <a href="mailto:info@sealandtrip.com" className="support-channel">
                  <div className="support-channel__icon support-channel__icon--email">
                    <Mail size={20} />
                  </div>
                  <div className="support-channel__text">
                    <span className="support-channel__label">Email</span>
                    <span className="support-channel__value">info@sealandtrip.com</span>
                  </div>
                </a>
                <Link href="/contact" className="support-channel">
                  <div className="support-channel__icon support-channel__icon--phone">
                    <Phone size={20} />
                  </div>
                  <div className="support-channel__text">
                    <span className="support-channel__label">Visit</span>
                    <span className="support-channel__value">Contact Page</span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

/* ── Category color map ── */
const CATEGORY_COLORS: Record<string, { dot: string; bg: string; text: string }> = {
  'Sunset Cruises':   { dot: '#f59e0b', bg: '#fef3c7', text: '#92400e' },
  'Dinner Shows':     { dot: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
  'Private Yachts':   { dot: '#1e3a5f', bg: '#dbeafe', text: '#1e3a5f' },
  'City Tours':       { dot: '#309cc7', bg: '#e0f2fe', text: '#0c4a6e' },
  'Activities':       { dot: '#10b981', bg: '#d1fae5', text: '#065f46' },
  'Day Trips':        { dot: '#f97316', bg: '#ffedd5', text: '#9a3412' },
  'Cultural':         { dot: '#ec4899', bg: '#fce7f3', text: '#9d174d' },
  'Adventure':        { dot: '#ef4444', bg: '#fee2e2', text: '#991b1b' },
};
const DEFAULT_CATEGORY_COLOR = { dot: '#64748b', bg: '#f1f5f9', text: '#475569' };
function getCategoryColor(category: any) {
  if (!category || typeof category !== 'string') return DEFAULT_CATEGORY_COLOR;
  const key = Object.keys(CATEGORY_COLORS).find(k => k.toLowerCase() === category.toLowerCase());
  return key ? CATEGORY_COLORS[key] : DEFAULT_CATEGORY_COLOR;
}

/** Map category names to Lucide icons for the Browse by Category grid */
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'sunset cruises': <Sunset size={24} />,
  'dinner shows': <Utensils size={24} />,
  'private yachts': <Ship size={24} />,
  'city tours': <Landmark size={24} />,
  'activities': <Compass size={24} />,
  'day trips': <Map size={24} />,
  'cultural': <BookOpen size={24} />,
  'adventure': <Mountain size={24} />,
};
function getCategoryIcon(category: string): React.ReactNode {
  return CATEGORY_ICONS[category.toLowerCase()] || <Compass size={24} />;
}

function TourCard({ tour, formatPrice, t }: { tour: any; formatPrice: (p: number) => string; t: (k: string) => string }) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(tour.id);

  return (
    <Link href={`/tours/${tour.slug || tour.id}`} className="tour-card gyg-card" data-category={typeof tour.category === 'string' ? tour.category : (tour.category?.name || '')} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
      {/* Image */}
      <div className="tour-img" style={{ borderRadius: '16px', overflow: 'hidden', flexShrink: 0, position: 'relative', aspectRatio: '4/3' }}>
        <Image
          src={tour.image || tour.mainImage || '/placeholder.jpg'}
          alt={tour.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          style={{ objectFit: 'cover' }}
          loading="lazy"
        />
        {tour.badge && typeof tour.badge === 'string' && <div className="tour-badge">{t(tour.badge.toLowerCase().replace(/ /g, '_').replace(/-/g, '_'))}</div>}
        <button className={`wishlist-btn${wishlisted ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(tour.id); }}>
          <Heart size={18} />
        </button>
      </div>

      {/* Card body — GYG layout */}
      <div style={{ padding: '0.75rem 0.25rem 0.25rem', display: 'flex', flexDirection: 'column' }}>
        {/* Category with color dot */}
        {tour.category && (() => {
          const categoryName = typeof tour.category === 'string' ? tour.category : (tour.category?.name || '');
          const c = getCategoryColor(categoryName);
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: '0.3rem' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0, display: 'inline-block' }} />
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: c.text, textTransform: 'uppercase', letterSpacing: '0.07em', fontFamily: 'var(--font-ui, sans-serif)' }}>
                {categoryName}
              </span>
            </div>
          );
        })()}

        {/* Title */}
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--secondary)', lineHeight: 1.25, letterSpacing: '-0.2px', marginBottom: '0.4rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {tour.title}
        </h3>

        {/* Duration */}
        <p style={{ fontSize: '0.82rem', color: '#666', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={13} /> {tour.duration}
        </p>

        {/* Bottom: rating + price */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Star size={14} style={{ fill: 'var(--accent-warm)', color: 'var(--accent-warm)', flexShrink: 0 }} />
            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--secondary)' }}>{tour.rating}</span>
            {(tour.reviewCount || tour.reviews) > 0 && <span style={{ fontSize: '0.78rem', color: '#888' }}>({(tour.reviewCount || tour.reviews).toLocaleString()})</span>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '0.62rem', fontWeight: 700, color: '#94a3b8',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              lineHeight: 1, marginBottom: '2px',
              fontFamily: 'var(--font-ui, sans-serif)',
            }}>{t('from') || 'From'}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-warm)', lineHeight: 1 }}>{formatPrice(tour.price)}</div>
          </div>
        </div>

        {/* Trust badges */}
        <div className="tour-card-trust">
          <span className="tour-trust-badge tour-trust-badge--cancel">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Free cancellation
          </span>
          <span className="tour-trust-badge tour-trust-badge--instant">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Instant confirmation
          </span>
        </div>
      </div>
    </Link>
  );
}
