import Link from 'next/link';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { DestinationCard } from '../home/components/DestinationCard';
import { getHomepageData } from '../home/homepage-data';

export const dynamic = 'force-dynamic';

export default async function DestinationsPage() {
  const data = await getHomepageData();
  const destinations = data.destinations;
  const featuredCollections = data.curatedCollections.slice(0, 3);

  return (
    <div className="ia-browse-page ia-browse-page--destinations">
      <section className="ia-browse-hero">
        <div className="container ia-browse-hero__grid">
          <div>
            <span className="ia-browse-eyebrow">Destinations</span>
            <h1>Browse SeaLand by place, not by product label.</h1>
            <p>
              Start from the coastline, district, or landmark travelers actually recognize, then narrow into the experiences that fit.
            </p>
            <div className="ia-browse-actions">
              <Link href="/tours" className="ia-browse-button ia-browse-button--primary">
                Explore all experiences
                <ArrowRight size={16} />
              </Link>
              <Link href="/collections" className="ia-browse-button ia-browse-button--secondary">
                See curated collections
              </Link>
            </div>
          </div>

          <div className="ia-browse-aside">
            <div className="ia-browse-stat">
              <MapPin size={18} />
              <div>
                <strong>{destinations.length}</strong>
                <span>high-intent destination hubs</span>
              </div>
            </div>
            <div className="ia-browse-stat">
              <Compass size={18} />
              <div>
                <strong>{destinations.reduce((sum, destination) => sum + destination.experienceCount, 0)}</strong>
                <span>destination-linked experiences surfaced from the live catalog</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ia-browse-section">
        <div className="container">
          <div className="ia-browse-section__head">
            <div>
              <span className="ia-browse-badge">Featured destinations</span>
              <h2>Choose the place first, then compare what to do there.</h2>
            </div>
            <p>
              This surface mirrors the new browse-first IA: a destination gets you into the right slice of inventory without making users guess whether it lives under tours or activities.
            </p>
          </div>

          <div className="ia-destination-grid">
            {destinations.map((destination) => (
              <DestinationCard key={destination.id} destination={destination} />
            ))}
          </div>
        </div>
      </section>

      <section className="ia-browse-section ia-browse-section--muted">
        <div className="container">
          <div className="ia-browse-section__head">
            <div>
              <span className="ia-browse-badge">Next step</span>
              <h2>Keep planning from traveler intent.</h2>
            </div>
            <p>
              Once a user knows the place, collections help them jump into the strongest patterns: sunset, private, first-timer, and other high-conversion paths.
            </p>
          </div>

          <div className="ia-collection-preview-grid">
            {featuredCollections.map((collection) => (
              <article key={collection.id} className="ia-collection-preview-card">
                <span className="ia-browse-badge">{collection.badge}</span>
                <h3>{collection.title}</h3>
                <p>{collection.description}</p>
                <Link href={collection.href} className="ia-inline-link">
                  Open this route
                  <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}