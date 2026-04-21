import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import {
  getOptionPickupZoneIds,
  isPickupEnabledFromMeetingOverride,
} from '@/lib/operational-master-data';

import type { FormSection } from './tour-studio-section-cards';

export type PreviewSurface = 'listing' | 'pdp' | 'cart' | 'checkout' | 'compare';

export type QaIssueSeverity = 'blocker' | 'warning' | 'info';

type QaIssueAction =
  | { type: 'focus-section'; section: FormSection; label: string }
  | { type: 'open-options'; label: string }
  | { type: 'open-route'; href: string; label: string };

export interface PreviewQaIssue {
  id: string;
  text: string;
  severity: QaIssueSeverity;
  action: QaIssueAction;
  surfaces: PreviewSurface[];
}

export interface PreviewQaContradiction {
  id: string;
  text: string;
  severity: 'blocker' | 'warning';
  action: QaIssueAction;
}

export interface PreviewContentScore {
  score: number;
  max: number;
  ratio: number;
  band: 'poor' | 'watch' | 'good' | 'excellent';
  checks: Array<{ id: string; label: string; points: number; maxPoints: number }>;
}

export interface PreviewQaAnalysis {
  issues: PreviewQaIssue[];
  blockers: PreviewQaIssue[];
  warnings: PreviewQaIssue[];
  infos: PreviewQaIssue[];
  contradictions: PreviewQaContradiction[];
  contentScore: PreviewContentScore;
}

function hasSellableOption(studio: SuperAdminTourStudio) {
  return studio.options.some(
    (option) => option.status.toLowerCase() !== 'inactive' && option.price > 0
  );
}

function hasDifferentiatedOptions(studio: SuperAdminTourStudio) {
  if (studio.options.length < 2) return false;
  const normalized = studio.options
    .map((option) => option.summaryBullets.join(' ').trim().toLowerCase())
    .filter(Boolean);
  return new Set(normalized).size > 1;
}

function hasPickupEnabledOption(studio: SuperAdminTourStudio) {
  return studio.options.some((option) =>
    isPickupEnabledFromMeetingOverride(option.meetingOverride, option.meetingPoint)
  );
}

function hasPickupZoneGap(studio: SuperAdminTourStudio) {
  return studio.options.some((option) => {
    const pickupEnabled = isPickupEnabledFromMeetingOverride(
      option.meetingOverride,
      option.meetingPoint
    );
    return pickupEnabled && getOptionPickupZoneIds(option.optionContent).length === 0;
  });
}

function deriveContentScore(studio: SuperAdminTourStudio): PreviewContentScore {
  const checks: PreviewContentScore['checks'] = [
    { id: 'hero', label: 'Hero media', points: studio.heroImage ? 10 : 0, maxPoints: 10 },
    {
      id: 'gallery',
      label: 'Gallery depth',
      points:
        studio.gallery.length >= 5
          ? 10
          : studio.gallery.length >= 3
            ? 6
            : studio.gallery.length > 0
              ? 2
              : 0,
      maxPoints: 10,
    },
    {
      id: 'subtitle',
      label: 'Subtitle',
      points: studio.subtitle ? 5 : 0,
      maxPoints: 5,
    },
    {
      id: 'description',
      label: 'Description quality',
      points:
        (studio.description?.trim().length ?? 0) >= 220
          ? 15
          : (studio.description?.trim().length ?? 0) >= 120
            ? 8
            : 0,
      maxPoints: 15,
    },
    {
      id: 'highlights',
      label: 'Highlights',
      points:
        studio.highlights.length >= 5
          ? 10
          : studio.highlights.length >= 3
            ? 6
            : studio.highlights.length > 0
              ? 2
              : 0,
      maxPoints: 10,
    },
    {
      id: 'itinerary',
      label: 'Itinerary coverage',
      points: studio.itineraryStops.length >= 3 ? 10 : studio.itineraryStops.length > 0 ? 4 : 0,
      maxPoints: 10,
    },
    {
      id: 'sellable-options',
      label: 'Sellable options',
      points:
        studio.options.filter(
          (option) => option.status.toLowerCase() !== 'inactive' && option.price > 0
        ).length >= 2
          ? 15
          : studio.options.some(
                (option) => option.status.toLowerCase() !== 'inactive' && option.price > 0
              )
            ? 8
            : 0,
      maxPoints: 15,
    },
    {
      id: 'option-bullets',
      label: 'Option summaries',
      points:
        studio.options.length > 0 &&
        studio.options.every((option) => option.summaryBullets.length >= 2)
          ? 10
          : studio.options.some((option) => option.summaryBullets.length > 0)
            ? 4
            : 0,
      maxPoints: 10,
    },
    {
      id: 'logistics',
      label: 'Checkout logistics',
      points: studio.meetingPointsCount > 0 || Boolean(studio.pickupSummary) ? 10 : 0,
      maxPoints: 10,
    },
    {
      id: 'language',
      label: 'Language setup',
      points:
        studio.guideLanguages.length > 0 ||
        studio.options.some((option) => option.languages.length > 0 || Boolean(option.greetingLang))
          ? 5
          : 0,
      maxPoints: 5,
    },
  ];

  const score = checks.reduce((sum, check) => sum + check.points, 0);
  const max = checks.reduce((sum, check) => sum + check.maxPoints, 0);
  const ratio = max > 0 ? Math.round((score / max) * 100) : 0;
  const band: PreviewContentScore['band'] =
    ratio >= 85 ? 'excellent' : ratio >= 70 ? 'good' : ratio >= 45 ? 'watch' : 'poor';

  return { score, max, ratio, band, checks };
}

function deriveContradictions(studio: SuperAdminTourStudio): PreviewQaContradiction[] {
  const contradictions: PreviewQaContradiction[] = [];
  const activeOptions = studio.options.filter(
    (option) => option.status.toLowerCase() !== 'inactive'
  );
  const defaultOptions = studio.options.filter((option) => option.isDefault);

  if (defaultOptions.length > 1) {
    contradictions.push({
      id: 'multi-default-options',
      text: 'Multiple options are marked as default. Exactly one default option is required.',
      severity: 'blocker',
      action: { type: 'open-options', label: 'Fix defaults' },
    });
  }

  if (defaultOptions.length === 1 && defaultOptions[0].status.toLowerCase() === 'inactive') {
    contradictions.push({
      id: 'inactive-default-option',
      text: 'The default option is inactive, so storefront selection becomes inconsistent.',
      severity: 'blocker',
      action: { type: 'open-options', label: 'Set active default' },
    });
  }

  if (studio.options.length === 1 && !studio.options[0].isDefault) {
    contradictions.push({
      id: 'single-option-not-default',
      text: 'Single-option tour has no default flag. The only option should be default.',
      severity: 'warning',
      action: { type: 'open-options', label: 'Set as default' },
    });
  }

  if (studio.meetingPointsCount === 0 && !studio.pickupSummary) {
    contradictions.push({
      id: 'missing-option-logistics',
      text: 'No option-level meeting or pickup logistics are configured.',
      severity: 'blocker',
      action: { type: 'focus-section', section: 'options-overview', label: 'Fix logistics' },
    });
  }

  const duplicateTitleGroups = new Map<string, number>();
  for (const option of studio.options) {
    const key = option.title.trim().toLowerCase();
    if (!key) continue;
    duplicateTitleGroups.set(key, (duplicateTitleGroups.get(key) ?? 0) + 1);
  }
  if ([...duplicateTitleGroups.values()].some((count) => count > 1)) {
    contradictions.push({
      id: 'duplicate-option-titles',
      text: 'Two or more options share the same title, which can confuse listing and checkout.',
      severity: 'warning',
      action: { type: 'open-options', label: 'Differentiate options' },
    });
  }

  const contradictoryPriceOption = activeOptions.find(
    (option) =>
      option.price <= 0 && ((option.originalPrice ?? 0) > 0 || (option.discountPct ?? 0) > 0)
  );
  if (contradictoryPriceOption) {
    contradictions.push({
      id: 'discount-without-base-price',
      text: `Option "${contradictoryPriceOption.title}" has discount/list price signals but no sellable base price.`,
      severity: 'blocker',
      action: { type: 'open-options', label: 'Fix pricing' },
    });
  }

  return contradictions;
}

export function analyzePreviewQa(studio: SuperAdminTourStudio): PreviewQaAnalysis {
  const issues: PreviewQaIssue[] = [];
  const requiresStrictDefaultOption = studio.status.toLowerCase() !== 'draft';

  if (!studio.heroImage) {
    issues.push({
      id: 'hero-missing',
      text: 'Hero image is missing, so listing and PDP previews will not represent real output.',
      severity: 'blocker',
      action: { type: 'focus-section', section: 'media', label: 'Fix media' },
      surfaces: ['listing', 'pdp', 'cart', 'checkout'],
    });
  }

  if (studio.gallery.length < 3) {
    issues.push({
      id: 'gallery-thin',
      text: 'Gallery has fewer than 3 images; PDP quality may appear incomplete.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'media', label: 'Improve gallery' },
      surfaces: ['pdp'],
    });
  }

  if (!studio.subtitle) {
    issues.push({
      id: 'subtitle-missing',
      text: 'Subtitle is empty, so listing cards lose supporting conversion copy.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'basics', label: 'Fix basics' },
      surfaces: ['listing', 'pdp'],
    });
  }

  if (!studio.options.length) {
    issues.push({
      id: 'no-options',
      text: 'No options are configured. Cart, checkout, and compare previews are blocked.',
      severity: 'blocker',
      action: { type: 'open-options', label: 'Open options' },
      surfaces: ['cart', 'checkout', 'compare'],
    });
  } else {
    if (!studio.options.some((option) => option.isDefault)) {
      issues.push({
        id: 'default-option-missing',
        text: requiresStrictDefaultOption
          ? 'No default option is assigned, creating ambiguous preview selection.'
          : 'No default option is assigned yet; set one before publish.',
        severity: requiresStrictDefaultOption ? 'blocker' : 'warning',
        action: { type: 'open-options', label: 'Set default option' },
        surfaces: ['listing', 'pdp', 'cart', 'checkout'],
      });
    }

    if (!hasSellableOption(studio)) {
      issues.push({
        id: 'no-sellable-option',
        text: 'At least one active option with price is required for reliable checkout preview.',
        severity: 'blocker',
        action: { type: 'open-options', label: 'Fix option pricing' },
        surfaces: ['cart', 'checkout'],
      });
    }

    if (studio.options.length > 1 && !hasDifferentiatedOptions(studio)) {
      issues.push({
        id: 'option-diff-thin',
        text: 'Options are not clearly differentiated; compare preview may not help operators.',
        severity: 'warning',
        action: { type: 'open-options', label: 'Improve option summaries' },
        surfaces: ['compare'],
      });
    }
  }

  if (studio.meetingPointsCount === 0 && !studio.pickupSummary) {
    issues.push({
      id: 'meeting-missing',
      text: 'No option-level meeting or pickup logistics are configured; checkout summary will be incomplete.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'options-overview', label: 'Fix logistics' },
      surfaces: ['checkout'],
    });
  }

  if (studio.itineraryStops.length === 0) {
    issues.push({
      id: 'itinerary-missing',
      text: 'No itinerary stops configured; PDP experience section may feel empty.',
      severity: 'info',
      action: { type: 'focus-section', section: 'itinerary', label: 'Add itinerary' },
      surfaces: ['pdp'],
    });
  }

  if (studio.options.some((option) => option.summaryBullets.length === 0)) {
    issues.push({
      id: 'option-bullets-missing',
      text: 'One or more options are missing summary bullets used by listing/compare context.',
      severity: 'warning',
      action: { type: 'open-options', label: 'Improve option copy' },
      surfaces: ['listing', 'compare'],
    });
  }

  if (hasPickupEnabledOption(studio) && studio.pickupZones.length === 0) {
    issues.push({
      id: 'pickup-zones-master-missing',
      text: 'Pickup is enabled on at least one option, but no shared pickup zones exist yet.',
      severity: 'blocker',
      action: {
        type: 'open-route',
        href: '/settings/pickup-zones',
        label: 'Create pickup zones',
      },
      surfaces: ['checkout'],
    });
  }

  if (hasPickupZoneGap(studio)) {
    issues.push({
      id: 'pickup-zones-unassigned',
      text: 'A pickup-enabled option is missing shared pickup-zone assignments, so checkout cannot ask the right zone.',
      severity: 'blocker',
      action: { type: 'open-options', label: 'Assign pickup zones' },
      surfaces: ['checkout'],
    });
  }

  const blockers = issues.filter((issue) => issue.severity === 'blocker');
  const warnings = issues.filter((issue) => issue.severity === 'warning');
  const infos = issues.filter((issue) => issue.severity === 'info');
  const contradictions = deriveContradictions(studio);
  const contentScore = deriveContentScore(studio);

  return {
    issues,
    blockers,
    warnings,
    infos,
    contradictions,
    contentScore,
  };
}

export function derivePreviewQaIssues(studio: SuperAdminTourStudio): PreviewQaIssue[] {
  return analyzePreviewQa(studio).issues;
}
