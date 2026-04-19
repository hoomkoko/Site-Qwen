import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { TourStudioSection } from './tour-studio-sections';

export type StudioCompletionState = 'ready' | 'watch' | 'blocked';

export function getTourStudioSectionCompletion(
  studio: SuperAdminTourStudio
): Record<TourStudioSection, StudioCompletionState> {
  const readiness = studio.publishReadiness;
  const hasOptions = studio.options.length > 0;
  const hasDefaultOption = studio.options.some((option) => option.isDefault);
  const activeOptions = studio.options.filter((o) => o.status.toLowerCase() !== 'inactive');
  const allScheduled = activeOptions.every((o) => o.scheduleSummary !== 'Schedule needed');

  const tourContent =
    studio.tourContent &&
    typeof studio.tourContent === 'object' &&
    !Array.isArray(studio.tourContent)
      ? (studio.tourContent as Record<string, unknown>)
      : null;
  const aboutActivity =
    tourContent?.aboutActivity &&
    typeof tourContent.aboutActivity === 'object' &&
    !Array.isArray(tourContent.aboutActivity)
      ? (tourContent.aboutActivity as Record<string, unknown>)
      : null;
  const importantDetails =
    tourContent?.important &&
    typeof tourContent.important === 'object' &&
    !Array.isArray(tourContent.important)
      ? (tourContent.important as Record<string, unknown>)
      : null;
  const summaryContent =
    tourContent?.summary &&
    typeof tourContent.summary === 'object' &&
    !Array.isArray(tourContent.summary)
      ? (tourContent.summary as Record<string, unknown>)
      : null;
  const hasImportantInfo =
    (Array.isArray(importantDetails?.whatToBring) && importantDetails.whatToBring.length > 0) ||
    (Array.isArray(importantDetails?.notAllowed) && importantDetails.notAllowed.length > 0) ||
    (Array.isArray(importantDetails?.notSuitableFor) &&
      importantDetails.notSuitableFor.length > 0) ||
    (Array.isArray(importantDetails?.knowBeforeYouGo) &&
      importantDetails.knowBeforeYouGo.length > 0);

  const hasDescription = Boolean(studio.description);
  const hasEnoughHighlights = studio.highlights.length >= 3;

  return {
    basics: !studio.tour.title || !studio.status ? 'blocked' : 'ready',
    taxonomy: studio.categoryId ? 'ready' : 'watch',
    media: !studio.heroImage ? 'blocked' : studio.gallery.length < 3 ? 'watch' : 'ready',
    itinerary: !hasDescription
      ? 'blocked'
      : !hasEnoughHighlights || studio.itineraryStops.length === 0
        ? 'watch'
        : 'ready',
    'meeting-point': studio.meetingPointsCount === 0 ? 'watch' : 'ready',
    'pricing-availability': !hasOptions ? 'blocked' : studio.price === 0 ? 'watch' : 'ready',
    options: !hasOptions ? 'blocked' : hasDefaultOption ? 'ready' : 'watch',
    availability: (() => {
      if (activeOptions.length === 0) return 'watch' as const;
      const allSellable = activeOptions.every(
        (o) => o.scheduleSummary !== 'Schedule needed' && o.readinessScore >= 60
      );
      if (allSellable) return 'ready' as const;
      return allScheduled ? ('watch' as const) : ('blocked' as const);
    })(),
    'about-activity': aboutActivity?.cancellation || aboutActivity?.ticketType ? 'ready' : 'watch',
    content: !hasDescription ? 'blocked' : !hasEnoughHighlights ? 'watch' : 'ready',
    'important-info': hasImportantInfo ? 'ready' : 'watch',
    preview:
      readiness.blockers.length > 0 ? 'blocked' : readiness.warnings.length > 0 ? 'watch' : 'ready',
    'homepage-merchandising': (() => {
      const hasBadgeOrTag = Boolean(studio.badge || studio.customTag);
      const hasTrustSignals =
        Array.isArray(summaryContent?.trustLabels) && summaryContent.trustLabels.length > 0;
      const hasMarketingBadges =
        Array.isArray(summaryContent?.marketingBadges) && summaryContent.marketingBadges.length > 0;
      if (studio.isFeatured && hasBadgeOrTag && hasTrustSignals && hasMarketingBadges)
        return 'ready' as const;
      return 'watch' as const;
    })(),
  };
}
