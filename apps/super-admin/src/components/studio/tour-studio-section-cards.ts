import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { TourStudioSection } from './tour-studio-editor-form';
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
    kicker: 'Identity & status',
    getSummary: (s) =>
      [s.tour.title, s.subtitle ?? null, s.tour.category, s.tour.city].filter(Boolean).join(' · '),
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.subtitle) w.push('No subtitle — add storefront copy');
      if (!s.slug) w.push('Slug not set');
      return w;
    },
    getCompletionState: (s) => (!s.tour.title || !s.status ? 'blocked' : 'ready'),
  },
  {
    id: 'media',
    overviewId: 'media',
    label: 'Media',
    kicker: 'Hero & gallery',
    getSummary: (s) => {
      const parts: string[] = [];
      if (s.heroImage) parts.push('Hero set');
      else parts.push('No hero image');
      if (s.gallery.length > 0) parts.push(`${s.gallery.length} gallery images`);
      else parts.push('No gallery');
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.heroImage) w.push('Missing hero image');
      if (s.gallery.length < 3) w.push('Gallery needs at least 3 images');
      return w;
    },
    getCompletionState: (s) =>
      !s.heroImage ? 'blocked' : s.gallery.length < 3 ? 'watch' : 'ready',
  },
  {
    id: 'itinerary',
    overviewId: 'experience',
    label: 'Experience Content',
    kicker: 'Description & highlights',
    getSummary: (s) => {
      const parts: string[] = [];
      if (s.description) parts.push('Description set');
      else parts.push('No description');
      parts.push(`${s.highlights.length} highlight${s.highlights.length !== 1 ? 's' : ''}`);
      if (s.includes.length > 0) parts.push(`${s.includes.length} inclusions`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.description) w.push('Description missing');
      if (s.highlights.length < 3) w.push('Add at least 3 highlights');
      if (s.includes.length < 2) w.push('Add at least 2 inclusions');
      return w;
    },
    getCompletionState: (s) =>
      !s.description ? 'blocked' : s.highlights.length < 3 ? 'watch' : 'ready',
  },
  {
    id: 'itinerary',
    overviewId: 'itinerary',
    label: 'Itinerary',
    kicker: 'Stops & route',
    getSummary: (s) => {
      if (!s.itineraryStops.length) return 'No itinerary stops configured';
      return `${s.itineraryStops.length} stop${s.itineraryStops.length !== 1 ? 's' : ''} defined`;
    },
    getWarnings: (s) => (!s.itineraryStops.length ? ['Itinerary not configured'] : []),
    getCompletionState: (s) => (!s.itineraryStops.length ? 'watch' : 'ready'),
  },
  {
    id: 'meeting-point',
    overviewId: 'logistics',
    label: 'Meeting & Logistics',
    kicker: 'Location & pickup',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(
        s.meetingPointsCount > 0
          ? `${s.meetingPointsCount} meeting point${s.meetingPointsCount !== 1 ? 's' : ''}`
          : 'No meeting points'
      );
      if (s.pickupSummary) parts.push(s.pickupSummary);
      if (s.guideLanguages.length > 0) parts.push(s.guideLanguages.slice(0, 2).join(', '));
      return parts.join(' · ');
    },
    getWarnings: (s) => (s.meetingPointsCount === 0 ? ['Meeting point not configured'] : []),
    getCompletionState: (s) => (s.meetingPointsCount === 0 ? 'watch' : 'ready'),
  },
  {
    id: 'pricing-availability',
    overviewId: 'pricing',
    label: 'Pricing & Availability',
    kicker: 'Commercial posture',
    getSummary: (s) => {
      const parts: string[] = [s.tour.priceBand];
      parts.push(`${s.options.length} option${s.options.length !== 1 ? 's' : ''}`);
      if (s.bookingQuestionsCount > 0) parts.push(`${s.bookingQuestionsCount} booking Q`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (s.options.length === 0) w.push('No sellable options');
      if (s.price === 0) w.push('Base price is zero');
      return w;
    },
    getCompletionState: (s) =>
      s.price === 0 && s.options.length === 0
        ? 'blocked'
        : s.options.length === 0
          ? 'watch'
          : 'ready',
  },
  {
    id: 'options',
    overviewId: 'options',
    label: 'Options',
    kicker: 'Sellable option architecture',
    getSummary: (s) => {
      if (!s.options.length) return 'No options configured';
      const defaultOpt = s.options.find((o) => o.isDefault);
      const parts = [`${s.options.length} option${s.options.length !== 1 ? 's' : ''}`];
      if (defaultOpt) parts.push(`Default: ${defaultOpt.title}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.options.length) w.push('No sellable options — tour cannot be booked');
      else if (!s.options.some((o) => o.isDefault)) w.push('No default option assigned');
      return w;
    },
    getCompletionState: (s) => (!s.options.length ? 'blocked' : 'ready'),
  },
  {
    id: 'preview',
    overviewId: 'preview',
    label: 'Preview',
    kicker: 'Storefront preview',
    getSummary: (s) =>
      s.warnings.length > 0
        ? `${s.warnings.length} content warning${s.warnings.length !== 1 ? 's' : ''}`
        : 'Ready to preview — manual refresh',
    getWarnings: (s) => s.warnings.slice(0, 3),
    getCompletionState: (s) => (s.warnings.length > 0 ? 'watch' : 'ready'),
  },
  {
    id: 'homepage-merchandising',
    overviewId: 'merchandising',
    label: 'Homepage & Merchandising',
    kicker: 'Feature eligibility',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(s.isFeatured ? 'Featured on homepage' : 'Not featured');
      if (s.badge) parts.push(`Badge: ${s.badge}`);
      if (s.customTag) parts.push(`Tag: ${s.customTag}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.isFeatured) w.push('Homepage feature eligibility not enabled');
      if (!s.badge && !s.customTag) w.push('No merchandising badge/tag set');
      return w;
    },
    getCompletionState: (s) => (s.isFeatured || s.badge || s.customTag ? 'ready' : 'watch'),
  },
];

export const SECTION_TO_TAB: Record<FormSection, TourStudioTabId> = {
  basics: 'overview',
  media: 'media',
  itinerary: 'overview',
  'meeting-point': 'schedule',
  'pricing-availability': 'pricing',
  options: 'options',
  preview: 'publish',
  'homepage-merchandising': 'seo',
  taxonomy: 'overview',
  commercials: 'pricing',
  logistics: 'schedule',
  content: 'overview',
  quality: 'publish',
  seo: 'seo',
  publish: 'publish',
};

export function resolveTabForSection(section: FormSection) {
  return SECTION_TO_TAB[section] ?? DEFAULT_TAB;
}

export function getFirstSectionForTab(tabId: TourStudioTabId): FormSection {
  return (
    SECTION_CARDS.find((card) => TAB_OVERVIEW_IDS[tabId].includes(card.overviewId))?.id ?? 'basics'
  );
}
