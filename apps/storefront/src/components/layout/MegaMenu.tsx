'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Compass,
  Gift,
  Zap,
  Building2,
  Car,
  BookOpen,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';

const TAB_ICONS: Record<string, React.ReactNode> = {
  tours: <Compass size={15} />,
  packages: <Gift size={15} />,
  activities: <Zap size={15} />,
  hotels: <Building2 size={15} />,
  rental_cars: <Car size={15} />,
  blog: <BookOpen size={15} />,
};

interface MegaTour {
  id: string;
  slug?: string | null;
  title: string;
  mainImage?: string | null;
  price?: number;
}

interface MegaPost {
  id: string;
  slug: string;
  title: string;
  image?: string | null;
  date?: string | null;
  status?: string;
}

interface MegaMenuProps {
  megaOpen: boolean;
  megaTab: string;
  setMegaTab: (tab: string) => void;
  setMegaOpen: (open: boolean) => void;
  activeSection: string | null;
  featuredTours: MegaTour[];
  recentPosts: MegaPost[];
  megaRef: React.RefObject<HTMLDivElement | null>;
  scrolled: boolean;
  isHomePage: boolean;
}

export function MegaMenu({
  megaOpen,
  megaTab,
  setMegaTab,
  setMegaOpen,
  activeSection,
  featuredTours,
  recentPosts,
  megaRef,
}: MegaMenuProps) {
  const { t } = useI18n();

  const tabs = [
    { key: 'tours', label: t('mega_tours') },
    { key: 'packages', label: t('mega_packages') },
    { key: 'activities', label: t('mega_activities') },
    { key: 'hotels', label: t('mega_hotels') },
    { key: 'rental_cars', label: t('mega_rental_cars') },
    { key: 'blog', label: t('mega_blog') },
  ];

  return (
    <div className="discover-dropdown-wrapper" ref={megaRef}>
      <button
        className={cn('discover-toggle-btn', { 'discover-active': activeSection })}
        onClick={(e) => {
          e.stopPropagation();
          setMegaOpen(!megaOpen);
        }}
        aria-expanded={megaOpen}
        aria-haspopup="true"
        aria-label="Open site navigation"
      >
        {t('discover')}
        <ChevronDown size={15} className={cn('discover-chevron', { open: megaOpen })} />
        {activeSection && <span className="discover-active-dot" aria-hidden="true" />}
      </button>

      <div
        className={cn('mega-menu', 'site-mega-menu', { active: megaOpen })}
        role="navigation"
        aria-label="Site navigation"
      >
        <div className="mega-menu-content site-mega-menu__content">
          <div className="mega-tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={megaTab === tab.key}
                className={cn('mega-tab-btn', { active: megaTab === tab.key })}
                onClick={() => setMegaTab(tab.key)}
              >
                <span className="mega-tab-icon" aria-hidden="true">
                  {TAB_ICONS[tab.key]}
                </span>
                {tab.label}
                {activeSection === tab.key && (
                  <span className="mega-tab-active-dot" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>

          <div className="mega-grid-container" role="tabpanel">
            {/* TOURS */}
            {megaTab === 'tours' && (
              <div className="mega-grid active">
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '0ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_cat')}</h4>
                  <ul>
                    <li>
                      <Link
                        href="/tours?category=Sunset%20Cruises"
                        onClick={() => setMegaOpen(false)}
                      >
                        {t('sunset_cruises')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/tours?category=Dinner%20Shows"
                        onClick={() => setMegaOpen(false)}
                      >
                        {t('dinner_shows')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/tours?category=Private%20Yachts"
                        onClick={() => setMegaOpen(false)}
                      >
                        {t('private_yachts')}
                      </Link>
                    </li>
                    <li>
                      <Link href="/tours?category=City%20Tours" onClick={() => setMegaOpen(false)}>
                        {t('city_tours')}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '60ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_pop')}</h4>
                  <ul>
                    <li>
                      <Link href="/tours?q=Sunset" onClick={() => setMegaOpen(false)}>
                        {t('sunset_luxury')}
                      </Link>
                    </li>
                    <li>
                      <Link href="/tours?q=Dinner" onClick={() => setMegaOpen(false)}>
                        {t('turkish_night')}
                      </Link>
                    </li>
                    <li>
                      <Link href="/tours?q=Island" onClick={() => setMegaOpen(false)}>
                        {t('islands_trip')}
                      </Link>
                    </li>
                    <li>
                      <Link href="/tours?q=Palace" onClick={() => setMegaOpen(false)}>
                        {t('palace_tour')}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-col--featured mega-col--anim"
                  style={{ '--delay': '120ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_exclusive') || 'Featured'}</h4>
                  <div className="mega-mini-cards">
                    {featuredTours.map((tour) => (
                      <Link
                        key={tour.id}
                        href={`/tours/${tour.slug || tour.id}`}
                        className="mega-mini-card"
                        onClick={() => setMegaOpen(false)}
                      >
                        <div
                          className="mega-mini-card-img"
                          style={{ position: 'relative', overflow: 'hidden' }}
                        >
                          <Image
                            src={tour.mainImage || '/images/placeholder.jpg'}
                            alt={tour.title}
                            fill
                            sizes="120px"
                            style={{ objectFit: 'cover' }}
                            loading="lazy"
                          />
                        </div>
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
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '0ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_packages')}</h4>
                  <ul>
                    <li>
                      <Link
                        href="/tours?type=package&q=Istanbul"
                        onClick={() => setMegaOpen(false)}
                      >
                        Istanbul Combo
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/tours?type=package&q=Bosphorus"
                        onClick={() => setMegaOpen(false)}
                      >
                        Bosphorus + Old City
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/tours?type=package&q=Cappadocia"
                        onClick={() => setMegaOpen(false)}
                      >
                        Cappadocia Escape
                      </Link>
                    </li>
                    <li>
                      <Link href="/tours?type=package&q=Bursa" onClick={() => setMegaOpen(false)}>
                        Bursa Day Trip
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-cta-col mega-col--anim"
                  style={{ '--delay': '60ms' } as React.CSSProperties}
                >
                  <div className="mega-cta-card">
                    <span className="mega-cta-badge">Best Value</span>
                    <h5 className="mega-cta-title">
                      {t('discover_packages_tips') || 'Bundled tours at the best prices'}
                    </h5>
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
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '0ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_activities')}</h4>
                  <ul>
                    <li>
                      <Link href="/activities?cat=watersports" onClick={() => setMegaOpen(false)}>
                        Watersports
                      </Link>
                    </li>
                    <li>
                      <Link href="/activities?cat=hiking" onClick={() => setMegaOpen(false)}>
                        Hiking &amp; Trekking
                      </Link>
                    </li>
                    <li>
                      <Link href="/activities?cat=cultural" onClick={() => setMegaOpen(false)}>
                        Cultural Experiences
                      </Link>
                    </li>
                    <li>
                      <Link href="/activities?cat=nightlife" onClick={() => setMegaOpen(false)}>
                        Night Life
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-cta-col mega-col--anim"
                  style={{ '--delay': '60ms' } as React.CSSProperties}
                >
                  <div className="mega-cta-card">
                    <span className="mega-cta-badge">New</span>
                    <h5 className="mega-cta-title">
                      {t('discover_tips') || 'Discover unique local activities'}
                    </h5>
                    <Link
                      href="/activities"
                      className="mega-cta-btn"
                      onClick={() => setMegaOpen(false)}
                    >
                      {t('view_all')} <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* HOTELS */}
            {megaTab === 'hotels' && (
              <div className="mega-grid mega-grid--2col active">
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '0ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_hotels')}</h4>
                  <ul>
                    <li>
                      <Link href="/hotels?type=boutique" onClick={() => setMegaOpen(false)}>
                        Boutique Hotels
                      </Link>
                    </li>
                    <li>
                      <Link href="/hotels?type=luxury" onClick={() => setMegaOpen(false)}>
                        Luxury &amp; 5-Star
                      </Link>
                    </li>
                    <li>
                      <Link href="/hotels?type=budget" onClick={() => setMegaOpen(false)}>
                        Budget Friendly
                      </Link>
                    </li>
                    <li>
                      <Link href="/hotels?type=apart" onClick={() => setMegaOpen(false)}>
                        Apartments &amp; Villas
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-cta-col mega-col--anim"
                  style={{ '--delay': '60ms' } as React.CSSProperties}
                >
                  <div className="mega-cta-card">
                    <span className="mega-cta-badge">Curated</span>
                    <h5 className="mega-cta-title">Find the best places to stay in Istanbul</h5>
                    <Link
                      href="/hotels"
                      className="mega-cta-btn"
                      onClick={() => setMegaOpen(false)}
                    >
                      {t('view_all')} <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* RENTAL CARS */}
            {megaTab === 'rental_cars' && (
              <div className="mega-grid mega-grid--2col active">
                <div
                  className="mega-col mega-col--anim"
                  style={{ '--delay': '0ms' } as React.CSSProperties}
                >
                  <h4>{t('mega_rental_cars')}</h4>
                  <ul>
                    <li>
                      <Link href="/rental_cars?type=economy" onClick={() => setMegaOpen(false)}>
                        Economy Cars
                      </Link>
                    </li>
                    <li>
                      <Link href="/rental_cars?type=suv" onClick={() => setMegaOpen(false)}>
                        SUV &amp; 4x4
                      </Link>
                    </li>
                    <li>
                      <Link href="/rental_cars?type=premium" onClick={() => setMegaOpen(false)}>
                        Premium Vehicles
                      </Link>
                    </li>
                    <li>
                      <Link href="/rental_cars?type=van" onClick={() => setMegaOpen(false)}>
                        Vans &amp; Minibuses
                      </Link>
                    </li>
                  </ul>
                </div>
                <div
                  className="mega-col mega-cta-col mega-col--anim"
                  style={{ '--delay': '60ms' } as React.CSSProperties}
                >
                  <div className="mega-cta-card">
                    <span className="mega-cta-badge">Premium fleet</span>
                    <h5 className="mega-cta-title">Premium vehicles for every journey</h5>
                    <Link
                      href="/rental_cars"
                      className="mega-cta-btn"
                      onClick={() => setMegaOpen(false)}
                    >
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
                    <Link
                      href="/blog"
                      className="view-all-btn-tiny"
                      onClick={() => setMegaOpen(false)}
                    >
                      {t('view_all_posts') || 'View All Posts'} <ArrowRight size={14} />
                    </Link>
                  </div>
                  <div className="mega-blog-cards">
                    {recentPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        className="mega-post-card-premium"
                        onClick={() => setMegaOpen(false)}
                      >
                        <div className="mp-img-wrapper">
                          <Image
                            src={post.image || '/images/placeholder-blog.jpg'}
                            alt={post.title}
                            fill
                            sizes="200px"
                            style={{ objectFit: 'cover' }}
                          />
                          <div className="mp-overlay" />
                        </div>
                        <div className="mp-content">
                          <span className="mp-date">
                            {typeof post.date === 'string' ? post.date : ''}
                          </span>
                          <h5>{post.title || 'Untitled'}</h5>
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
    </div>
  );
}
