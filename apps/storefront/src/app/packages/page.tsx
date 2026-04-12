'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { toursApi } from '@/lib/api-client';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import {
  X,
  ShoppingCart,
  Tag,
  Info,
  Ship,
  UtensilsCrossed,
  Camera,
  MapPin,
  Percent,
  Star,
  Zap,
} from 'lucide-react';
import styles from './packages.module.css';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* Discount tiers */
const DISCOUNT_TIERS = [
  { min: 1, max: 1, pct: 0, label: null },
  { min: 2, max: 2, pct: 10, label: '10% off 2 tours' },
  { min: 3, max: 99, pct: 15, label: '15% off 3+ tours' },
];

function getDiscount(count: number): { pct: number; label: string | null } {
  return DISCOUNT_TIERS.find((t) => count >= t.min && count <= t.max) || DISCOUNT_TIERS[0];
}

/* Category config */
const CATEGORIES = [
  {
    key: 'cruise',
    label: 'Bosphorus Cruises',
    icon: Ship,
    tags: ['cruise', 'boat', 'bosphorus', 'sea'],
  },
  {
    key: 'dining',
    label: 'Dinner & Food Tours',
    icon: UtensilsCrossed,
    tags: ['dinner', 'food', 'lunch', 'culinary'],
  },
  {
    key: 'culture',
    label: 'Culture & Sightseeing',
    icon: MapPin,
    tags: ['palace', 'museum', 'tour', 'culture', 'historic'],
  },
  {
    key: 'photo',
    label: 'Photo & Experiences',
    icon: Camera,
    tags: ['photo', 'sunset', 'vip', 'private'],
  },
];

function categorizeTour(tour: any): string {
  const title = (tour.title || '').toLowerCase();
  const desc = (tour.subtitle || tour.description || '').toLowerCase();
  const cat = (tour.category?.name || '').toLowerCase();
  const text = title + ' ' + desc + ' ' + cat;
  for (const c of CATEGORIES) {
    if (c.tags.some((tag) => text.includes(tag))) return c.key;
  }
  return 'culture';
}

export default function PackageBuilderPage() {
  const router = useRouter();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const [allTours, setAllTours] = useState<any[]>([]);
  const [selected, setSelected] = useState<any[]>([]);
  const [guests, setGuests] = useState(2);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    toursApi
      .list()
      .then((res: any) => {
        const tours = (res.tours || res || []).filter((t: any) => t.price || t.basePrice);
        setAllTours(tours);
      })
      .catch(() => {
        toast('Turlar yüklenemedi', 'error');
      })
      .finally(() => setLoading(false));
  }, []);

  const toggle = (tour: any) => {
    setSelected((prev) =>
      prev.find((t) => t.id === tour.id) ? prev.filter((t) => t.id !== tour.id) : [...prev, tour]
    );
  };

  /* Pricing */
  const subtotal = selected.reduce((sum, t) => sum + (t.price || t.basePrice || 0) * guests, 0);
  const { pct, label: discLabel } = getDiscount(selected.length);
  const discount = Math.round((subtotal * pct) / 100);
  const total = subtotal - discount;

  /* Add all to cart */
  const handleAddToCart = () => {
    if (selected.length < 2) {
      toast(t('pick_2_tours') || 'Pick at least 2 tours to build a package.', 'warning');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    selected.forEach((tour) => {
      addToCart({
        tourId: tour.id,
        title: tour.title,
        image: tour.mainImage,
        price: (tour.price || tour.basePrice || 0) * guests,
        date: today,
        adultCount: guests,
        childCount: 0,
        packageDiscount: pct,
        total: Math.round((tour.price || tour.basePrice || 0) * guests * (1 - pct / 100)),
      });
    });
    toast(
      `${selected.length} tours added to cart${pct > 0 ? ` with ${pct}% package discount!` : '!'}`,
      'success'
    );
    router.push('/cart');
  };

  /* Grouped by category */
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    CATEGORIES.forEach((c) => {
      map[c.key] = [];
    });
    allTours.forEach((t: any) => {
      const cat = categorizeTour(t);
      if (!map[cat]) map[cat] = [];
      map[cat].push(t);
    });
    return map;
  }, [allTours]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.hero} />
        <div className={styles.shell}>
          <div className={styles.loadingWrap}>
            <div className={styles.spinner} />
            <p style={{ color: '#64748b' }}>Loading tours...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={styles.hero}>
        <span className={styles.heroEyebrow}>
          <Percent size={12} /> Bundle &amp; Save
        </span>
        <h1 className={styles.heroTitle}>{t('build_package') || 'Build Your Istanbul Package'}</h1>
        <p className={styles.heroSubtitle}>
          Mix and match tours — get <strong>10% off 2 tours</strong> or <strong>15% off 3+</strong>
        </p>
        <div className={styles.discountChips}>
          {[
            { count: 1, label: '1 tour', pct: 0, icon: '🎫' },
            { count: 2, label: '2 tours', pct: 10, icon: '🎟️' },
            { count: 3, label: '3+ tours', pct: 15, icon: '🏆' },
          ].map((tier) => (
            <div
              key={tier.count}
              className={`${styles.chip}${selected.length >= tier.count ? ' ' + styles.chipActive : ''}`}
            >
              {tier.icon} {tier.label} {tier.pct > 0 && `— ${tier.pct}% off`}
            </div>
          ))}
        </div>
      </section>

      {/* Why Book a Package */}
      <section className={styles.why}>
        <div className={styles.whyInner}>
          <span className={styles.sectionLabel}>Why bundle?</span>
          <h2 className={styles.sectionTitle}>More tours, more savings</h2>
          <div className={styles.benefitsRow}>
            <div className={styles.benefit}>
              <div className={styles.benefitIcon}>
                <Percent size={18} />
              </div>
              <p className={styles.benefitTitle}>Up to 15% off</p>
              <p className={styles.benefitDesc}>
                Auto-applied discount when you pick 2 or more tours in a single package.
              </p>
            </div>
            <div className={styles.benefit}>
              <div className={styles.benefitIcon}>
                <Zap size={18} />
              </div>
              <p className={styles.benefitTitle}>One checkout</p>
              <p className={styles.benefitDesc}>
                Book your entire Istanbul itinerary together — confirm and pay once.
              </p>
            </div>
            <div className={styles.benefit}>
              <div className={styles.benefitIcon}>
                <Star size={18} />
              </div>
              <p className={styles.benefitTitle}>Curated combos</p>
              <p className={styles.benefitDesc}>
                Mix cruise, dining, culture, and photo tours across different days and times.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className={styles.shell}>
        <div className={styles.builderGrid}>
          {/* Left: tour picker */}
          <div>
            {/* Guests selector */}
            <div className={styles.guestRow}>
              <span className={styles.guestLabel}>{t('guests') || 'Guests'}:</span>
              <button
                className={styles.guestBtn}
                onClick={() => setGuests((g) => Math.max(1, g - 1))}
              >
                −
              </button>
              <span className={styles.guestCount}>{guests}</span>
              <button className={styles.guestBtn} onClick={() => setGuests((g) => g + 1)}>
                +
              </button>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8', marginLeft: 4 }}>
                adult{guests !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Category sections */}
            {CATEGORIES.map((cat) => {
              const tours = grouped[cat.key] || [];
              if (tours.length === 0) return null;
              const Icon = cat.icon;
              return (
                <div key={cat.key} className={styles.categorySection}>
                  <p className={styles.categoryLabel}>
                    <Icon size={13} /> {cat.label}
                  </p>
                  <div className={styles.toursGrid}>
                    {tours.map((tour: any) => {
                      const isSelected = Boolean(selected.find((t) => t.id === tour.id));
                      const price = tour.price || tour.basePrice || 0;
                      return (
                        <div
                          key={tour.id}
                          className={`${styles.tourCard}${isSelected ? ' ' + styles.tourCardSelected : ''}`}
                          onClick={() => toggle(tour)}
                        >
                          {tour.mainImage && (
                            <div style={{ position: 'relative' }} className={styles.tourImg}>
                              <Image
                                src={tour.mainImage}
                                alt={tour.title}
                                fill
                                style={{ objectFit: 'cover' }}
                                unoptimized
                              />
                            </div>
                          )}
                          <div className={styles.tourBody}>
                            <p className={styles.tourName}>{tour.title}</p>
                            <p className={styles.tourPrice}>
                              {formatPrice(price)}{' '}
                              <span style={{ fontWeight: 500, color: '#94a3b8' }}>/pp</span>
                            </p>
                            {tour.duration && (
                              <p className={styles.tourDuration}>⏱ {tour.duration}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: summary sidebar */}
          <div className={styles.sidebar}>
            <h3 className={styles.sidebarHeading}>
              <Tag size={16} /> {t('your_package') || 'Your Package'}
            </h3>

            {selected.length === 0 ? (
              <div className={styles.emptyState}>
                <ShoppingCart
                  size={32}
                  strokeWidth={1.5}
                  style={{ margin: '0 auto 8px', display: 'block', opacity: 0.3 }}
                />
                <p>{t('pick_tours') || 'Pick tours on the left to build your package'}</p>
              </div>
            ) : (
              <>
                {pct > 0 && <span className={styles.discountBadge}>🎉 {discLabel}</span>}

                <div className={styles.selectedList}>
                  {selected.map((tour) => {
                    const price = (tour.price || tour.basePrice || 0) * guests;
                    return (
                      <div key={tour.id} className={styles.selectedItem}>
                        {tour.mainImage && (
                          <div style={{ position: 'relative' }} className={styles.selectedItemImg}>
                            <Image
                              src={tour.mainImage}
                              alt=""
                              fill
                              style={{ objectFit: 'cover' }}
                              unoptimized
                            />
                          </div>
                        )}
                        <span className={styles.selectedItemName}>{tour.title}</span>
                        <span className={styles.selectedItemPrice}>{formatPrice(price)}</span>
                        <button
                          className={styles.removeTourBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle(tour);
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <hr className={styles.divider} />

                <div className={styles.pricingRow}>
                  <span>
                    Subtotal ({guests} guest{guests !== 1 ? 's' : ''})
                  </span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {pct > 0 && (
                  <div className={`${styles.pricingRow} ${styles.pricingRowDiscount}`}>
                    <span>Package discount ({pct}%)</span>
                    <span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className={`${styles.pricingRow} ${styles.pricingRowTotal}`}>
                  <span>{t('total') || 'Total'}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <p className={styles.taxNote}>
                  {t('taxes_included') || 'All taxes and fees included'}
                </p>
              </>
            )}

            <button
              className={styles.addToCartBtn}
              onClick={handleAddToCart}
              disabled={selected.length < 2}
            >
              <ShoppingCart size={16} />
              {t('add_package') || 'Add Package to Cart'}
            </button>

            {selected.length === 1 && (
              <p className={styles.nudge}>Add 1 more tour to unlock 10% off</p>
            )}

            <div className={styles.sidebarInfo}>
              <Info size={13} style={{ flexShrink: 0, marginTop: 1, color: '#94a3b8' }} />
              Discount applies at checkout. Tours can be booked on different days.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
