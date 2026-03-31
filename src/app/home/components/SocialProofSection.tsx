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
  reviews,
}: SocialProofSectionProps) {
  return (
    <section className="home-proof" aria-label="Loved by travelers">
      <div className="container">
        <div className="home-section-head home-section-head--centered">
          <TripAdvisorProofSection avgRating={avgRating} reviewsTotal={reviewsTotal} />
          <h2>Loved by Travelers Worldwide</h2>
        </div>
        <FeaturedReviewsRail reviews={reviews} />
      </div>
    </section>
  );
}
