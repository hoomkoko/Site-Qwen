import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HomeCuratedCollection } from '../types';
import { ExperienceCard } from './ExperienceCard';

interface CuratedCollectionsSectionProps {
  collections: HomeCuratedCollection[];
  formatPrice: (price: number) => string;
}

export function CuratedCollectionsSection({
  collections,
  formatPrice,
}: CuratedCollectionsSectionProps) {
  if (!collections.length) return null;

  return (
    <section className="py-section bg-white" aria-label="Curated discovery collections">
      <div className="container">
        <div className="mb-8">
          <span className="bg-marine/10 font-ui text-marine inline-flex items-center rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase">
            Curated Collections
          </span>
          <h2 className="mt-2 text-[clamp(1.45rem,2.9vw,2.35rem)] font-bold">
            Discovery paths built around real traveler intent
          </h2>
          <p className="text-muted-foreground mt-2 max-w-[64ch]">
            Start from the kind of trip you want, then compare the strongest options without hunting
            through the whole catalog.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {collections.map((collection) => (
            <article
              key={collection.id}
              className="border-border rounded-3xl border bg-gradient-to-b from-white to-[#f8fbff] p-5 shadow-sm"
            >
              <div className="mb-4 flex flex-col gap-2">
                <span className="bg-marine/10 font-ui text-marine inline-flex w-fit items-center rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase">
                  {collection.badge}
                </span>
                <h3 className="m-0 text-[clamp(1.25rem,2.6vw,1.9rem)] font-bold">
                  {collection.title}
                </h3>
                <p className="text-muted-foreground m-0 max-w-[68ch]">{collection.description}</p>
                <Link
                  href={collection.href}
                  className="border-border font-ui text-foreground hover:border-marine hover:bg-marine/5 inline-flex w-fit items-center gap-1.5 rounded-xl border bg-white px-4 py-3 text-sm font-bold no-underline transition-all hover:-translate-y-px hover:shadow-md"
                >
                  Explore this collection
                  <ArrowRight size={15} />
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
