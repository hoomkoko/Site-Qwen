'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { toursApi, wishlistApi } from '@/lib/api-client';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import {
  Heart,
  Star,
  Clock,
  MapPin,
  Trash2,
  Compass,
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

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
  const { wishlist, toggleWishlist } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();
  const [tours, setTours] = useState<Tour[]>([]);

  useEffect(() => {
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      wishlistApi.list().catch(() => ({ wishlist: [] })),
    ]).then(([toursRes, wlRes]) => {
      const allTours = toursRes.tours || [];
      const wl = (wlRes.wishlist || wlRes || []).map((w: any) => w.tourId || w.id || w);
      const filtered = allTours
        .filter((tour: any) => wl.includes(tour.id))
        .map((tour: any): Tour => ({
          id: tour.id,
          slug: tour.slug,
          title: tour.title,
          image: tour.image || tour.mainImage || '',
          price: tour.price ?? 0,
          rating: tour.rating ?? 0,
          reviews: typeof tour.reviews === 'number' ? tour.reviews : (tour.reviewCount ?? tour.reviews?.length ?? 0),
          duration: tour.duration || tour.durationText || '',
          location: typeof tour.location === 'string' ? tour.location : (tour.location?.name || ''),
          category: typeof tour.category === 'string' ? tour.category : (tour.category?.name || ''),
        }));
      setTours(filtered);
    });
  }, [wishlist]);

  return (
    <div className="wishlist-wrapper">
      <section className="info-hero" style={{
        height: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)', color: 'white',
        marginBottom: '3rem'
      }}>
        <div>
          <h1 style={{ fontSize: '3.5rem', fontFamily: "'Playfair Display', serif", marginBottom: '1rem' }}>{t('my_wishlist') || 'My Wishlist'}</h1>
          <p style={{ opacity: 0.8 }}>{tours.length} {tours.length === 1 ? 'tour' : 'tours'} {t('saved') || 'saved'}</p>
        </div>
      </section>

      <div className="wishlist-page">

      {tours.length === 0 ? (
        <div className="empty-state">
          <Heart size={64} color="#e2e8f0" />
          <h2>{t('empty_wishlist') || 'Your wishlist is empty'}</h2>
          <p>{t('empty_wishlist_desc') || 'Browse our tours and save your favorites!'}</p>
          <Link href="/tours" className="btn btn-primary">
            <Compass size={18} />
            {t('explore_tours') || 'Explore Tours'}
          </Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {tours.map((tour) => (
            <div key={tour.id} className="tour-card">
              <div className="card-image">
                <Link href={`/tours/${tour.slug || tour.id}`}>
                  <Image src={tour.image} alt={tour.title} fill sizes="(max-width: 768px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
                </Link>
                <button
                  className="wishlist-btn active"
                  onClick={() => toggleWishlist(String(tour.id))}
                  title="Remove from wishlist"
                >
                  <Heart size={18} fill="white" />
                </button>
                <span className="card-category">{tour.category || ''}</span>
              </div>
              <div className="card-body">
                <div className="card-rating">
                  <Star size={14} fill="#ffb800" color="#ffb800" />
                  <span>{tour.rating}</span>
                  <span className="review-count">({tour.reviews})</span>
                </div>
                <Link href={`/tours/${tour.slug || tour.id}`}>
                  <h3>{tour.title}</h3>
                </Link>
                <div className="card-meta">
                  <span><Clock size={14} /> {tour.duration}</span>
                  <span><MapPin size={14} /> {tour.location}</span>
                </div>
                <div className="card-footer">
                  <div className="price">
                    <small>{t('from') || 'From'}</small>
                    <strong>{formatPrice(tour.price)}</strong>
                  </div>
                  <button
                    className="remove-btn"
                    onClick={() => toggleWishlist(String(tour.id))}
                  >
                    <Trash2 size={16} />
                    {t('remove') || 'Remove'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>

      <style jsx>{`
        .wishlist-page {
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 0 6rem;
        }
        .empty-state {
          text-align: center;
          padding: 6rem 2rem;
        }
        .empty-state h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-top: 1.5rem;
          color: var(--secondary, #1e293b);
        }
        .empty-state p {
          color: #94a3b8;
          margin: 0.5rem 0 2rem;
        }
        .empty-state .btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .wishlist-grid {
          padding: 0 2rem;
          max-width: 1200px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 2rem;
        }
        .tour-card {
          background: white;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
          transition: all 0.3s;
        }
        .tour-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.08);
        }
        .card-image {
          position: relative;
          height: 220px;
          overflow: hidden;
        }
        .card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s;
        }
        .tour-card:hover .card-image img {
          transform: scale(1.05);
        }
        .wishlist-btn {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #ef4444;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
          transition: all 0.3s;
        }
        .wishlist-btn:hover { transform: scale(1.1); }
        .card-category {
          position: absolute;
          bottom: 14px;
          left: 14px;
          background: rgba(0,0,0,0.6);
          color: white;
          padding: 4px 14px;
          border-radius: 30px;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .card-body {
          padding: 1.5rem;
        }
        .card-rating {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--secondary, #1e293b);
          margin-bottom: 0.5rem;
        }
        .review-count {
          color: #94a3b8;
          font-weight: 400;
          font-size: 0.85rem;
        }
        .card-body h3 {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--secondary, #1e293b);
          margin-bottom: 0.8rem;
          line-height: 1.3;
        }
        .card-body a { text-decoration: none; color: inherit; }
        .card-meta {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          color: #64748b;
          margin-bottom: 1rem;
        }
        .card-meta span {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 1rem;
          border-top: 1px solid #f1f5f9;
        }
        .price small {
          display: block;
          font-size: 0.75rem;
          color: #94a3b8;
        }
        .price strong {
          color: var(--primary);
          font-size: 1.2rem;
        }
        .remove-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          background: none;
          border: 1px solid #fee2e2;
          color: #ef4444;
          padding: 8px 14px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .remove-btn:hover {
          background: #fef2f2;
        }
      `}</style>
    </div>
  );
}
