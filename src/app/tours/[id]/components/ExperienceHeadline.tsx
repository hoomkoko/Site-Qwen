'use client';
import { Heart, Share2, Play, Star, MapPin, Clock } from 'lucide-react';
import { RenderStars } from './pdpUtils';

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
  location, duration, wishlisted, hasVideo, onWishlist, onShare, onVideo, t,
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
          {rating > 0 && (
            <span className="pdp-headline__meta-item pdp-headline__rating">
              <Star size={15} fill="var(--color-star)" stroke="none" />
              <span className="pdp-headline__rating-num">{avgRating}</span>
              <RenderStars rating={Number(avgRating)} className="pdp-headline__rating-stars" size={13} />
              <span className="pdp-headline__rating-count">({reviewsCount} {reviewLabel})</span>
            </span>
          )}
          {location && (
            <span className="pdp-headline__meta-item">
              <MapPin size={15} /> {location}
            </span>
          )}
          {duration && (
            <span className="pdp-headline__meta-item">
              <Clock size={15} /> {duration}
            </span>
          )}
        </div>

        <div className="pdp-headline__actions">
          <button
            className={`pdp-headline__action-btn${wishlisted ? ' pdp-headline__action-btn--active' : ''}`}
            onClick={onWishlist}
            aria-pressed={wishlisted}
          >
            <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />
            {wishlisted ? uiText('saved', 'Saved') : uiText('save', 'Save')}
          </button>
          <button className="pdp-headline__action-btn" onClick={onShare}>
            <Share2 size={16} /> {uiText('share', 'Share')}
          </button>
          {hasVideo && onVideo && (
            <button className="pdp-headline__action-btn" onClick={onVideo}>
              <Play size={16} /> {uiText('watch_video', 'Video')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
