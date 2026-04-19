import { summarizeAvailabilityRules } from './availability-rule-engine';
import type { SuperAdminTourStudio } from './super-admin-studio-data';
import {
  normalizeTourStudioPayloadForAuthoring,
  type NormalizedTourAuthoringModel,
} from './tour-authoring-normalizers';

export interface ReadinessSignal {
  id: string;
  label: string;
  pass: boolean;
}

export interface TourPublishReadinessReport {
  ready: boolean;
  score: number;
  blockers: string[];
  warnings: string[];
  checks: ReadinessSignal[];
}

function dedupe(values: string[]) {
  return [...new Set(values)];
}

function hasValidOptionSchedule(option: NormalizedTourAuthoringModel['options'][number]) {
  return summarizeAvailabilityRules(
    {
      status: option.status,
      timeSlots: option.operations.timeSlots,
      availabilityNote: option.operations.availabilityNote,
      scheduleRules: option.operations.scheduleRules,
      capacityRules: option.operations.capacityRules,
      optionContent: option.content,
    },
    { days: 90 }
  ).hasRuleCoverage;
}

export function evaluateTourPublishReadiness(
  studio: SuperAdminTourStudio,
  normalizedInput?: NormalizedTourAuthoringModel
): TourPublishReadinessReport {
  const normalized = normalizedInput ?? normalizeTourStudioPayloadForAuthoring(studio);
  const activeOptions = normalized.options.filter(
    (option) => option.status.toLowerCase() !== 'inactive'
  );
  const defaultOptions = normalized.options.filter((option) => option.flags.isDefault);
  const sellableOptions = activeOptions.filter((option) => option.pricing.basePrice > 0);
  const schedulableOptions = activeOptions.filter((option) => hasValidOptionSchedule(option));
  const hasLogistics =
    normalized.tour.logistics.meetingPoints.length > 0 ||
    Boolean(normalized.tour.logistics.pickupDetails);
  const cancellationSummaryCount = normalized.options.filter(
    (option) => option.policy.cancellationSummary !== 'Cancellation summary needed'
  ).length;

  const checks: ReadinessSignal[] = [
    { id: 'title', label: 'Tour title', pass: normalized.tour.title.trim().length > 0 },
    { id: 'slug', label: 'Tour slug', pass: Boolean(normalized.tour.slug) },
    { id: 'hero-image', label: 'Hero media', pass: Boolean(normalized.tour.media.heroImageId) },
    { id: 'active-option', label: 'At least one active option', pass: activeOptions.length > 0 },
    {
      id: 'default-option',
      label: 'Exactly one default option',
      pass: defaultOptions.length === 1,
    },
    {
      id: 'sellable-price',
      label: 'At least one sellable price path',
      pass: sellableOptions.length > 0,
    },
    {
      id: 'valid-schedule',
      label: 'At least one valid schedule path',
      pass: schedulableOptions.length > 0,
    },
    { id: 'logistics', label: 'Logistics defined', pass: hasLogistics },
  ];

  const blockers: string[] = [];
  if (!checks.find((check) => check.id === 'title')?.pass) blockers.push('Tour title is missing.');
  if (!checks.find((check) => check.id === 'slug')?.pass) blockers.push('Slug is missing.');
  if (!checks.find((check) => check.id === 'hero-image')?.pass)
    blockers.push('Hero media is missing.');
  if (!checks.find((check) => check.id === 'active-option')?.pass)
    blockers.push('At least one active option is required.');
  if (!checks.find((check) => check.id === 'default-option')?.pass) {
    blockers.push(
      defaultOptions.length === 0
        ? 'A default option must be assigned.'
        : 'Only one default option is allowed.'
    );
  }
  if (!checks.find((check) => check.id === 'sellable-price')?.pass)
    blockers.push('A sellable price path is required on at least one active option.');
  if (!checks.find((check) => check.id === 'valid-schedule')?.pass)
    blockers.push('A valid schedule path is required on at least one active option.');
  if (!checks.find((check) => check.id === 'logistics')?.pass)
    blockers.push('Meeting or pickup logistics must be configured.');

  const warnings: string[] = [];
  if (normalized.tour.media.galleryImageIds.length < 3) {
    warnings.push('Gallery has fewer than 3 images.');
  }
  if (activeOptions.some((option) => option.merchandising.summaryBullets.length === 0)) {
    warnings.push('One or more active options are missing summary bullets.');
  }
  if (cancellationSummaryCount < activeOptions.length) {
    warnings.push('One or more active options are missing cancellation summary coverage.');
  }
  if (defaultOptions.length > 1) {
    warnings.push('Multiple default options detected.');
  }
  if (
    activeOptions.some(
      (option) =>
        !option.logisticsOverride.override &&
        !option.logisticsOverride.meetingSummary &&
        !option.logisticsOverride.pickupOverride
    )
  ) {
    warnings.push('One or more active options are missing option-level logistics details.');
  }
  if (normalized.tour.content.highlights.length < 3) {
    warnings.push('Highlights should include at least 3 bullets.');
  }
  if (!normalized.tour.aboutActivity.freeCancellation) {
    warnings.push('About activity free-cancellation signal is not enabled.');
  }

  const passed = checks.filter((check) => check.pass).length;
  const score = Math.round((passed / checks.length) * 100);

  return {
    ready: blockers.length === 0,
    score,
    blockers: dedupe(blockers),
    warnings: dedupe(warnings),
    checks,
  };
}
