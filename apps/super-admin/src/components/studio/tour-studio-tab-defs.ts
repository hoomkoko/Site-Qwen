export const TOUR_STUDIO_TABS = [
  { id: 'basics', label: 'Basics', shortcut: '1' },
  { id: 'media', label: 'Media', shortcut: '2' },
  { id: 'availability', label: 'Options overview', shortcut: '3' },
  { id: 'logistics', label: 'Options logistics', shortcut: '4' },
  { id: 'about-activity', label: 'Summary & trust', shortcut: '5' },
  { id: 'content', label: 'Content', shortcut: '6' },
  { id: 'important-info', label: 'Important Info', shortcut: '7' },
  { id: 'seo-merch', label: 'SEO & Merchandising', shortcut: '8' },
  { id: 'preview-qa', label: 'Preview & QA', shortcut: '9' },
] as const;

export type TourStudioTabId = (typeof TOUR_STUDIO_TABS)[number]['id'];

export const DEFAULT_TAB: TourStudioTabId = 'basics';

/** Map each tab to the section card `overviewId` values that should appear in it. */
export const TAB_OVERVIEW_IDS: Record<TourStudioTabId, readonly string[]> = {
  basics: ['basics', 'taxonomy'],
  media: ['media'],
  availability: ['availability'],
  logistics: ['logistics'],
  'about-activity': ['about-activity'],
  content: ['content', 'itinerary'],
  'important-info': ['important-info'],
  'seo-merch': ['merchandising'],
  'preview-qa': ['preview'],
};

/** Derive the active tab from a URL search param string. Falls back to default. */
export function resolveStudioTab(param: string | undefined): TourStudioTabId {
  if (!param) return DEFAULT_TAB;
  const valid = TOUR_STUDIO_TABS.map((t) => t.id as string);
  if (valid.includes(param)) return param as TourStudioTabId;
  return DEFAULT_TAB;
}
