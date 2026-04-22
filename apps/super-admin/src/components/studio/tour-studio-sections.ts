export const TOUR_STUDIO_SECTIONS = [
  ['main-information', 'Main information'],
  ['locations', 'Locations'],
  ['itinerary', 'Itinerary'],
  ['keywords', 'Keywords'],
  ['inclusions', 'Inclusions'],
  ['extra-information', 'Extra information'],
  ['photos', 'Photos'],
  ['options', 'Options'],
] as const;

export type TourStudioSection = (typeof TOUR_STUDIO_SECTIONS)[number][0];

export const DEFAULT_TOUR_STUDIO_SECTION: TourStudioSection = 'main-information';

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
  if (value === 'basics' || value === 'taxonomy' || value === 'product-category')
    return 'main-information';
  if (value === 'summary-trust' || value === 'ai-content-creator') return 'main-information';
  if (value === 'highlights' || value === 'description' || value === 'content')
    return 'main-information';
  if (value === 'itinerary') return 'itinerary';
  if (value === 'route' || value === 'location-notes') return 'itinerary';
  if (value === 'merchandising-seo' || value === 'homepage-merchandising') return 'keywords';
  if (value === 'includes-excludes') return 'inclusions';
  if (value === 'important-info') return 'extra-information';
  if (value === 'media') return 'photos';
  if (
    value === 'options-overview' ||
    value === 'availability' ||
    value === 'meeting-point' ||
    value === 'preview'
  )
    return 'options';
  return undefined;
}
