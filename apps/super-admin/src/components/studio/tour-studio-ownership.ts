import type { TourStudioSection } from './tour-studio-sections';

interface SectionOwnership {
  summary: string;
  tourOwned: string[];
  optionOwned: string[];
}

const TOUR_STUDIO_OWNERSHIP: Record<TourStudioSection, SectionOwnership> = {
  basics: {
    summary: 'Product-owned shell identity and catalog placement.',
    tourOwned: [
      'Title, subtitle, slug, lifecycle, category, destination, location, marketing duration',
    ],
    optionOwned: [],
  },
  media: {
    summary: 'Product-owned storefront media.',
    tourOwned: ['Hero image, gallery, media ordering'],
    optionOwned: [],
  },
  highlights: {
    summary: 'Product-owned marketing highlights.',
    tourOwned: ['Highlights'],
    optionOwned: [],
  },
  description: {
    summary: 'Product-owned long and short marketing copy.',
    tourOwned: ['Short description and long description'],
    optionOwned: [],
  },
  'includes-excludes': {
    summary: 'Product-owned inclusion and exclusion copy.',
    tourOwned: ['Includes, excludes'],
    optionOwned: [],
  },
  itinerary: {
    summary: 'Product-owned itinerary and FAQ narrative.',
    tourOwned: ['Itinerary and FAQs'],
    optionOwned: [],
  },
  'summary-trust': {
    summary: 'Tour-owned summary block with option-derived trust and logistics rollups.',
    tourOwned: ['Reserve now pay later toggle, duration label display'],
    optionOwned: ['Cancellation, logistics, languages, booking questions, add-ons, policy details'],
  },
  'important-info': {
    summary: 'Tour-owned guest-facing rules and restrictions.',
    tourOwned: [
      'What to bring, not allowed, not suitable for, know before you go, accessibility, age/weather notes',
    ],
    optionOwned: [],
  },
  'merchandising-seo': {
    summary: 'Tour-owned SEO, merchandising posture and commercial flags.',
    tourOwned: [
      'Featured status, badges/tags, metadata, marketing badges, trust labels, sell-out/bestseller/top-rated flags',
    ],
    optionOwned: [],
  },
  'options-overview': {
    summary: 'Read-only product rollup derived from option-owned operations.',
    tourOwned: ['Derived from-price, language/logistics/cancellation summaries'],
    optionOwned: ['Pricing, schedule, logistics, languages, policy, booking questions, add-ons'],
  },
};

export function getTourStudioOwnership(section: TourStudioSection): SectionOwnership {
  return TOUR_STUDIO_OWNERSHIP[section];
}
