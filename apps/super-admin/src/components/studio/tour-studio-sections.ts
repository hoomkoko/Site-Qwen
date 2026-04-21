export const TOUR_STUDIO_SECTIONS = [
  ['basics', 'Basics'],
  ['summary-trust', 'Summary & Trust'],
  ['media', 'Media'],
  ['highlights', 'Highlights'],
  ['description', 'Description'],
  ['includes-excludes', 'Includes / Excludes'],
  ['itinerary', 'Itinerary'],
  ['important-info', 'Important Information'],
  ['merchandising-seo', 'Merchandising & SEO'],
  ['options-overview', 'Options Overview'],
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

export function resolveTourStudioSection(value: string | undefined): TourStudioSection | undefined {
  if (!value) return undefined;
  if (isTourStudioSection(value)) return value;
  if (value === 'taxonomy') return 'basics';
  if (value === 'about-activity') return 'summary-trust';
  if (value === 'content') return 'description';
  if (value === 'homepage-merchandising') return 'merchandising-seo';
  if (value === 'availability') return 'options-overview';
  if (value === 'meeting-point') return 'options-overview';
  if (value === 'preview') return 'options-overview';
  return undefined;
}
