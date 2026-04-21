import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { summarizeOptionConsistency } from '@/lib/option-consistency-checks';

import { isKnownBadge, isKnownTag } from '@/lib/merchandising-taxonomy';

import { getTourStudioSectionCompletion } from './tour-studio-completion';
import type { TourStudioSection } from './tour-studio-sections';
import { DEFAULT_TAB, TAB_OVERVIEW_IDS, type TourStudioTabId } from './tour-studio-tab-defs';

export type FormSection = TourStudioSection;

export interface SectionCardDef {
  id: FormSection;
  overviewId: string;
  label: string;
  kicker: string;
  getSummary: (studio: SuperAdminTourStudio) => string;
  getWarnings: (studio: SuperAdminTourStudio) => string[];
  getCompletionState: (studio: SuperAdminTourStudio) => 'ready' | 'watch' | 'blocked';
}

export const SECTION_CARDS: SectionCardDef[] = [
  {
    id: 'basics',
    overviewId: 'basics',
    label: 'Basics',
    kicker: 'Identity & catalog shell',
    getSummary: (s) =>
      [s.tour.title, s.subtitle ?? null, s.tour.category, s.tour.city].filter(Boolean).join(' · '),
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.slug) warnings.push('Slug not set');
      if (!s.categoryId) warnings.push('Category missing');
      if (!s.destinationId) warnings.push('Destination missing');
      if (!s.locationId) warnings.push('Location missing');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s).basics,
  },
  {
    id: 'summary-trust',
    overviewId: 'summary-trust',
    label: 'Summary & Trust',
    kicker: 'Derived option summaries',
    getSummary: (s) =>
      [
        s.fromPriceSummary,
        s.aggregatedLanguageSummary,
        s.aggregatedLogisticsSummary,
        s.aggregatedCancellationSummary,
      ]
        .filter(Boolean)
        .join(' · '),
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (s.activeOptionsCount === 0) warnings.push('No active options for derived rollups');
      if (s.aggregatedLanguageSummary.toLowerCase().includes('no operational')) {
        warnings.push('Language rollup incomplete');
      }
      if (s.aggregatedLogisticsSummary.toLowerCase().includes('pending')) {
        warnings.push('Logistics rollup incomplete');
      }
      if (s.aggregatedCancellationSummary.toLowerCase().includes('pending')) {
        warnings.push('Cancellation rollup incomplete');
      }
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['summary-trust'],
  },
  {
    id: 'media',
    overviewId: 'media',
    label: 'Media',
    kicker: 'Hero & gallery',
    getSummary: (s) =>
      `${s.heroImage ? 'Hero set' : 'No hero'} · ${s.gallery.length} gallery image${s.gallery.length === 1 ? '' : 's'}`,
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.heroImage) warnings.push('Missing hero image');
      if (s.gallery.length < 3) warnings.push('Gallery needs at least 3 images');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s).media,
  },
  {
    id: 'highlights',
    overviewId: 'highlights',
    label: 'Highlights',
    kicker: 'Marketing highlights',
    getSummary: (s) => `${s.highlights.length} highlight${s.highlights.length === 1 ? '' : 's'}`,
    getWarnings: (s) =>
      s.highlights.length >= 3 ? [] : ['Add at least 3 highlights for storefront quality'],
    getCompletionState: (s) => getTourStudioSectionCompletion(s).highlights,
  },
  {
    id: 'description',
    overviewId: 'description',
    label: 'Description',
    kicker: 'Short + long copy',
    getSummary: (s) =>
      s.description
        ? `${Math.max(s.description.length, 0)} characters`
        : 'Long description missing',
    getWarnings: (s) => (s.description ? [] : ['Long description missing']),
    getCompletionState: (s) => getTourStudioSectionCompletion(s).description,
  },
  {
    id: 'includes-excludes',
    overviewId: 'includes-excludes',
    label: 'Includes / Excludes',
    kicker: 'Scope clarity',
    getSummary: (s) => `${s.includes.length} includes · ${s.excludes.length} excludes`,
    getWarnings: (s) => (s.includes.length > 0 ? [] : ['Includes list is empty']),
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['includes-excludes'],
  },
  {
    id: 'itinerary',
    overviewId: 'itinerary',
    label: 'Itinerary',
    kicker: 'Stops & flow',
    getSummary: (s) =>
      s.itineraryStops.length > 0
        ? `${s.itineraryStops.length} stop${s.itineraryStops.length === 1 ? '' : 's'} configured`
        : 'No itinerary stops configured',
    getWarnings: (s) => (s.itineraryStops.length > 0 ? [] : ['Itinerary is missing']),
    getCompletionState: (s) => getTourStudioSectionCompletion(s).itinerary,
  },
  {
    id: 'important-info',
    overviewId: 'important-info',
    label: 'Important Information',
    kicker: 'Guest-facing restrictions',
    getSummary: (s) =>
      s.importantInfo.length > 0
        ? `${s.importantInfo.length} important note${s.importantInfo.length === 1 ? '' : 's'}`
        : 'No important information provided',
    getWarnings: (s) =>
      s.importantInfo.length > 0 ? [] : ['Consider adding key restrictions and expectations'],
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['important-info'],
  },
  {
    id: 'merchandising-seo',
    overviewId: 'merchandising-seo',
    label: 'Merchandising & SEO',
    kicker: 'Feature posture and metadata',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(s.isFeatured ? 'Featured' : 'Not featured');
      if (s.badge) parts.push(`Badge: ${s.badge}${isKnownBadge(s.badge) ? '' : ' (custom)'}`);
      if (s.customTag)
        parts.push(`Tag: ${s.customTag}${isKnownTag(s.customTag) ? '' : ' (custom)'}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.badge && !s.customTag) warnings.push('No merchandising badge/tag set');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['merchandising-seo'],
  },
  {
    id: 'options-overview',
    overviewId: 'options-overview',
    label: 'Options Overview',
    kicker: 'Option-owned operations (read-only)',
    getSummary: (s) => {
      const optionSummary = summarizeOptionConsistency(s.options, {
        requireDefaultOption: s.status.toLowerCase() !== 'draft',
      });
      if (optionSummary.activeOptions.length === 0) return 'No active options';
      return `${optionSummary.activeOptions.length} active · ${s.fromPriceSummary}`;
    },
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (s.activeOptionsCount === 0) warnings.push('Create the first option');
      if (s.options.length > 0 && !s.options.some((option) => option.isDefault)) {
        warnings.push('No default option selected');
      }
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['options-overview'],
  },
];

export const SECTION_TO_TAB: Record<FormSection, TourStudioTabId> = {
  basics: 'basics',
  'summary-trust': 'basics',
  media: 'media',
  highlights: 'content',
  description: 'content',
  'includes-excludes': 'content',
  itinerary: 'content',
  'important-info': 'content',
  'merchandising-seo': 'seo-merch',
  'options-overview': 'options',
};

export function resolveTabForSection(section: FormSection) {
  return SECTION_TO_TAB[section] ?? DEFAULT_TAB;
}

export function getFirstSectionForTab(tabId: TourStudioTabId): FormSection {
  return (
    SECTION_CARDS.find((card) => TAB_OVERVIEW_IDS[tabId].includes(card.overviewId))?.id ?? 'basics'
  );
}
