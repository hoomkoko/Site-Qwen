import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock, Heart, Star } from 'lucide-react';
import type { HomeTour } from '../types';
import { ExperienceCard } from './ExperienceCard';
import { normalizeDuration } from '../homeUtils';

interface BestSellersSectionProps {
  tours: HomeTour[];
  formatPrice: (price: number) => string;
}

export function BestSellersSection({ tours, formatPrice }: BestSellersSectionProps) {
  if (!tours.length) return null;

  const featured = tours[0];
  const rest = tours.slice(1, 3);
  const grid = tours.slice(3, 7);

  return (
    <section className="home-bestsellers" aria-label="Featured experiences">
      <div className="container">
        <div className="home-section-head home-section-head--with-actions">
          <div>
            <span className="home-badge">Editor&apos;s Picks</span>
            <h2>Handpicked experiences our travelers love most</h2>
            <p>Curated from quality scores, repeat bookings, and guest reviews.</p>
          </div>
          <Link href="/tours" className="home-btn home-btn--ghost">
            Browse all tours
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Featured editorial row: 1 large + 2 standard */}
        <div className="home-featured-row">
          <Link href={`/tours/${featured.slug || featured.id}`} className="home-featured-card">
            <div className="home-featured-card__image">
              <Image
                src={featured.mainImage || '/images/1.jpg'}
                alt={featured.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                style={{ objectFit: 'cover' }}
                priority
              />
              <span className="home-featured-card__badge">Featured</span>
            </div>
            <div className="home-featured-card__body">
              <span className="home-featured-card__category">{featured.category?.name || 'Experience'}</span>
              <h3>{featured.title}</h3>
              <p className="home-featured-card__blurb">Why we love this — top-rated by travelers with outstanding reviews and unforgettable moments.</p>
              <div className="home-featured-card__meta">
                <span className="home-featured-card__rating">
                  <Star size={14} fill="currentColor" /> {(featured.rating ?? 0).toFixed(1)} <em>({featured.reviewCount ?? 0})</em>
                </span>
                <span className="home-featured-card__duration">
                  <Clock size={13} /> {normalizeDuration(featured)}
                </span>
              </div>
              <div className="home-featured-card__price">
                <span className="home-featured-card__price-label">From</span>
                <span className="home-featured-card__price-value">{formatPrice(featured.price)}</span>
              </div>
            </div>
          </Link>

          <div className="home-featured-side">
            {rest.map((tour) => (
              <ExperienceCard key={tour.id} tour={tour} formatPrice={formatPrice} />
            ))}
          </div>
        </div>

        {/* Remaining tours in standard grid */}
        {grid.length > 0 && (
          <div className="home-experience-grid" style={{ marginTop: '1rem' }}>
            {grid.map((tour) => (
              <ExperienceCard key={tour.id} tour={tour} formatPrice={formatPrice} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
