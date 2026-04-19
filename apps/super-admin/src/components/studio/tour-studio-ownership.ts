import type { TourStudioSection } from './tour-studio-sections';

interface SectionOwnership {
  summary: string;
  tourOwned: string[];
  optionOwned: string[];
}

const TOUR_STUDIO_OWNERSHIP: Record<TourStudioSection, SectionOwnership> = {
  basics: {
    summary: 'Tour-owned identity and taxonomy.',
    tourOwned: ['Title, subtitle, slug, lifecycle, taxonomy'],
    optionOwned: [],
  },
  media: {
    summary: 'Tour-owned storefront media defaults.',
    tourOwned: ['Hero image, gallery, media ordering'],
    optionOwned: [],
  },
  itinerary: {
    summary: 'Tour-owned storefront content and itinerary defaults.',
    tourOwned: ['Description, highlights, itinerary, FAQs, important information'],
    optionOwned: ['Variant-specific summary only'],
  },
  'meeting-point': {
    summary: 'Tour-owned logistics defaults with optional option overrides.',
    tourOwned: ['Meeting type, pickup defaults, meeting points'],
    optionOwned: ['Only override logistics when the option truly differs'],
  },
  'pricing-availability': {
    summary: 'Tour baseline + option sellable pricing and schedule.',
    tourOwned: ['Reference/base commercial posture'],
    optionOwned: ['Sellable prices, slots, capacity, availability details'],
  },
  options: {
    summary: 'Option-owned sellable variants.',
    tourOwned: ['Default inheritance rules'],
    optionOwned: ['Identity, pricing tiers, schedule, languages, questions, policy overrides'],
  },
  preview: {
    summary: 'Computed QA output from tour + options.',
    tourOwned: ['Readiness and blocker baselines'],
    optionOwned: ['Variant consistency impact on QA'],
  },
  'homepage-merchandising': {
    summary: 'Tour-owned SEO and merchandising posture.',
    tourOwned: ['Featured status, badges/tags, metadata'],
    optionOwned: [],
  },
};

export function getTourStudioOwnership(section: TourStudioSection): SectionOwnership {
  return TOUR_STUDIO_OWNERSHIP[section];
}
