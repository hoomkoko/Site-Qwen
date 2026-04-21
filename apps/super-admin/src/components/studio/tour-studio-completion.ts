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
  const cancellationSummary = studio.aggregatedCancellationSummary.toLowerCase();
  const languageSummary = studio.aggregatedLanguageSummary.toLowerCase();
  const logisticsSummary = studio.aggregatedLogisticsSummary.toLowerCase();
  const hasOptionTrustSignals =
    studio.activeOptionsCount > 0 &&
    !cancellationSummary.includes('pending') &&
    !languageSummary.includes('no operational languages configured') &&
    !logisticsSummary.includes('pending');

  return {
    basics: !studio.tour.title || !studio.status ? 'blocked' : 'ready',
    'summary-trust': hasOptionTrustSignals ? 'ready' : 'watch',
    media: !studio.heroImage ? 'blocked' : studio.gallery.length < 3 ? 'watch' : 'ready',
    highlights: !hasEnoughHighlights
      ? studio.highlights.length > 0
        ? 'watch'
        : 'blocked'
      : 'ready',
    description: !hasDescription ? 'blocked' : 'ready',
    'includes-excludes':
      studio.includes.length >= 2 ? 'ready' : studio.includes.length > 0 ? 'watch' : 'blocked',
    itinerary: !hasDescription
      ? 'blocked'
      : !hasEnoughHighlights || studio.itineraryStops.length === 0
        ? 'watch'
        : 'ready',
    'options-overview': (() => {
      if (optionSummary.activeOptions.length === 0) return 'watch' as const;
      if (optionSummary.allSellable) return 'ready' as const;
      return optionSummary.allScheduled ? ('watch' as const) : ('blocked' as const);
    })(),
    'important-info': hasImportantInfo ? 'ready' : 'watch',
    'merchandising-seo': (() => {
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
