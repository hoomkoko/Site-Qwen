import type { HomeReview } from '../types';
import { FeaturedReviewsRail } from './FeaturedReviewsRail';
import { TripAdvisorProofSection } from './TripAdvisorProofSection';

interface SocialProofSectionProps {
  avgRating: number;
  reviewsTotal: number;
  experiencesTotal: number;
  reviews: HomeReview[];
}

export function SocialProofSection({ avgRating, reviewsTotal, reviews }: SocialProofSectionProps) {
  return (
    <section
      className="bg-gray-900 py-[var(--section-py-lg)] text-white"
      aria-label="Loved by travelers"
    >
      <div className="container mx-auto max-w-[1440px] px-8 max-[480px]:px-4 max-md:px-5">
        <div className="mb-12 text-center">
          <TripAdvisorProofSection avgRating={avgRating} reviewsTotal={reviewsTotal} />
          <h2 className="mt-2 text-[clamp(1.45rem,2.9vw,2.35rem)] text-white">
            Loved by Travelers Worldwide
          </h2>
        </div>
        <FeaturedReviewsRail reviews={reviews} />
      </div>
    </section>
  );
}
