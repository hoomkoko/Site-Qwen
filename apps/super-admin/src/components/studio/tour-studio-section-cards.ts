import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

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
  // ── Basics tab ───────────────────────────────────────────────────────────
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
    getCompletionState: (s) => getTourStudioSectionCompletion(s).basics,
  },
  {
    id: 'taxonomy',
    overviewId: 'taxonomy',
    label: 'Taxonomy',
    kicker: 'Discovery & classification',
    getSummary: (s) =>
      [s.tour.category, s.tour.city, s.categoryId ? 'Category set' : null]
        .filter(Boolean)
        .join(' · ') || 'No taxonomy configured',
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.categoryId) w.push('No category assigned');
      if (!s.destinationId) w.push('No destination assigned');
      return w;
    },
    getCompletionState: (s) => (!s.categoryId ? 'watch' : 'ready'),
  },

  // ── Media tab ────────────────────────────────────────────────────────────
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
    getCompletionState: (s) => getTourStudioSectionCompletion(s).media,
  },

  // ── Variants & Pricing tab ──────────────────────────────────────────────
  {
    id: 'pricing-availability',
    overviewId: 'pricing',
    label: 'Pricing & Posture',
    kicker: 'Base price & commercial model',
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
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['pricing-availability'],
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
    getCompletionState: (s) => getTourStudioSectionCompletion(s).options,
  },

  // ── Availability tab ────────────────────────────────────────────────────
  {
    id: 'availability',
    overviewId: 'availability',
    label: 'Availability',
    kicker: 'Schedule, capacity & sellability',
    getSummary: (s) => {
      const activeOptions = s.options.filter((o) => o.status.toLowerCase() !== 'inactive');
      if (!activeOptions.length) return 'No active options to evaluate';
      const scheduled = activeOptions.filter((o) => o.scheduleSummary !== 'Schedule needed');
      const sellable = activeOptions.filter(
        (o) => o.scheduleSummary !== 'Schedule needed' && o.readinessScore >= 60
      );
      return `${sellable.length}/${activeOptions.length} sellable · ${scheduled.length}/${activeOptions.length} scheduled`;
    },
    getWarnings: (s) => {
      const w: string[] = [];
      const active = s.options.filter((o) => o.status.toLowerCase() !== 'inactive');
      const needsSchedule = active.filter((o) => o.scheduleSummary === 'Schedule needed');
      if (needsSchedule.length > 0) {
        w.push(`${needsSchedule.length} option(s) missing schedule`);
      }
      const notSellable = active.filter(
        (o) => o.scheduleSummary !== 'Schedule needed' && o.readinessScore < 60
      );
      if (notSellable.length > 0) {
        w.push(`${notSellable.length} scheduled option(s) not yet sellable`);
      }
      return w;
    },
    getCompletionState: (s) => {
      const active = s.options.filter((o) => o.status.toLowerCase() !== 'inactive');
      if (!active.length) return 'watch';
      const allScheduled = active.every((o) => o.scheduleSummary !== 'Schedule needed');
      const allSellable = active.every(
        (o) => o.scheduleSummary !== 'Schedule needed' && o.readinessScore >= 60
      );
      return allSellable ? 'ready' : allScheduled ? 'watch' : 'blocked';
    },
  },

  // ── Logistics tab ───────────────────────────────────────────────────────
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
      return parts.join(' · ');
    },
    getWarnings: (s) => (s.meetingPointsCount === 0 ? ['Meeting point not configured'] : []),
    getCompletionState: (s) => (s.meetingPointsCount === 0 ? 'watch' : 'ready'),
  },

  // ── About this activity tab ─────────────────────────────────────────────
  {
    id: 'about-activity',
    overviewId: 'about-activity',
    label: 'About this activity',
    kicker: 'Storefront trust signals',
    getSummary: (s) => {
      const aboutActivity =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>).aboutActivity
          : null;
      const aa =
        aboutActivity && typeof aboutActivity === 'object' && !Array.isArray(aboutActivity)
          ? (aboutActivity as Record<string, unknown>)
          : null;
      const parts: string[] = [];
      if (aa?.cancellation) parts.push('Cancellation set');
      if (aa?.ticketType) parts.push('Ticket type set');
      if (aa?.confirmation) parts.push('Confirmation set');
      if (aa?.reserveNowPayLater) parts.push('RNPL enabled');
      return parts.length > 0 ? parts.join(' · ') : 'No trust signals configured';
    },
    getWarnings: (s) => {
      const aboutActivity =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>).aboutActivity
          : null;
      const aa =
        aboutActivity && typeof aboutActivity === 'object' && !Array.isArray(aboutActivity)
          ? (aboutActivity as Record<string, unknown>)
          : null;
      const w: string[] = [];
      if (!aa?.cancellation) w.push('Cancellation label missing');
      if (!aa?.ticketType) w.push('Ticket type label missing');
      return w;
    },
    getCompletionState: (s) => {
      const aboutActivity =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>).aboutActivity
          : null;
      const aa =
        aboutActivity && typeof aboutActivity === 'object' && !Array.isArray(aboutActivity)
          ? (aboutActivity as Record<string, unknown>)
          : null;
      if (!aa?.cancellation && !aa?.ticketType) return 'watch';
      return 'ready';
    },
  },

  // ── Content tab ─────────────────────────────────────────────────────────
  {
    id: 'content',
    overviewId: 'content',
    label: 'Content',
    kicker: 'Description, highlights & FAQ',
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

  // ── Important info tab ──────────────────────────────────────────────────
  {
    id: 'important-info',
    overviewId: 'important-info',
    label: 'Important info',
    kicker: 'Rules, restrictions & safety',
    getSummary: (s) => {
      const importantDetails =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>).important
          : null;
      const imp =
        importantDetails && typeof importantDetails === 'object' && !Array.isArray(importantDetails)
          ? (importantDetails as Record<string, unknown>)
          : null;
      const counts: string[] = [];
      const wtb = Array.isArray(imp?.whatToBring) ? imp.whatToBring.length : 0;
      const na = Array.isArray(imp?.notAllowed) ? imp.notAllowed.length : 0;
      const nsf = Array.isArray(imp?.notSuitableFor) ? imp.notSuitableFor.length : 0;
      const kbyg = Array.isArray(imp?.knowBeforeYouGo) ? imp.knowBeforeYouGo.length : 0;
      if (wtb > 0) counts.push(`${wtb} bring items`);
      if (na > 0) counts.push(`${na} not-allowed`);
      if (nsf > 0) counts.push(`${nsf} not-suitable`);
      if (kbyg > 0) counts.push(`${kbyg} know-before`);
      return counts.length > 0 ? counts.join(' · ') : 'No important info configured';
    },
    getWarnings: (s) => {
      if (s.importantInfo.length === 0) return ['Consider adding important info for guests'];
      return [];
    },
    getCompletionState: (s) => {
      const importantDetails =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>).important
          : null;
      const imp =
        importantDetails && typeof importantDetails === 'object' && !Array.isArray(importantDetails)
          ? (importantDetails as Record<string, unknown>)
          : null;
      const hasAny =
        (Array.isArray(imp?.whatToBring) && imp.whatToBring.length > 0) ||
        (Array.isArray(imp?.notAllowed) && imp.notAllowed.length > 0) ||
        (Array.isArray(imp?.notSuitableFor) && imp.notSuitableFor.length > 0) ||
        (Array.isArray(imp?.knowBeforeYouGo) && imp.knowBeforeYouGo.length > 0);
      return hasAny ? 'ready' : 'watch';
    },
  },

  // ── SEO & Merchandising tab ─────────────────────────────────────────────
  {
    id: 'homepage-merchandising',
    overviewId: 'merchandising',
    label: 'Homepage & Merchandising',
    kicker: 'Feature eligibility & badge taxonomy',
    getSummary: (s) => {
      const parts: string[] = [];
      parts.push(s.isFeatured ? 'Featured on homepage' : 'Not featured');
      if (s.badge) {
        const badgeKnown = isKnownBadge(s.badge);
        parts.push(`Badge: ${s.badge}${badgeKnown ? '' : ' (custom)'}`);
      }
      if (s.customTag) {
        const tagKnown = isKnownTag(s.customTag);
        parts.push(`Tag: ${s.customTag}${tagKnown ? '' : ' (custom)'}`);
      }
      const tourContent =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>)
          : null;
      const summary =
        tourContent?.summary &&
        typeof tourContent.summary === 'object' &&
        !Array.isArray(tourContent.summary)
          ? (tourContent.summary as Record<string, unknown>)
          : null;
      const mbCount = Array.isArray(summary?.marketingBadges) ? summary.marketingBadges.length : 0;
      const tlCount = Array.isArray(summary?.trustLabels) ? summary.trustLabels.length : 0;
      if (mbCount > 0) parts.push(`${mbCount} marketing badge${mbCount !== 1 ? 's' : ''}`);
      if (tlCount > 0) parts.push(`${tlCount} trust label${tlCount !== 1 ? 's' : ''}`);
      return parts.join(' · ');
    },
    getWarnings: (s) => {
      const w: string[] = [];
      if (!s.isFeatured) w.push('Homepage feature eligibility not enabled');
      if (!s.badge && !s.customTag) w.push('No merchandising badge/tag set');
      const tourContent =
        s.tourContent && typeof s.tourContent === 'object' && !Array.isArray(s.tourContent)
          ? (s.tourContent as Record<string, unknown>)
          : null;
      const summary =
        tourContent?.summary &&
        typeof tourContent.summary === 'object' &&
        !Array.isArray(tourContent.summary)
          ? (tourContent.summary as Record<string, unknown>)
          : null;
      const mbCount = Array.isArray(summary?.marketingBadges) ? summary.marketingBadges.length : 0;
      const tlCount = Array.isArray(summary?.trustLabels) ? summary.trustLabels.length : 0;
      if (mbCount === 0) w.push('No marketing badges selected');
      if (tlCount === 0) w.push('No trust labels selected');
      return w;
    },
    getCompletionState: (s) => getTourStudioSectionCompletion(s)['homepage-merchandising'],
  },

  // ── Preview & QA tab ────────────────────────────────────────────────────
  {
    id: 'preview',
    overviewId: 'preview',
    label: 'Preview & QA',
    kicker: 'Readiness & storefront preview',
    getSummary: (s) =>
      s.warnings.length > 0
        ? `${s.warnings.length} content warning${s.warnings.length !== 1 ? 's' : ''}`
        : 'Ready to preview — manual refresh',
    getWarnings: (s) => s.warnings.slice(0, 3),
    getCompletionState: (s) => (s.warnings.length > 0 ? 'watch' : 'ready'),
  },
];

export const SECTION_TO_TAB: Record<FormSection, TourStudioTabId> = {
  basics: 'basics',
  taxonomy: 'basics',
  media: 'media',
  'pricing-availability': 'variants-pricing',
  options: 'variants-pricing',
  availability: 'availability',
  'meeting-point': 'logistics',
  'about-activity': 'about-activity',
  content: 'content',
  itinerary: 'content',
  'important-info': 'important-info',
  'homepage-merchandising': 'seo-merch',
  preview: 'preview-qa',
};

export function resolveTabForSection(section: FormSection) {
  return SECTION_TO_TAB[section] ?? DEFAULT_TAB;
}

export function getFirstSectionForTab(tabId: TourStudioTabId): FormSection {
  return (
    SECTION_CARDS.find((card) => TAB_OVERVIEW_IDS[tabId].includes(card.overviewId))?.id ?? 'basics'
  );
}
