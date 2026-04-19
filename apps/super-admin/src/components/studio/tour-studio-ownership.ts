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
  taxonomy: {
    summary: 'Tour-owned discovery and catalog classification.',
    tourOwned: ['Category, destination, tour type, theme, activity level'],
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
  availability: {
    summary: 'Cross-option schedule, capacity and sellability operations dashboard.',
    tourOwned: ['Schedule readiness overview, bulk operations, schedule cloning'],
    optionOwned: ['Option-level schedule, capacity and blackout configuration'],
  },
  'about-activity': {
    summary: 'Tour-owned storefront trust signals.',
    tourOwned: [
      'Cancellation, ticket type, confirmation, pickup, accessibility, duration, guide info, languages',
    ],
    optionOwned: [],
  },
  content: {
    summary: 'Tour-owned storefront content and marketing copy.',
    tourOwned: ['Short/long description, highlights, inclusions, exclusions, FAQ'],
    optionOwned: ['Variant-specific summary only'],
  },
  'important-info': {
    summary: 'Tour-owned guest-facing rules and restrictions.',
    tourOwned: [
      'What to bring, not allowed, not suitable for, know before you go, accessibility, age/weather notes',
    ],
    optionOwned: [],
  },
  preview: {
    summary: 'Computed QA output from tour + options.',
    tourOwned: ['Readiness and blocker baselines'],
    optionOwned: ['Variant consistency impact on QA'],
  },
  'homepage-merchandising': {
    summary: 'Tour-owned SEO, merchandising posture and commercial flags.',
    tourOwned: [
      'Featured status, badges/tags, metadata, marketing badges, trust labels, sell-out/bestseller/top-rated flags',
    ],
    optionOwned: [],
  },
};

export function getTourStudioOwnership(section: TourStudioSection): SectionOwnership {
  return TOUR_STUDIO_OWNERSHIP[section];
}
