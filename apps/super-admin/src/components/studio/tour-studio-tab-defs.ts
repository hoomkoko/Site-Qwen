export const TOUR_STUDIO_TABS = [
  { id: 'basics', label: 'Basics & Summary', shortcut: '1' },
  { id: 'media', label: 'Media', shortcut: '2' },
  { id: 'content', label: 'Content', shortcut: '3' },
  { id: 'seo-merch', label: 'Merchandising & SEO', shortcut: '4' },
  { id: 'options', label: 'Options Overview', shortcut: '5' },
] as const;

export type TourStudioTabId = (typeof TOUR_STUDIO_TABS)[number]['id'];

export const DEFAULT_TAB: TourStudioTabId = 'basics';

/** Map each tab to the section card `overviewId` values that should appear in it. */
export const TAB_OVERVIEW_IDS: Record<TourStudioTabId, readonly string[]> = {
  basics: ['basics', 'summary-trust'],
  media: ['media'],
  content: ['highlights', 'description', 'includes-excludes', 'itinerary', 'important-info'],
  options: ['options-overview'],
  'seo-merch': ['merchandising-seo'],
};

const LEGACY_TAB_ALIASES: Record<string, TourStudioTabId> = {
  availability: 'options',
  logistics: 'options',
  'about-activity': 'basics',
  'important-info': 'content',
  'preview-qa': 'options',
};

/** Derive the active tab from a URL search param string. Falls back to default. */
export function resolveStudioTab(param: string | undefined): TourStudioTabId {
  if (!param) return DEFAULT_TAB;
  const valid = TOUR_STUDIO_TABS.map((t) => t.id as string);
  if (valid.includes(param)) return param as TourStudioTabId;
  if (LEGACY_TAB_ALIASES[param]) return LEGACY_TAB_ALIASES[param];
  return DEFAULT_TAB;
}
