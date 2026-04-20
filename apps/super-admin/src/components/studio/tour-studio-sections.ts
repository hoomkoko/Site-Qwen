export const TOUR_STUDIO_SECTIONS = [
  ['basics', 'Basics'],
  ['taxonomy', 'Taxonomy'],
  ['about-activity', 'Summary & trust'],
  ['media', 'Media'],
  ['content', 'Content'],
  ['itinerary', 'Itinerary'],
  ['important-info', 'Important info'],
  ['homepage-merchandising', 'SEO & Merchandising'],
  ['availability', 'Options overview'],
  ['meeting-point', 'Options logistics'],
  ['preview', 'Preview & QA'],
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
  return undefined;
}
