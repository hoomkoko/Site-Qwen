export const TOUR_STUDIO_TABS = [
  { id: 'overview', label: 'Overview', shortcut: '1' },
  { id: 'pricing', label: 'Pricing', shortcut: '2' },
  { id: 'schedule', label: 'Schedule', shortcut: '3' },
  { id: 'media', label: 'Media', shortcut: '4' },
  { id: 'options', label: 'Options', shortcut: '5' },
  { id: 'seo', label: 'SEO & Merch', shortcut: '6' },
  { id: 'publish', label: 'Publish', shortcut: '7' },
] as const;

export type TourStudioTabId = (typeof TOUR_STUDIO_TABS)[number]['id'];

export const DEFAULT_TAB: TourStudioTabId = 'overview';

/** Map each tab to the section card `overviewId` values that should appear in it. */
export const TAB_OVERVIEW_IDS: Record<TourStudioTabId, readonly string[]> = {
  overview: ['basics', 'experience', 'itinerary'],
  pricing: ['pricing'],
  schedule: ['logistics'],
  media: ['media'],
  options: ['options'],
  seo: ['merchandising'],
  publish: ['preview'],
};

/** Derive the active tab from a URL search param string. Falls back to default. */
export function resolveStudioTab(param: string | undefined): TourStudioTabId {
  const valid = TOUR_STUDIO_TABS.map((t) => t.id as string);
  return valid.includes(param ?? '') ? (param as TourStudioTabId) : DEFAULT_TAB;
}
