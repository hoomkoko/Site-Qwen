import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { summarizeOptionConsistency } from '@/lib/option-consistency-checks';

import type { TourStudioSection } from './tour-studio-sections';

export type StudioCompletionState = 'ready' | 'watch' | 'blocked';

export function getTourStudioSectionCompletion(
  studio: SuperAdminTourStudio
): Record<TourStudioSection, StudioCompletionState> {
  const optionSummary = summarizeOptionConsistency(studio.options, {
    requireDefaultOption: studio.status.toLowerCase() !== 'draft',
  });
  const tourContent =
    studio.tourContent &&
    typeof studio.tourContent === 'object' &&
    !Array.isArray(studio.tourContent)
      ? (studio.tourContent as Record<string, unknown>)
      : null;
  const adminContent =
    tourContent?.admin && typeof tourContent.admin === 'object' && !Array.isArray(tourContent.admin)
      ? (tourContent.admin as Record<string, unknown>)
      : null;
  const importantDetails =
    tourContent?.important &&
    typeof tourContent.important === 'object' &&
    !Array.isArray(tourContent.important)
      ? (tourContent.important as Record<string, unknown>)
      : null;
  const taxonomyContent =
    tourContent?.taxonomy &&
    typeof tourContent.taxonomy === 'object' &&
    !Array.isArray(tourContent.taxonomy)
      ? (tourContent.taxonomy as Record<string, unknown>)
      : null;
  const mediaContent =
    tourContent?.media && typeof tourContent.media === 'object' && !Array.isArray(tourContent.media)
      ? (tourContent.media as Record<string, unknown>)
      : null;
  const meetingInfo =
    studio.meetingInfo &&
    typeof studio.meetingInfo === 'object' &&
    !Array.isArray(studio.meetingInfo)
      ? (studio.meetingInfo as Record<string, unknown>)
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
  const keywordCount =
    (Array.isArray(taxonomyContent?.tags) ? taxonomyContent.tags.length : 0) +
    (Array.isArray(taxonomyContent?.audienceTags) ? taxonomyContent.audienceTags.length : 0) +
    (Array.isArray(taxonomyContent?.travelStyleTags) ? taxonomyContent.travelStyleTags.length : 0) +
    (Array.isArray(taxonomyContent?.seasonalityTags) ? taxonomyContent.seasonalityTags.length : 0);
  const hasPhotoGuidance =
    Boolean(mediaContent?.qualityNotes) || Boolean(mediaContent?.copyrightConfirmed);
  const productLanguage =
    typeof adminContent?.productLanguage === 'string' ? adminContent.productLanguage.trim() : '';
  const hasItineraryStops = studio.itineraryStops.length > 0;
  const hasFaqEntries =
    Array.isArray(tourContent?.faqs) && (tourContent.faqs as unknown[]).length > 0;
  const meetingPoints = Array.isArray(meetingInfo?.meetingPoints)
    ? (meetingInfo.meetingPoints as unknown[])
    : [];
  const hasMeetingCoverage =
    meetingPoints.length > 0 ||
    (typeof meetingInfo?.pickupDetails === 'string' && meetingInfo.pickupDetails.trim().length > 0);
  return {
    'main-information': !hasDescription
      ? 'blocked'
      : !hasEnoughHighlights ||
          !studio.tour.title ||
          !studio.categoryId ||
          productLanguage.length === 0
        ? 'watch'
        : 'ready',
    locations:
      !studio.destinationId || !studio.locationId
        ? 'blocked'
        : hasMeetingCoverage
          ? 'ready'
          : 'watch',
    itinerary: hasItineraryStops ? 'ready' : hasFaqEntries ? 'watch' : 'blocked',
    keywords: keywordCount >= 3 ? 'ready' : keywordCount > 0 ? 'watch' : 'blocked',
    inclusions:
      studio.includes.length >= 2 ? 'ready' : studio.includes.length > 0 ? 'watch' : 'blocked',
    'extra-information': hasImportantInfo ? 'ready' : 'watch',
    photos: !studio.heroImage
      ? 'blocked'
      : studio.gallery.length >= 5 && hasPhotoGuidance
        ? 'ready'
        : 'watch',
    options: (() => {
      if (optionSummary.activeOptions.length === 0) return 'watch' as const;
      if (optionSummary.allSellable) return 'ready' as const;
      return optionSummary.allScheduled ? ('watch' as const) : ('blocked' as const);
    })(),
  };
}
