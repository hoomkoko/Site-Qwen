import { Star } from 'lucide-react';

interface Props {
  avgRating: number;
  reviewsTotal: number;
}

export function TripAdvisorProofSection({ avgRating, reviewsTotal }: Props) {
  return (
    <div className="mb-4 flex flex-col items-center gap-2">
      <span className="text-[0.72rem] font-bold tracking-[0.1em] text-emerald-400 uppercase">
        TripAdvisor
      </span>
      <div className="flex gap-0.5 text-emerald-400">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={18} fill="currentColor" />
        ))}
      </div>
      <p className="m-0 text-[0.9rem] font-bold text-white/80">
        {avgRating.toFixed(1)} Rating · {reviewsTotal.toLocaleString()}+ Reviews
      </p>
    </div>
  );
}
