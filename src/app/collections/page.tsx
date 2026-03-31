import Link from 'next/link';
import { ArrowRight, Layers3, Sparkles } from 'lucide-react';
import { getHomepageData } from '../home/homepage-data';

export const dynamic = 'force-dynamic';

export default async function CollectionsPage() {
  const data = await getHomepageData();
  const collections = data.curatedCollections;

  return (
    <div className="ia-browse-page ia-browse-page--collections">
      <section className="ia-browse-hero">
        <div className="container ia-browse-hero__grid">
          <div>
            <span className="ia-browse-eyebrow">Collections</span>
            <h1>Curated paths for travelers who know the mood, not the category tree.</h1>
            <p>
              Collections collapse browsing time by grouping live inventory around intent: premium nights out, private escapes, or easy first choices for Istanbul trips.
            </p>
            <div className="ia-browse-actions">
              <Link href="/tours" className="ia-browse-button ia-browse-button--primary">
                View all experiences
                <ArrowRight size={16} />
              </Link>
              <Link href="/destinations" className="ia-browse-button ia-browse-button--secondary">
                Browse destinations
              </Link>
            </div>
          </div>

          <div className="ia-browse-aside">
            <div className="ia-browse-stat">
              <Layers3 size={18} />
              <div>
                <strong>{collections.length}</strong>
                <span>editorial browse lanes powered by live tour data</span>
              </div>
            </div>
            <div className="ia-browse-stat">
              <Sparkles size={18} />
              <div>
                <strong>{collections.reduce((sum, collection) => sum + collection.tours.length, 0)}</strong>
                <span>featured experiences promoted into high-intent merchandising paths</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ia-browse-section">
        <div className="container">
          <div className="ia-browse-section__head">
            <div>
              <span className="ia-browse-badge">Curated discovery</span>
              <h2>Collections now act as a dedicated browse surface.</h2>
            </div>
            <p>
              Each lane is designed to reduce search friction and push users into stronger pre-filtered results pages instead of a generic catalog dump.
            </p>
          </div>

          <div className="ia-collection-stack">
            {collections.map((collection) => (
              <article key={collection.id} className="ia-collection-card">
                <div className="ia-collection-card__intro">
                  <span className="ia-browse-badge">{collection.badge}</span>
                  <h2>{collection.title}</h2>
                  <p>{collection.description}</p>
                  <Link href={collection.href} className="ia-browse-button ia-browse-button--secondary">
                    Explore this collection
                  </Link>
                </div>

                <div className="ia-collection-card__list">
                  {collection.tours.map((tour) => (
                    <Link key={tour.id} href={`/tours/${tour.slug || tour.id}`} className="ia-collection-tour">
                      <div>
                        <span className="ia-collection-tour__meta">{tour.category?.name || 'Experience'}{tour.location?.name ? ` · ${tour.location.name}` : ''}</span>
                        <strong>{tour.title}</strong>
                      </div>
                      <span className="ia-collection-tour__rating">
                        {(tour.rating ?? 0).toFixed(1)}
                        <em>({tour.reviewCount ?? 0})</em>
                      </span>
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}