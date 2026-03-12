'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { State } from '@/lib/state';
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

interface Tour {
  id: string | number;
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
    const allTours = State.getTours();
    const wl = State.getWishlist();
    const filtered = allTours.filter((tour: Tour) =>
      wl.includes(Number(tour.id))
    );
    setTours(filtered);
  }, [wishlist]);

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <h1>{t('my_wishlist') || 'My Wishlist'}</h1>
        <p>{tours.length} {tours.length === 1 ? 'tour' : 'tours'} {t('saved') || 'saved'}</p>
      </div>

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
                <Link href={`/tours/${tour.id}`}>
                  <img src={tour.image} alt={tour.title} />
                </Link>
                <button
                  className="wishlist-btn active"
                  onClick={() => toggleWishlist(Number(tour.id))}
                  title="Remove from wishlist"
                >
                  <Heart size={18} fill="white" />
                </button>
                <span className="card-category">{tour.category}</span>
              </div>
              <div className="card-body">
                <div className="card-rating">
                  <Star size={14} fill="#ffb800" color="#ffb800" />
                  <span>{tour.rating}</span>
                  <span className="review-count">({tour.reviews})</span>
                </div>
                <Link href={`/tours/${tour.id}`}>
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
                    onClick={() => toggleWishlist(Number(tour.id))}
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

      <style jsx>{`
        .wishlist-page {
          max-width: 1200px;
          margin: 0 auto;
          padding: 3rem 2rem 6rem;
        }
        .wishlist-header {
          text-align: center;
          margin-bottom: 3rem;
        }
        .wishlist-header h1 {
          font-size: 2.5rem;
          font-weight: 800;
          font-family: var(--font-heading);
          color: var(--secondary, #1e293b);
          margin-top: 0.5rem;
        }
        .wishlist-header p {
          color: #94a3b8;
          font-weight: 500;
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
