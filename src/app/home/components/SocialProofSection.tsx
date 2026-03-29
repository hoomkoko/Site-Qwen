import type { HomeReview } from '../types';
import { FeaturedReviewsRail } from './FeaturedReviewsRail';
import { TripAdvisorProofSection } from './TripAdvisorProofSection';

interface SocialProofSectionProps {
  avgRating: number;
  reviewsTotal: number;
  experiencesTotal: number;
  reviews: HomeReview[];
}

export function SocialProofSection({
  avgRating,
  reviewsTotal,
  experiencesTotal,
  reviews,
}: SocialProofSectionProps) {
  return (
    <section className="home-proof" aria-label="Loved by travelers">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge">Loved by Travelers</span>
          <h2>Real outcomes, real travelers, real confidence</h2>
          <p>Social proof designed as one concise trust zone, not scattered repetition.</p>
        </div>

        <div className="home-proof__stats">
          <article>
            <strong>{avgRating.toFixed(1)}</strong>
            <span>Average rating</span>
          </article>
          <article>
            <strong>{reviewsTotal.toLocaleString()}+</strong>
            <span>Verified reviews</span>
          </article>
          <article>
            <strong>{experiencesTotal}</strong>
            <span>Active experiences</span>
          </article>
        </div>

        <TripAdvisorProofSection />
        <FeaturedReviewsRail reviews={reviews} />
      </div>
    </section>
  );
}
