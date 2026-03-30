import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HomeCuratedCollection } from '../types';
import { ExperienceCard } from './ExperienceCard';

interface CuratedCollectionsSectionProps {
  collections: HomeCuratedCollection[];
  formatPrice: (price: number) => string;
}

export function CuratedCollectionsSection({ collections, formatPrice }: CuratedCollectionsSectionProps) {
  if (!collections.length) return null;

  return (
    <section className="home-curated" aria-label="Curated discovery collections">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge">Curated Collections</span>
          <h2>Discovery paths built around real traveler intent</h2>
          <p>Start from the kind of trip you want, then compare the strongest options without hunting through the whole catalog.</p>
        </div>

        <div className="home-curated__stack">
          {collections.map((collection) => (
            <article key={collection.id} className="home-curated__collection">
              <div className="home-curated__intro">
                <span className="home-badge">{collection.badge}</span>
                <h3>{collection.title}</h3>
                <p>{collection.description}</p>
                <Link href={collection.href} className="home-btn home-btn--ghost">
                  Explore this collection
                  <ArrowRight size={15} />
                </Link>
              </div>
              <div className="home-curated__grid">
                {collection.tours.map((tour) => (
                  <ExperienceCard key={tour.id} tour={tour} formatPrice={formatPrice} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
