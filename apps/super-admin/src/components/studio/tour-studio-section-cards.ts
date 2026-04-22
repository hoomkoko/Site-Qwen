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

function getProductLanguage(studio: SuperAdminTourStudio) {
  if (
    !studio.tourContent ||
    typeof studio.tourContent !== 'object' ||
    Array.isArray(studio.tourContent)
  )
    return '';
  const admin =
    'admin' in studio.tourContent &&
    studio.tourContent.admin &&
    typeof studio.tourContent.admin === 'object' &&
    !Array.isArray(studio.tourContent.admin)
      ? (studio.tourContent.admin as Record<string, unknown>)
      : null;
  return typeof admin?.productLanguage === 'string' ? admin.productLanguage.trim() : '';
}

export const SECTION_CARDS: SectionCardDef[] = [
  {
    id: 'create-new-product',
    overviewId: 'create-new-product',
    label: 'Create a new product',
    kicker: 'Foundation and classification',
    getSummary: (s) =>
      [
        s.tour.category,
        s.tour.city,
        s.categoryId ? 'Category set' : null,
        getProductLanguage(s) ? 'Language set' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!getProductLanguage(s)) warnings.push('Product language missing');
      if (!s.categoryId) warnings.push('Category missing');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['create-new-product'],
  },
  {
    id: 'main-information',
    overviewId: 'main-information',
    label: 'Main information',
    kicker: 'Headline copy and editorial description',
    getSummary: (s) =>
      [s.tour.title, s.subtitle, `${s.highlights.length} highlights`].filter(Boolean).join(' · '),
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.tour.title) warnings.push('Title missing');
      if (!s.description) warnings.push('Description missing');
      if (s.highlights.length < 3) warnings.push('Add at least 3 highlights');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['main-information'],
  },
  {
    id: 'locations',
    overviewId: 'locations',
    label: 'Locations',
    kicker: 'Destination and route coverage',
    getSummary: (s) =>
      s.itineraryStops.length > 0
        ? `${s.itineraryStops.length} stop${s.itineraryStops.length === 1 ? '' : 's'} configured`
        : 'No itinerary stops configured',
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.destinationId) warnings.push('Destination missing');
      if (!s.locationId) warnings.push('Primary location missing');
      if (s.itineraryStops.length === 0) warnings.push('Itinerary is missing');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s).locations,
  },
  {
    id: 'keywords',
    overviewId: 'keywords',
    label: 'Keywords',
    kicker: 'Discovery and merchandising metadata',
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
      if (!s.badge && !s.customTag) warnings.push('No merchandising badge or tag set');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s).keywords,
  },
  {
    id: 'inclusions',
    overviewId: 'inclusions',
    label: 'Inclusions',
    kicker: 'Included and excluded scope',
    getSummary: (s) => `${s.includes.length} includes · ${s.excludes.length} excludes`,
    getWarnings: (s) => (s.includes.length > 0 ? [] : ['Includes list is empty']),
    getCompletionState: (s) => getTourStudioSectionCompletion(s).inclusions,
  },
  {
    id: 'extra-information',
    overviewId: 'extra-information',
    label: 'Extra information',
    kicker: 'Guest-facing restrictions and notes',
    getSummary: (s) =>
      s.importantInfo.length > 0
        ? `${s.importantInfo.length} important note${s.importantInfo.length === 1 ? '' : 's'}`
        : 'No extra information provided',
    getWarnings: (s) =>
      s.importantInfo.length > 0 ? [] : ['Consider adding key restrictions and expectations'],
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['extra-information'],
  },
  {
    id: 'photos',
    overviewId: 'photos',
    label: 'Photos',
    kicker: 'Hero and gallery media',
    getSummary: (s) =>
      `${s.heroImage ? 'Hero set' : 'No hero'} · ${s.gallery.length} gallery image${s.gallery.length === 1 ? '' : 's'}`,
    getWarnings: (s) => {
      const warnings: string[] = [];
      if (!s.heroImage) warnings.push('Missing hero image');
      if (s.gallery.length < 3) warnings.push('Gallery needs at least 3 images');
      return warnings;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s).photos,
  },
  {
    id: 'options',
    overviewId: 'options',
    label: 'Options',
    kicker: 'Sellable operational setup',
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
    getCompletionState: (s) => getTourStudioSectionCompletion(s).options,
  },
];

export const SECTION_TO_TAB: Record<FormSection, TourStudioTabId> = {
  'create-new-product': 'basics',
  'main-information': 'content',
  locations: 'content',
  keywords: 'seo-merch',
  inclusions: 'content',
  'extra-information': 'content',
  photos: 'media',
  options: 'options',
};

export function resolveTabForSection(section: FormSection) {
  return SECTION_TO_TAB[section] ?? DEFAULT_TAB;
}

export function getFirstSectionForTab(tabId: TourStudioTabId): FormSection {
  return (
    SECTION_CARDS.find((card) => TAB_OVERVIEW_IDS[tabId].includes(card.overviewId))?.id ??
    'create-new-product'
  );
}
