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
  basics: ['basics', 'taxonomy'],
  media: ['media'],
  'variants-pricing': ['pricing', 'options'],
  availability: ['availability'],
  logistics: ['logistics'],
  'about-activity': ['about-activity'],
  content: ['content', 'itinerary'],
  'important-info': ['important-info'],
  'seo-merch': ['merchandising'],
  'preview-qa': ['preview'],
};

// ─── Legacy tab aliases for backward-compatible URL resolution ────────────────
const LEGACY_TAB_MAP: Record<string, TourStudioTabId> = {
  overview: 'basics',
  pricing: 'variants-pricing',
  schedule: 'logistics',
  options: 'variants-pricing',
  publish: 'preview-qa',
  seo: 'seo-merch',
};

/** Derive the active tab from a URL search param string. Falls back to default. */
export function resolveStudioTab(param: string | undefined): TourStudioTabId {
  if (!param) return DEFAULT_TAB;
  const valid = TOUR_STUDIO_TABS.map((t) => t.id as string);
  if (valid.includes(param)) return param as TourStudioTabId;
  return LEGACY_TAB_MAP[param] ?? DEFAULT_TAB;
}
