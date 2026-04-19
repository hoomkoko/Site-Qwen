export const TOUR_STUDIO_TABS = [
  { id: 'basics', label: 'Basics', shortcut: '1' },
  { id: 'media', label: 'Media', shortcut: '2' },
  { id: 'variants-pricing', label: 'Variants & Pricing', shortcut: '3' },
  { id: 'availability', label: 'Availability', shortcut: '4' },
  { id: 'logistics', label: 'Logistics', shortcut: '5' },
  { id: 'about-activity', label: 'About This Activity', shortcut: '6' },
  { id: 'content', label: 'Content', shortcut: '7' },
  { id: 'important-info', label: 'Important Info', shortcut: '8' },
  { id: 'seo-merch', label: 'SEO & Merchandising', shortcut: '9' },
  { id: 'preview-qa', label: 'Preview & QA', shortcut: '0' },
] as const;

export type TourStudioTabId = (typeof TOUR_STUDIO_TABS)[number]['id'];

export const DEFAULT_TAB: TourStudioTabId = 'basics';

/** Map each tab to the section card `overviewId` values that should appear in it. */
export const TAB_OVERVIEW_IDS: Record<TourStudioTabId, readonly string[]> = {
  basics: ['basics'],
  media: ['media'],
  'variants-pricing': ['pricing', 'options'],
  availability: ['pricing'],
  logistics: ['logistics'],
  'about-activity': ['experience'],
  content: ['experience', 'itinerary'],
  'important-info': ['itinerary'],
  'seo-merch': ['merchandising'],
  'preview-qa': ['preview'],
};

/** Derive the active tab from a URL search param string. Falls back to default. */
export function resolveStudioTab(param: string | undefined): TourStudioTabId {
  const valid = TOUR_STUDIO_TABS.map((t) => t.id as string);
  return valid.includes(param ?? '') ? (param as TourStudioTabId) : DEFAULT_TAB;
}
