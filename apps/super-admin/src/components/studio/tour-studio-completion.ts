import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { TourStudioSection } from './tour-studio-sections';

export type StudioCompletionState = 'ready' | 'watch' | 'blocked';

export function getTourStudioSectionCompletion(
  studio: SuperAdminTourStudio
): Record<TourStudioSection, StudioCompletionState> {
  const hasOptions = studio.options.length > 0;
  const hasDefaultOption = studio.options.some((option) => option.isDefault);

  return {
    basics: !studio.tour.title || !studio.status ? 'blocked' : 'ready',
    media: !studio.heroImage ? 'blocked' : studio.gallery.length < 3 ? 'watch' : 'ready',
    itinerary: !studio.description
      ? 'blocked'
      : studio.highlights.length < 3 || studio.itineraryStops.length === 0
        ? 'watch'
        : 'ready',
    'meeting-point': studio.meetingPointsCount === 0 ? 'watch' : 'ready',
    'pricing-availability': !hasOptions ? 'blocked' : studio.price === 0 ? 'watch' : 'ready',
    options: !hasOptions ? 'blocked' : hasDefaultOption ? 'ready' : 'watch',
    preview: studio.blockers.length > 0 || studio.warnings.length > 0 ? 'watch' : 'ready',
    'homepage-merchandising':
      studio.isFeatured || studio.badge || studio.customTag ? 'ready' : 'watch',
  };
}
