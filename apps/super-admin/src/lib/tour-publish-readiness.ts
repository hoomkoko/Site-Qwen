import { summarizeAvailabilityRules } from './availability-rule-engine';
import {
  SYSTEM_HOTEL_ADDRESS_QUESTION,
  SYSTEM_HOTEL_NAME_QUESTION,
  buildOptionSystemQuestions,
} from './operational-master-data';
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

type NormalizedOption = NormalizedTourAuthoringModel['options'][number];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter((item): item is string => Boolean(item));
}

function asRecordArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

function hasValidOptionSchedule(option: NormalizedOption) {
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

function isPickupEnabled(option: NormalizedOption) {
  const override = asRecord(option.logisticsOverride.override);
  if (override?.pickupOverrideEnabled === true) {
    return true;
  }

  return Boolean(option.logisticsOverride.pickupOverride?.toLowerCase().includes('pickup'));
}

function hasMeetingPointConfigured(option: NormalizedOption) {
  const override = asRecord(option.logisticsOverride.override);
  if (asString(override?.address)) {
    return true;
  }

  const summary = asString(option.logisticsOverride.meetingSummary);
  if (!summary) return false;

  return !summary.toLowerCase().includes('needed');
}

function getOptionPickupCoverageCount(option: NormalizedOption) {
  const operations = asRecord(asRecord(option.content)?.operations);
  const zoneIds = new Set<string>(asStringArray(operations?.pickupZoneIds));

  for (const zone of asRecordArray(operations?.pickupZones)) {
    const zoneId = asString(zone.id) ?? asString(zone.slug) ?? asString(zone.code);
    if (zoneId) zoneIds.add(zoneId);
  }

  const pickupAreas = asRecordArray(asRecord(operations?.logistics)?.pickupAreas).filter(
    (area) => asString(area.label) || asString(area.address)
  );

  return zoneIds.size + pickupAreas.length;
}

function getOptionActiveDatePlanCount(option: NormalizedOption) {
  const operations = asRecord(asRecord(option.content)?.operations);
  const datePlanIds = new Set<string>([
    ...option.operations.datePlanIds,
    ...asStringArray(operations?.datePlanIds),
  ]);

  for (const plan of asRecordArray(operations?.datePlans)) {
    const planId = asString(plan.id);
    if (planId) datePlanIds.add(planId);
  }

  return datePlanIds.size;
}

function getOptionLabel(option: NormalizedOption, index: number) {
  const title = asString(option.title);
  return title ? `Option "${title}"` : `Option #${index + 1}`;
}

function getOptionMinimumSellabilityBlockers(option: NormalizedOption, index: number) {
  const blockers: string[] = [];
  const label = getOptionLabel(option, index);
  const slots = option.operations.timeSlots.filter((slot) => slot.trim().length > 0);
  const hasPricingBasis = option.pricing.pricingType.trim().length > 0;
  const hasBasePrice = option.pricing.basePrice > 0;
  const hasContradictoryDiscountSignals =
    !hasBasePrice &&
    ((option.pricing.originalPrice ?? 0) > 0 || (option.pricing.discountPct ?? 0) > 0);

  if (option.title.trim().length === 0) {
    blockers.push(`${label} is missing option title.`);
  }
  if (!hasPricingBasis) {
    blockers.push(`${label} is missing pricing basis.`);
  }
  if (!hasBasePrice || hasContradictoryDiscountSignals) {
    blockers.push(`${label} is missing a valid price structure.`);
  }
  if (getOptionActiveDatePlanCount(option) === 0) {
    blockers.push(`${label} is missing an active date plan.`);
  }
  if (slots.length === 0) {
    blockers.push(`${label} is missing at least one slot.`);
  }

  const pickupEnabled = isPickupEnabled(option);
  const meetingConfigured = hasMeetingPointConfigured(option);
  if (!pickupEnabled && !meetingConfigured) {
    blockers.push(`${label} is missing logistics mode (pickup or meeting point).`);
  }

  if (pickupEnabled) {
    if (getOptionPickupCoverageCount(option) === 0) {
      blockers.push(`${label} has pickup enabled but no pickup coverage is configured.`);
    }

    const systemQuestions = new Set(
      buildOptionSystemQuestions(option.content, true).map((question) =>
        question.question.trim().toLowerCase()
      )
    );
    const hasHotelNameQuestion = systemQuestions.has(SYSTEM_HOTEL_NAME_QUESTION.toLowerCase());
    const hasHotelAddressQuestion = systemQuestions.has(
      SYSTEM_HOTEL_ADDRESS_QUESTION.toLowerCase()
    );
    if (!hasHotelNameQuestion || !hasHotelAddressQuestion) {
      blockers.push(
        `${label} has pickup enabled but system-required hotel fields are not generated.`
      );
    }
  }

  return blockers;
}

export function evaluateTourPublishReadiness(
  studio: SuperAdminTourStudio,
  normalizedInput?: NormalizedTourAuthoringModel
): TourPublishReadinessReport {
  const normalized = normalizedInput ?? normalizeTourStudioPayloadForAuthoring(studio);
  const activeOptions = normalized.options.filter(
    (option) => option.status.toLowerCase() !== 'inactive'
  );
  const activeDefaultOptions = activeOptions.filter((option) => option.flags.isDefault);
  const schedulableOptions = activeOptions.filter((option) => hasValidOptionSchedule(option));
  const optionMinimumSellabilityBlockers = activeOptions.flatMap((option, index) =>
    getOptionMinimumSellabilityBlockers(option, index)
  );
  const cancellationSummaryCount = activeOptions.filter(
    (option) => option.policy.cancellationSummary !== 'Cancellation summary needed'
  ).length;
  const hasHeroMedia = Boolean(normalized.tour.media.heroImageId);
  const requiresDefaultOption = studio.status.toLowerCase() !== 'draft';

  const checks: ReadinessSignal[] = [
    { id: 'hero-image', label: 'Hero media', pass: hasHeroMedia },
    {
      id: 'default-option-conflict',
      label: 'Active default option conflict resolved',
      pass: activeDefaultOptions.length <= 1,
    },
    {
      id: 'option-min-sellability',
      label: 'Active options satisfy minimum sellability',
      pass: optionMinimumSellabilityBlockers.length === 0,
    },
  ];

  const blockers: string[] = [];
  if (activeOptions.length === 0) {
    blockers.push('At least one active option is required before publish.');
  }
  if (activeDefaultOptions.length > 1) {
    blockers.push(
      'Multiple active default options detected. Keep exactly one default option before publish.'
    );
  }
  blockers.push(...optionMinimumSellabilityBlockers);

  const warnings: string[] = [];
  if (!hasHeroMedia) {
    warnings.push('Hero media is still missing.');
  }
  if (requiresDefaultOption && activeOptions.length > 0 && activeDefaultOptions.length === 0) {
    warnings.push('No default option is assigned yet. Set one before publish.');
  }
  if (normalized.tour.media.galleryImageIds.length < 3) {
    warnings.push('Gallery has fewer than 3 images.');
  }
  if (activeOptions.some((option) => option.merchandising.summaryBullets.length === 0)) {
    warnings.push('One or more active options are missing summary bullets.');
  }
  if (cancellationSummaryCount < activeOptions.length) {
    warnings.push('One or more active options are missing cancellation summary coverage.');
  }
  if (schedulableOptions.length < activeOptions.length) {
    warnings.push('One or more active options are missing schedule coverage.');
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
