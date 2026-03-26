export const dynamic = "force-dynamic";
'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { locationsApi, toursApi, reviewsApi } from '@/lib/api-client';
import { Search, ChevronLeft, ChevronRight, ArrowRight, Heart, Clock, Star, Ticket, Map, CalendarCheck, Signpost } from 'lucide-react';
import { sanitizeHtml } from '@/lib/security';

const HERO_IMAGES = [8, 9, 10, 28, 14, 3, 17, 26, 6, 13, 20, 35, 43, 2, 11].map(n => `/fotolar/${n}.jpg`);
const DEST_COLORS = ['#FFF5F5', '#FFE6E6', '#FFD9D9', '#FFCCCC', '#FEE0E0', '#F1F5F9', '#ECFDF5'];

export default function HomePage() {
  const { t, lang } = useI18n();
  const { formatPrice } = useCurrency();
  const router = useRouter();

  const [currentSlide, setCurrentSlide] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => setCurrentSlide(prev => (prev + 1) % HERO_IMAGES.length), 7000);
  }, []);

  useEffect(() => {
    startTimer();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [startTimer]);

  const goToSlide = (i: number) => { setCurrentSlide(i); startTimer(); };

  const [searchQuery, setSearchQuery] = useState('');
  const handleSearch = () => {
    if (searchQuery.trim()) {
      router.push(`/tours?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      document.getElementById('tours')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const [locations, setLocations] = useState<any[]>([]);
  const [allTours, setAllTours] = useState<any[]>([]);
  const [topTours, setTopTours] = useState<any[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      locationsApi.list().catch(() => []),
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      reviewsApi.list({ featured: 'true', limit: '20' }).catch(() => ({ reviews: [] })),
    ]).then(([locsRes, toursRes, reviewsRes]) => {
      setLocations(Array.isArray(locsRes) ? locsRes : locsRes.locations || []);
      const tours = (toursRes.tours || []).filter((t: any) => t.status === 'active' || !t.status);
      setAllTours(tours);
      setTopTours([...tours].sort((a, b) => b.rating !== a.rating ? b.rating - a.rating : (b.reviewCount || b.reviews || 0) - (a.reviewCount || a.reviews || 0)).slice(0, 3));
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
    });
  }, []);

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

  return (
    <div id="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-overlay" />
        <div className="hero-slider">
          {HERO_IMAGES.map((img, i) => (
            <div key={i} className={`slide${i === currentSlide ? ' active' : ''}`} style={{ backgroundImage: `url('${img}')` }} />
          ))}
        </div>
        <div className="slider-dots">
          {HERO_IMAGES.map((_, i) => (
            <span key={i} className={`dot${i === currentSlide ? ' active' : ''}`} onClick={() => goToSlide(i)} />
          ))}
        </div>
        <div className="hero-content">
          <h1 className="reveal-text" dangerouslySetInnerHTML={{ __html: sanitizeHtml(t('hero_title')) }} />
          <p className="reveal-text-sub">{t('hero_subtitle')}</p>
          <div className="search-bar-container glass">
            <div className="search-item">
              <label>{t('where_to')}</label>
              <input type="text" placeholder={t('search_placeholder') || 'Bosphorus, Dinner Cruise...'} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
            </div>
            <button className="search-btn" onClick={handleSearch}><Search size={20} /></button>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="top-destinations container">
        <div className="section-header">
          <span className="badge">{t('travel_guide')}</span>
          <h2>{t('top_destinations')}</h2>
          <p>{t('top_destinations_sub')}</p>
        </div>
        <div className="destinations-container-wrapper">
          <button className="dest-nav-btn prev" onClick={() => scrollDest(-1)}><ChevronLeft size={20} /></button>
          <div className="destinations-grid" ref={destRef}>
            {locations.filter((loc: any) => loc.image).map((loc: any, i: number) => {
              const tourCount = allTours.filter((tour: any) => {
                const locName = typeof tour.location === 'string' ? tour.location : tour.location?.name;
                return locName && locName.toLowerCase() === loc.name.toLowerCase();
              }).length;
              return (
                <Link key={loc.id} href={`/tours?location=${encodeURIComponent(loc.name)}`} className="dest-card" style={{ backgroundColor: DEST_COLORS[i % DEST_COLORS.length], textDecoration: 'none' }}>
                  <Image src={loc.image} alt={loc.name} fill sizes="(max-width: 768px) 50vw, 25vw" style={{ objectFit: 'cover' }} />
                  <div className="dest-overlay">
                    <h3>{t(loc.langKey || loc.name.toLowerCase()) || loc.name}</h3>
                    <span>{tourCount} {t('tours_plus') || 'Tours'}</span>
                  </div>
                </Link>
              );
            })}
          </div>
          <button className="dest-nav-btn next" onClick={() => scrollDest(1)}><ChevronRight size={20} /></button>
        </div>
      </section>

      {/* Top Tours */}
      <section className="tours container" id="tours">
        <div className="section-header-row">
          <div className="section-title-box">
            <span className="badge">{t('best_sellers')}</span>
            <h2 className="section-main-title">{t('top_rated')}</h2>
          </div>
          <div className="section-action-box">
            <Link href="/tours" className="btn btn-outline">{t('view_all')} <ArrowRight size={16} style={{ verticalAlign: 'middle' }} /></Link>
          </div>
        </div>
        <div className="tour-grid" id="tour-grid">
          {topTours.map((tour: any) => (
            <TourCard key={tour.id} tour={tour} formatPrice={formatPrice} t={t} />
          ))}
        </div>
      </section>

      {/* Featured Customer Reviews Widget */}
      {featuredReviews.length > 0 && (
        <section className="featured-reviews-section container" style={{ padding: '4rem 1rem' }}>
          <div className="section-header" style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <span className="badge" style={{ display: 'inline-block', padding: '0.4rem 1rem', background: 'var(--primary-light, #e0f2fe)', color: 'var(--primary, #0284c7)', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              {t('testimonials') || 'Testimonials'}
            </span>
            <h2 style={{ fontSize: '2.5rem', fontFamily: "'Playfair Display', serif", color: 'var(--secondary)' }}>Customer Reviews</h2>
          </div>
          
          <div style={{ position: 'relative', maxWidth: '1200px', margin: '0 auto' }}>
            <button 
              onClick={() => scrollReviews(-1)} 
              style={{ position: 'absolute', left: -20, top: '50%', transform: 'translateY(-50%)', zIndex: 10, background: 'white', border: '1px solid #ddd', borderRadius: '50%', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
            >
              <ChevronLeft size={24} />
            </button>
            
            <div 
              ref={reviewRef} 
              style={{ display: 'flex', gap: '1.5rem', overflowX: 'auto', padding: '1rem', scrollBehavior: 'smooth', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              className="featured-reviews-grid"
            >
              {featuredReviews.map((r: any) => {
                const tour = allTours.find((t: any) => t.id == r.tourId);
                return (
                  <div key={r.id} className="review-card" style={{ flex: '0 0 auto', width: '350px', background: 'white', borderRadius: 20, padding: '1.5rem', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: 48, height: 48, background: 'var(--primary, #0284c7)', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 'bold' }}>
                        {r.userName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong style={{ display: 'block', fontSize: '1.1rem', color: 'var(--secondary)' }}>{r.userName}</strong>
                        <div style={{ display: 'flex', color: '#ffb800', marginTop: 4 }}>
                          {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={i < r.rating ? 'currentColor' : 'none'} color={i < r.rating ? '#ffb800' : '#e2e8f0'} />)}
                        </div>
                      </div>
                    </div>
                    <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, flexGrow: 1, fontStyle: 'italic' }}>"{r.text || r.body}"</p>
                    {tour && (
                      <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: 12, fontSize: '0.85rem' }}>
                        <span style={{ color: '#64748b', display: 'block', marginBottom: 2 }}>Tour:</span>
                        <Link href={`/tours/${tour.id}`} style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>{tour.title}</Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            
            <button 
              onClick={() => scrollReviews(1)} 
              style={{ position: 'absolute', right: -20, top: '50%', transform: 'translateY(-50%)', zIndex: 10, background: 'white', border: '1px solid #ddd', borderRadius: '50%', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
            >
              <ChevronRight size={24} />
            </button>
          </div>
          
          <style dangerouslySetInnerHTML={{__html: `
            .featured-reviews-grid::-webkit-scrollbar { display: none; }
          `}} />
        </section>
      )}

      {/* Why Choose Us */}
      <section className="why-choose-us container" id="why-choose-us">
        <div className="section-header">
          <span className="badge">{t('why_choose_badge')}</span>
          <h2>{t('why_choose_title')}</h2>
        </div>
        <div className="why-choose-grid">
          <svg className="wave-bg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,60 C150,110 350,10 500,60 C650,110 850,10 1000,60 L1200,60" stroke="#309cc7" strokeWidth="2" fill="none" strokeDasharray="8 8" opacity="0.3" />
          </svg>
          <div className="choose-card">
            <div className="choose-icon-wrapper"><Ticket size={24} /></div>
            <h4>{t('pricing_title')}</h4>
            <p>{t('pricing_desc')}</p>
          </div>
          <div className="choose-card">
            <div className="choose-icon-wrapper"><Map size={24} /></div>
            <h4>{t('attractions_title')}</h4>
            <p>{t('attractions_desc')}</p>
          </div>
          <div className="choose-card">
            <div className="choose-icon-wrapper"><CalendarCheck size={24} /></div>
            <h4>{t('booking_title')}</h4>
            <p>{t('booking_desc')}</p>
          </div>
          <div className="choose-card">
            <div className="choose-icon-wrapper"><Signpost size={24} /></div>
            <h4>{t('guided_title')}</h4>
            <p>{t('guided_desc')}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function TourCard({ tour, formatPrice, t }: { tour: any; formatPrice: (p: number) => string; t: (k: string) => string }) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(tour.id);

  return (
    <div className="tour-card" data-category={tour.category}>
      <div className="tour-img">
        <Image src={tour.image || tour.mainImage || '/placeholder.jpg'} alt={tour.title} fill sizes="(max-width: 768px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        {tour.badge && <div className="tour-badge">{t(tour.badge.toLowerCase().replace(/ /g, '_').replace(/-/g, '_'))}</div>}
        <button className={`wishlist-btn${wishlisted ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); toggleWishlist(tour.id); }}>
          <Heart size={18} />
        </button>
      </div>
      <div className="tour-details">
        <div className="tour-meta">
          <span><Clock size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 4 }} />{tour.duration}</span>
          <div className="tour-rating">
            <Star size={14} style={{ fill: '#ffb800', color: '#ffb800' }} />
            <span>{tour.rating} ({tour.reviews})</span>
          </div>
        </div>
        <h3 className="tour-title">{tour.title}</h3>
        <div className="tour-footer">
          <div className="tour-price">
            <span>{t('from')}</span>
            <h4>{formatPrice(tour.price)}</h4>
          </div>
          <Link href={`/tours/${tour.slug || tour.id}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>{t('book_now')}</Link>
        </div>
      </div>
    </div>
  );
}
