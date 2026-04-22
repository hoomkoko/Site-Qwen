import type { TourStudioSection } from './tour-studio-sections';

interface SectionOwnership {
  summary: string;
  tourOwned: string[];
  optionOwned: string[];
}

const TOUR_STUDIO_OWNERSHIP: Record<TourStudioSection, SectionOwnership> = {
  'create-new-product': {
    summary: 'Product-owned foundation settings and catalog classification.',
    tourOwned: ['Product language, product category, initial draft posture, catalog placement'],
    optionOwned: [],
  },
  'main-information': {
    summary: 'Product-owned long-form and short-form marketing copy.',
    tourOwned: ['Title, subtitle, highlights, descriptions'],
    optionOwned: [],
  },
  locations: {
    summary: 'Product-owned destination framing, itinerary, and location notes.',
    tourOwned: ['Itinerary and FAQs'],
    optionOwned: [],
  },
  keywords: {
    summary: 'Product-owned SEO, merchandising posture, and discovery metadata.',
    tourOwned: [
      'Keyword tags, audience/travel style/seasonality tags, featured status, badges, metadata',
    ],
    optionOwned: [],
  },
  inclusions: {
    summary: 'Product-owned inclusion and exclusion copy.',
    tourOwned: ['Includes, excludes, meal and drink guidance'],
    optionOwned: [],
  },
  'extra-information': {
    summary: 'Product-owned guest-facing rules, restrictions, and support notes.',
    tourOwned: [
      'What to bring, not allowed, not suitable for, know before you go, accessibility, support contacts',
    ],
    optionOwned: [],
  },
  photos: {
    summary: 'Product-owned storefront media.',
    tourOwned: ['Hero image, gallery, media ordering'],
    optionOwned: [],
  },
  options: {
    summary: 'Read-only product rollup derived from option-owned operations.',
    tourOwned: ['Derived from-price, language/logistics/cancellation summaries'],
    optionOwned: ['Pricing, schedule, logistics, languages, policy, cut-off, add-ons'],
  },
};

export function getTourStudioOwnership(section: TourStudioSection): SectionOwnership {
  return TOUR_STUDIO_OWNERSHIP[section];
}
