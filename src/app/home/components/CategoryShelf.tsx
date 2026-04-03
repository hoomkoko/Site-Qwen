import type { HomeCategory } from '../types';
import { CategoryCard } from './CategoryCard';

interface CategoryShelfProps {
  categories: HomeCategory[];
}

export function CategoryShelf({ categories }: CategoryShelfProps) {
  if (!categories.length) return null;

  return (
    <section className="py-section bg-muted" aria-label="Browse by category">
      <div className="container">
        <div className="mb-8">
          <span className="bg-marine/10 font-ui text-marine inline-flex items-center rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase">
            Browse by Category
          </span>
          <h2 className="mt-2 text-[clamp(1.45rem,2.9vw,2.35rem)] font-bold">
            Pick a style, then discover the best match
          </h2>
          <p className="text-muted-foreground mt-2 max-w-[64ch]">
            Move from intent to itinerary with clear category paths.
          </p>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,240px))] gap-4">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </div>
    </section>
  );
}
