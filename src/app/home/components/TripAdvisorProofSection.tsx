import Link from 'next/link';
import { ArrowUpRight, Star } from 'lucide-react';

export function TripAdvisorProofSection() {
  return (
    <section className="home-tripadvisor" aria-label="TripAdvisor proof">
      <div className="home-tripadvisor__brand">
        <span className="home-tripadvisor__badge">TripAdvisor</span>
        <h3>4.5 / 5 from verified traveler reviews</h3>
      </div>
      <div className="home-tripadvisor__score" aria-label="TripAdvisor score">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} size={15} fill="currentColor" />
        ))}
      </div>
      <Link
        href="https://www.tripadvisor.com/Attraction_Review-g293974-d28266909-Reviews-SeaLand_Trip-Istanbul.html"
        target="_blank"
        rel="noopener noreferrer"
        className="home-tripadvisor__link"
      >
        Read all reviews
        <ArrowUpRight size={14} />
      </Link>
    </section>
  );
}
