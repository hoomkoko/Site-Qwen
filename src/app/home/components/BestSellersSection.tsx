import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HomeTour } from '../types';
import { ExperienceCard } from './ExperienceCard';

interface BestSellersSectionProps {
  tours: HomeTour[];
  formatPrice: (price: number) => string;
}

export function BestSellersSection({ tours, formatPrice }: BestSellersSectionProps) {
  if (!tours.length) return null;

  return (
    <section className="home-bestsellers" aria-label="Best-selling experiences">
      <div className="container">
        <div className="home-section-head home-section-head--with-actions">
          <div>
            <span className="home-badge">Best-Selling Experiences</span>
            <h2>High-converting favorites travelers book first</h2>
            <p>Curated from quality, ratings, and booking momentum.</p>
          </div>
          <Link href="/tours" className="home-btn home-btn--ghost">
            Browse all tours
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="home-experience-grid">
          {tours.map((tour) => (
            <ExperienceCard key={tour.id} tour={tour} formatPrice={formatPrice} />
          ))}
        </div>
      </div>
    </section>
  );
}
