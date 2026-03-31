import { Star } from 'lucide-react';

interface Props { avgRating: number; reviewsTotal: number; }

export function TripAdvisorProofSection({ avgRating, reviewsTotal }: Props) {
  return (
    <div className="home-tripadvisor-header">
      <span className="home-tripadvisor-header__badge">TripAdvisor</span>
      <div className="home-tripadvisor-header__stars">
        {[1,2,3,4,5].map(i => (
          <Star key={i} size={18} fill="currentColor" />
        ))}
      </div>
      <p className="home-tripadvisor-header__score">
        {avgRating.toFixed(1)} Rating · {reviewsTotal.toLocaleString()}+ Reviews
      </p>
    </div>
  );
}
