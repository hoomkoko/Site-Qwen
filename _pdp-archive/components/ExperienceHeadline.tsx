'use client';
import { Heart, Share2, Star, MapPin } from 'lucide-react';

interface Props {
  title: string;
  subtitle?: string;
  badge?: string;
  isGroupPackage?: boolean;
  rating: number;
  reviewsCount: number;
  avgRating: string | number;
  reviewLabel: string;
  location?: string;
  duration?: string;
  wishlisted: boolean;
  hasVideo?: boolean;
  onWishlist: () => void;
  onShare: () => void;
  onVideo?: () => void;
  t: (key: string) => string;
}

export function ExperienceHeadline({
  title, subtitle, badge, isGroupPackage, rating, reviewsCount, avgRating, reviewLabel,
  location, wishlisted, onWishlist, onShare, t,
}: Props) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  return (
    <div className="pdp-headline-wrap">
      <div className="pdp-headline">
        {badge && (
          <span className={`pdp-headline__badge${isGroupPackage ? ' pdp-headline__badge--combo' : ''}`}>
            {isGroupPackage && 'Combo: '}{badge}
          </span>
        )}

        <h1 className="pdp-headline__title">{title}</h1>
        {subtitle && <p className="pdp-headline__subtitle">{subtitle}</p>}

        <div className="pdp-headline__meta">
          <div className="pdp-headline__meta-left">
            {rating > 0 && (
              <span className="pdp-headline__rating">
                <Star size={15} fill="currentColor" className="pdp-headline__star" />
                <span className="pdp-headline__rating-num">{avgRating}</span>
                <span className="pdp-headline__rating-count">({reviewsCount} {reviewLabel})</span>
              </span>
            )}
            {location && (
              <span className="pdp-headline__location">
                <MapPin size={14} />
                {location}
              </span>
            )}
          </div>

          <div className="pdp-headline__meta-actions">
            <button
              className={`pdp-headline__text-btn${wishlisted ? ' pdp-headline__text-btn--saved' : ''}`}
              onClick={onWishlist}
              aria-pressed={wishlisted}
            >
              <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
              {wishlisted ? uiText('saved', 'Saved') : uiText('save', 'Save')}
            </button>
            <button className="pdp-headline__text-btn" onClick={onShare}>
              <Share2 size={15} />
              {uiText('share', 'Share')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
