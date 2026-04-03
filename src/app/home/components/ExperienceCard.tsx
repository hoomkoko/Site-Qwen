'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Clock, Heart, Star } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useRecentlyViewed } from '@/stores/recentlyViewed';
import { normalizeDuration } from '../homeUtils';
import type { HomeTour } from '../types';

interface ExperienceCardProps {
  tour: HomeTour;
  formatPrice: (price: number) => string;
}

export function ExperienceCard({ tour, formatPrice }: ExperienceCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { trackViewed } = useRecentlyViewed();
  const inWishlist = isInWishlist(tour.id);

  return (
    <Link
      href={`/tours/${tour.slug || tour.id}`}
      className="home-experience-card"
      onClick={() =>
        trackViewed({
          id: tour.id,
          title: tour.title,
          href: `/tours/${tour.slug || tour.id}`,
          image: tour.mainImage,
          price: tour.price,
          categoryName: tour.category?.name ?? null,
          locationName: tour.location?.name ?? null,
        })
      }
    >
      <div className="home-experience-card__image">
        <Image
          src={tour.mainImage || '/images/1.jpg'}
          alt={tour.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
          style={{ objectFit: 'cover' }}
        />
        <button
          type="button"
          className={`home-experience-card__wishlist${inWishlist ? 'is-active' : ''}`}
          aria-label="Toggle wishlist"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleWishlist(tour.id);
          }}
        >
          <Heart size={16} />
        </button>
      </div>

      <div className="home-experience-card__body">
        <span className="home-experience-card__category">
          {tour.category?.name || 'Experience'}
        </span>
        <h3>{tour.title}</h3>
        <p className="home-experience-card__duration">
          <Clock size={13} />
          {normalizeDuration(tour)}
        </p>
        <div className="home-experience-card__footer">
          <span className="home-experience-card__rating">
            <Star size={14} fill="currentColor" />
            {(tour.rating ?? 0).toFixed(1)}
            <em>({tour.reviewCount ?? 0})</em>
          </span>
          <span className="home-experience-card__price">{formatPrice(tour.price)}</span>
        </div>
      </div>
    </Link>
  );
}
