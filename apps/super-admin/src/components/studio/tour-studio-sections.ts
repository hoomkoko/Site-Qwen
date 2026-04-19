export const TOUR_STUDIO_SECTIONS = [
  ['basics', 'Basics'],
  ['taxonomy', 'Taxonomy'],
  ['media', 'Media'],
  ['itinerary', 'Itinerary'],
  ['meeting-point', 'Meeting Point'],
  ['pricing-availability', 'Pricing & Availability'],
  ['options', 'Options'],
  ['availability', 'Availability'],
  ['about-activity', 'About This Activity'],
  ['content', 'Content'],
  ['important-info', 'Important Info'],
  ['preview', 'Preview & QA'],
  ['homepage-merchandising', 'SEO & Merchandising'],
] as const;

export type TourStudioSection = (typeof TOUR_STUDIO_SECTIONS)[number][0];

export const DEFAULT_TOUR_STUDIO_SECTION: TourStudioSection = 'basics';

export const TOUR_STUDIO_SECTION_LABELS: Record<TourStudioSection, string> = Object.fromEntries(
  TOUR_STUDIO_SECTIONS
) as Record<TourStudioSection, string>;

export function isTourStudioSection(value: string | undefined): value is TourStudioSection {
  if (!value) return false;
  return TOUR_STUDIO_SECTIONS.some(([sectionId]) => sectionId === value);
}

const LEGACY_SECTION_MAP: Record<string, TourStudioSection> = {
  overview: 'basics',
  logistics: 'meeting-point',
  schedule: 'availability',
  pricing: 'pricing-availability',
  commercials: 'pricing-availability',
  quality: 'preview',
  seo: 'homepage-merchandising',
  publish: 'preview',
};

export function resolveTourStudioSection(value: string | undefined): TourStudioSection | undefined {
  if (!value) return undefined;
  if (isTourStudioSection(value)) return value;
  return LEGACY_SECTION_MAP[value];
}
