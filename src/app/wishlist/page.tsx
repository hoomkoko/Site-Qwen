'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toursApi, wishlistApi } from '@/lib/api-client';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { Heart, Star, Clock, MapPin, Trash2, Compass, ShoppingCart, Bell } from 'lucide-react';
import styles from './wishlist.module.css';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface RawWishlistEntry {
  tourId?: string;
  id?: string;
}

interface RawTour {
  id: string;
  slug?: string;
  title: string;
  image?: string;
  mainImage?: string;
  price?: number;
  rating?: number;
  reviews?: number | { length: number };
  reviewCount?: number;
  duration?: string;
  durationText?: string;
  location?: string | { name?: string };
  category?: string | { name?: string };
  bookingQuestions?: unknown[];
}

interface Tour {
  id: string | number;
  slug?: string;
  title: string;
  image: string;
  price: number;
  rating: number;
  reviews: number;
  duration: string;
  location: string;
  category: string;
}

export default function WishlistPage() {
  const router = useRouter();
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();
  const [tours, setTours] = useState<Tour[]>([]);

  useEffect(() => {
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      wishlistApi.list().catch(() => ({ wishlist: [] })),
    ]).then(([toursRes, wlRes]) => {
      const allTours = toursRes.tours || [];
      const wishlistRows = Array.isArray(wlRes)
        ? wlRes
        : (wlRes as { wishlist?: RawWishlistEntry[] }).wishlist || [];
      const wl = (wishlistRows || ([] as RawWishlistEntry[])).map(
        (w: RawWishlistEntry) => w.tourId || w.id || w
      );
      const filtered = (allTours as RawTour[])
        .filter((tour) => wl.includes(tour.id))
        .map(
          (tour): Tour => ({
            id: tour.id,
            slug: tour.slug,
            title: tour.title,
            image: tour.image || tour.mainImage || '',
            price: tour.price ?? 0,
            rating: tour.rating ?? 0,
            reviews:
              typeof tour.reviews === 'number'
                ? tour.reviews
                : (tour.reviewCount ?? tour.reviews?.length ?? 0),
            duration: tour.duration || tour.durationText || '',
            location: typeof tour.location === 'string' ? tour.location : tour.location?.name || '',
            category: typeof tour.category === 'string' ? tour.category : tour.category?.name || '',
          })
        );
      setTours(filtered);
    });
  }, [wishlist]);

  const handleQuickCart = (tour: Tour) => {
    const today = new Date().toISOString().split('T')[0];
    addToCart({
      tourId: tour.id,
      title: tour.title,
      image: tour.image,
      price: tour.price,
      date: today,
      adultCount: 2,
      childCount: 0,
      total: tour.price * 2,
    });
  };

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        {/* Page header card */}
        <header className={styles.header}>
          <span className={styles.heroEyebrow}>
            {t('saved_experiences') || 'Saved experiences'}
          </span>
          <h1 className={styles.heroTitle}>{t('my_wishlist') || 'My Wishlist'}</h1>
          <p className={styles.heroCount}>
            {tours.length} {tours.length === 1 ? 'tour' : 'tours'} {t('saved') || 'saved'}
          </p>
        </header>

        {/* Price / availability reminder */}
        {tours.length > 0 && (
          <div className={styles.reminder}>
            <div className={styles.reminderInner}>
              <Bell size={14} />
              <span>Prices and availability may change. Book soon to secure your spot.</span>
            </div>
          </div>
        )}
        {tours.length === 0 ? (
          <div className={styles.emptyWrap}>
            <div className={styles.emptyIcon}>
              <Heart size={30} />
            </div>
            <h2 className={styles.emptyTitle}>{t('empty_wishlist') || 'Your wishlist is empty'}</h2>
            <p className={styles.emptyDesc}>
              {t('empty_wishlist_desc') || 'Browse our tours and save your favorites!'}
            </p>
            <Link href="/tours" className={styles.primaryBtn}>
              <Compass size={16} />
              {t('explore_tours') || 'Explore Tours'}
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {tours.map((tour) => (
              <article key={tour.id} className={styles.card}>
                <div className={styles.cardImage}>
                  <Link href={`/tours/${tour.slug || tour.id}`}>
                    <Image
                      src={tour.image || '/images/placeholder.jpg'}
                      alt={tour.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      style={{ objectFit: 'cover' }}
                    />
                  </Link>
                  <button
                    className={styles.wishlistBtn}
                    onClick={() => toggleWishlist(String(tour.id))}
                    title="Remove from wishlist"
                    aria-label="Remove from wishlist"
                  >
                    <Heart size={16} fill="white" />
                  </button>
                  {tour.category && <span className={styles.categoryBadge}>{tour.category}</span>}
                </div>

                <div className={styles.cardBody}>
                  {tour.rating > 0 && (
                    <div className={styles.cardRating}>
                      <Star size={13} fill="#f59e0b" color="#f59e0b" />
                      <span>{tour.rating}</span>
                      {tour.reviews > 0 && (
                        <span className={styles.reviewCount}>({tour.reviews})</span>
                      )}
                    </div>
                  )}

                  <Link href={`/tours/${tour.slug || tour.id}`} className={styles.cardTitle}>
                    {tour.title}
                  </Link>

                  <div className={styles.cardMeta}>
                    {tour.duration && (
                      <span className={styles.cardMetaItem}>
                        <Clock size={13} /> {tour.duration}
                      </span>
                    )}
                    {tour.location && (
                      <span className={styles.cardMetaItem}>
                        <MapPin size={13} /> {tour.location}
                      </span>
                    )}
                  </div>

                  <div className={styles.cardFooter}>
                    <div className={styles.price}>
                      <span className={styles.priceFrom}>{t('from') || 'From'}</span>
                      <span className={styles.priceAmount}>{formatPrice(tour.price)}</span>
                    </div>
                    <div className={styles.footerActions}>
                      <button
                        className={styles.addToCartBtn}
                        onClick={() => handleQuickCart(tour)}
                        title="Add to cart"
                      >
                        <ShoppingCart size={14} />
                        {t('add_to_cart') || 'Add to cart'}
                      </button>
                      <button
                        className={styles.removeBtn}
                        onClick={() => toggleWishlist(String(tour.id))}
                        title="Remove"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
