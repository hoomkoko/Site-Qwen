'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { State } from '@/lib/state';
import { Search, ChevronLeft, ChevronRight, ArrowRight, Heart, Clock, Star, Ticket, Map, CalendarCheck, Signpost } from 'lucide-react';
import { sanitizeHtml } from '@/lib/security';

const HERO_IMAGES = [8, 9, 10, 28, 14, 3, 17, 26, 6, 13, 20, 35, 43, 2, 11].map(n => `/fotolar/${n}.jpg`);
const DEST_COLORS = ['#FFF5F5', '#FFE6E6', '#FFD9D9', '#FFCCCC', '#FEE0E0', '#F1F5F9', '#ECFDF5'];

export default function HomePage() {
  const { t } = useI18n();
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

  const destinations = State.getDestinations();
  const allTours = State.getTours();
  const topTours = [...allTours].sort((a, b) => b.rating !== a.rating ? b.rating - a.rating : b.reviews - a.reviews).slice(0, 3);

  const destRef = useRef<HTMLDivElement>(null);
  const scrollDest = (dir: number) => {
    if (!destRef.current) return;
    const card = destRef.current.querySelector('.dest-card') as HTMLElement;
    const w = card ? card.offsetWidth + 40 : 350;
    destRef.current.scrollBy({ left: dir * w, behavior: 'smooth' });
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
            {destinations.map((dest: any, i: number) => {
              const tourCount = allTours.filter((tour: any) => {
                const locs = tour.locations || (tour.location ? [tour.location] : []);
                return locs.some((l: string) => l.toLowerCase() === dest.name.toLowerCase());
              }).length;
              return (
                <Link key={dest.id} href={`/tours?location=${encodeURIComponent(dest.name)}`} className="dest-card" style={{ backgroundColor: DEST_COLORS[i % DEST_COLORS.length], textDecoration: 'none' }}>
                  <img src={dest.image} alt={dest.name} loading="lazy" />
                  <div className="dest-overlay">
                    <h3>{t(dest.langKey || dest.name.toLowerCase())}</h3>
                    <span>{tourCount}+ {t('tours_plus')}</span>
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

      {/* Why Choose Us */}
      <section className="why-choose-us container" id="why-choose-us">
        <div className="section-header">
          <span className="badge">{t('why_choose_badge')}</span>
          <h2>{t('why_choose_title')}</h2>
        </div>
        <div className="why-choose-grid">
          <svg className="wave-bg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,60 C150,110 350,10 500,60 C650,110 850,10 1000,60 L1200,60" stroke="#c0392b" strokeWidth="2" fill="none" strokeDasharray="8 8" opacity="0.3" />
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
        <img src={tour.image} alt={tour.title} loading="lazy" />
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
          <Link href={`/tours/${tour.id}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>{t('book_now')}</Link>
        </div>
      </div>
    </div>
  );
}
