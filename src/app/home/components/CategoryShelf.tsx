import type { HomeCategory } from '../types';
import { CategoryCard } from './CategoryCard';

interface CategoryShelfProps {
  categories: HomeCategory[];
}

export function CategoryShelf({ categories }: CategoryShelfProps) {
  if (!categories.length) return null;

  return (
    <section className="home-categories" aria-label="Browse by category">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge">Browse by Category</span>
          <h2>Pick a style, then discover the best match</h2>
          <p>Move from intent to itinerary with clear category paths.</p>
        </div>

        <div className="home-category-grid">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </div>
    </section>
  );
}
