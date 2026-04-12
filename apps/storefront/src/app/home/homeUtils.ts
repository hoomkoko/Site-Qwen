import type { HomeTour } from './types';

export const HOME_HERO_FALLBACK = [
  '/images/hero_1.jpg',
  '/images/hero_hq.png',
  '/images/old_city_hq.png',
  '/images/dinner_show_hq.png',
];

export function safeTranslate(value: string, key: string, fallback: string): string {
  if (!value || value === key) return fallback;
  return value;
}

export function normalizeDuration(
  tour: Pick<HomeTour, 'durationText' | 'durationHours' | 'durationParams'>
): string {
  if (tour.durationText && tour.durationText.trim()) return tour.durationText;

  if (typeof tour.durationHours === 'number' && !Number.isNaN(tour.durationHours)) {
    if (tour.durationHours < 1) {
      const minutes = Math.max(1, Math.round(tour.durationHours * 60));
      return `${minutes} min`;
    }
    if (Number.isInteger(tour.durationHours)) {
      return `${tour.durationHours}h`;
    }
    return `${tour.durationHours.toFixed(1)}h`;
  }

  if (tour.durationParams && typeof tour.durationParams === 'object') {
    const params = tour.durationParams as Record<string, unknown>;
    const hours = params.hours;
    const minutes = params.minutes;

    if (typeof hours === 'number' && typeof minutes === 'number' && (hours > 0 || minutes > 0)) {
      if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
      if (hours > 0) return `${hours}h`;
      return `${minutes}m`;
    }
  }

  return 'Flexible duration';
}

export function estimateReadingTime(content: unknown, fallbackMinutes = 4): number {
  if (!content) return fallbackMinutes;

  let text = '';
  if (typeof content === 'string') {
    text = content;
  } else {
    try {
      text = JSON.stringify(content);
    } catch {
      return fallbackMinutes;
    }
  }

  const wordCount = text
    .replace(/[{}[\]"',.:;()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

  if (!wordCount) return fallbackMinutes;
  return Math.max(2, Math.ceil(wordCount / 220));
}

export function averageRating(tours: HomeTour[]): number {
  if (!tours.length) return 4.8;

  const weighted = tours.reduce(
    (acc, tour) => {
      const count = Math.max(1, tour.reviewCount || 0);
      acc.rating += tour.rating * count;
      acc.reviews += count;
      return acc;
    },
    { rating: 0, reviews: 0 }
  );

  if (!weighted.reviews) return 4.8;
  return Math.max(0, Math.min(5, weighted.rating / weighted.reviews));
}

export function totalReviewCount(tours: HomeTour[]): number {
  const total = tours.reduce((sum, tour) => sum + (tour.reviewCount || 0), 0);
  return total > 0 ? total : 1200;
}
