import type { TourStudioOptionCard } from './super-admin-studio-data';
import type { OptionEditorSectionId } from './option-editor-sections';
import {
  getOptionAgeRangeIds,
  getOptionPickupCoverageCount,
  getOptionReusableDatePlanIds,
  isPickupEnabledFromMeetingOverride,
} from './operational-master-data';
import { resolveOptionContent } from './option-content';

export type OptionIssueSeverity = 'blocked' | 'warning';
export type OptionSectionCompletionState = 'ready' | 'watch' | 'blocked';

export interface OptionConsistencyIssue {
  id: string;
  text: string;
  severity: OptionIssueSeverity;
}

export interface OptionConsistencySummary {
  hasOptions: boolean;
  activeOptions: TourStudioOptionCard[];
  hasDefaultOption: boolean;
  defaultOptionCount: number;
  allScheduled: boolean;
  allSellable: boolean;
  issues: OptionConsistencyIssue[];
}

export interface OptionConsistencyConfig {
  requireDefaultOption?: boolean;
}

const SCHEDULE_NEEDED = 'Schedule needed';
const PICKUP_COVERAGE_NEEDED = 'Pickup enabled · coverage missing';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

function hasLanguageConfiguration(option: TourStudioOptionCard) {
  if (option.languages.length > 0) return true;
  const guestExperience = resolveOptionContent(option.optionContent).guestExperience;
  return asRecordArray(guestExperience?.languageModes).some(
    (row) => typeof row.language === 'string' && row.language.trim().length > 0
  );
}

function isActive(option: TourStudioOptionCard) {
  return option.status.toLowerCase() !== 'inactive';
}

export function deriveOptionConsistencyIssues(
  options: TourStudioOptionCard[],
  config?: OptionConsistencyConfig
): OptionConsistencyIssue[] {
  const issues: OptionConsistencyIssue[] = [];
  const requireDefaultOption = config?.requireDefaultOption ?? true;

  if (options.length === 0) {
    issues.push({
      id: 'no-options',
      text: 'No options are configured.',
      severity: 'blocked',
    });
    return issues;
  }

  const activeOptions = options.filter(isActive);
  const defaultOptions = options.filter((option) => option.isDefault);
  if (defaultOptions.length === 0) {
    issues.push({
      id: 'no-default-option',
      text: 'No default option assigned.',
      severity: requireDefaultOption ? 'blocked' : 'warning',
    });
  }
  if (defaultOptions.length > 1) {
    issues.push({
      id: 'multiple-default-options',
      text: `${defaultOptions.length} options are marked as default. Only one default is allowed.`,
      severity: 'blocked',
    });
  }
  if (defaultOptions.length === 1 && defaultOptions[0].status.toLowerCase() === 'inactive') {
    issues.push({
      id: 'inactive-default-option',
      text: 'The default option is inactive.',
      severity: 'blocked',
    });
  }

  const withoutSchedule = activeOptions.filter(
    (option) => option.scheduleSummary === SCHEDULE_NEEDED
  );
  if (withoutSchedule.length > 0) {
    issues.push({
      id: 'active-options-missing-schedule',
      text: `${withoutSchedule.length} active option(s) missing schedule: ${withoutSchedule.map((option) => option.title).join(', ')}`,
      severity: 'warning',
    });
  }

  const zeroPriced = activeOptions.filter((option) => option.price <= 0);
  if (zeroPriced.length > 0) {
    issues.push({
      id: 'active-options-zero-price',
      text: `${zeroPriced.length} active option(s) with zero price: ${zeroPriced.map((option) => option.title).join(', ')}`,
      severity: 'warning',
    });
  }

  const duplicateTitleGroups = new Map<string, number>();
  for (const option of options) {
    const key = option.title.trim().toLowerCase();
    if (!key) continue;
    duplicateTitleGroups.set(key, (duplicateTitleGroups.get(key) ?? 0) + 1);
  }
  if ([...duplicateTitleGroups.values()].some((count) => count > 1)) {
    issues.push({
      id: 'duplicate-option-titles',
      text: 'Two or more options share the same title.',
      severity: 'warning',
    });
  }

  const contradictoryPriceOption = activeOptions.find(
    (option) =>
      option.price <= 0 && ((option.originalPrice ?? 0) > 0 || (option.discountPct ?? 0) > 0)
  );
  if (contradictoryPriceOption) {
    issues.push({
      id: 'discount-without-base-price',
      text: `Option "${contradictoryPriceOption.title}" has discount/list price signals but no sellable base price.`,
      severity: 'blocked',
    });
  }

  return issues;
}

export function summarizeOptionConsistency(
  options: TourStudioOptionCard[],
  config?: OptionConsistencyConfig
): OptionConsistencySummary {
  const activeOptions = options.filter(isActive);
  const defaultOptionCount = options.filter((option) => option.isDefault).length;
  const issues = deriveOptionConsistencyIssues(options, config);

  return {
    hasOptions: options.length > 0,
    activeOptions,
    hasDefaultOption: defaultOptionCount > 0,
    defaultOptionCount,
    allScheduled:
      activeOptions.length > 0 &&
      activeOptions.every((option) => option.scheduleSummary !== SCHEDULE_NEEDED),
    allSellable:
      activeOptions.length > 0 &&
      activeOptions.every(
        (option) => option.scheduleSummary !== SCHEDULE_NEEDED && option.readinessScore >= 60
      ),
    issues,
  };
}

export function deriveOptionDrawerWarnings(
  option: TourStudioOptionCard,
  allOptions: TourStudioOptionCard[]
): OptionConsistencyIssue[] {
  const warnings: OptionConsistencyIssue[] = [];
  const optionContent = resolveOptionContent(option.optionContent);
  const pricing = asRecord(optionContent.pricing);
  const ageRangeIds = getOptionAgeRangeIds(option.optionContent);
  const travelerTypePricing = asRecordArray(pricing?.travelerTypePricing);

  if (!option.title.trim())
    warnings.push({ id: 'title-missing', text: 'Option title is missing', severity: 'blocked' });
  if (option.price <= 0)
    warnings.push({ id: 'price-missing', text: 'Base price is not set', severity: 'blocked' });
  if (option.scheduleSummary === SCHEDULE_NEEDED) {
    warnings.push({
      id: 'schedule-missing',
      text: 'No schedule or availability set',
      severity: 'blocked',
    });
  }
  if (!hasLanguageConfiguration(option)) {
    warnings.push({
      id: 'guide-language-missing',
      text: 'No guide language configured',
      severity: 'warning',
    });
  }
  if (!option.summaryBullets.length) {
    warnings.push({
      id: 'summary-bullets-missing',
      text: 'No summary bullets - storefront option will look empty',
      severity: 'warning',
    });
  }
  if (!option.pricingType || option.pricingType === '') {
    warnings.push({
      id: 'pricing-type-missing',
      text: 'Pricing type is not set',
      severity: 'blocked',
    });
  }
  if (ageRangeIds.length === 0) {
    warnings.push({
      id: 'traveler-categories-missing',
      text: 'No traveler categories are selected for this option',
      severity: 'blocked',
    });
  } else if (travelerTypePricing.length === 0) {
    warnings.push({
      id: 'traveler-pricing-structure-missing',
      text: 'Traveler categories are selected but structured traveler pricing is not saved yet',
      severity: 'warning',
    });
  }
  if (asBoolean(pricing?.childMustBeWithAdult) && !ageRangeIds.includes('child')) {
    warnings.push({
      id: 'child-accompaniment-mismatch',
      text: 'Child accompaniment is enabled without the child traveler category selected',
      severity: 'blocked',
    });
  }
  if (option.meetingSummary === 'Meeting setup needed') {
    warnings.push({
      id: 'meeting-setup-needed',
      text: 'Meeting or pickup setup is not configured for this option',
      severity: 'blocked',
    });
  }
  if (option.meetingSummary === 'Pickup enabled · coverage missing') {
    warnings.push({
      id: 'pickup-coverage-missing',
      text: 'Pickup is enabled but no pickup locations or coverage assignments are configured',
      severity: 'blocked',
    });
  }
  if (option.scheduleSummary !== SCHEDULE_NEEDED && option.timeSlots.length === 0) {
    const operations =
      option.optionContent &&
      typeof option.optionContent === 'object' &&
      'operations' in option.optionContent
        ? (option.optionContent as Record<string, unknown>).operations
        : null;
    const availabilityType =
      operations && typeof operations === 'object' && 'availabilityType' in operations
        ? String((operations as Record<string, unknown>).availabilityType)
        : null;
    if (!availabilityType || availabilityType === 'START_TIME') {
      warnings.push({
        id: 'no-slots-configured',
        text: 'No time slots configured â€” guests cannot select a departure time',
        severity: 'blocked',
      });
    }
  }

  const titleLower = option.title.trim().toLowerCase();
  if (titleLower) {
    const duplicates = allOptions.filter(
      (candidate) =>
        candidate.id !== option.id && candidate.title.trim().toLowerCase() === titleLower
    );
    if (duplicates.length) {
      warnings.push({
        id: 'duplicate-title',
        text: 'Title duplicates another option',
        severity: 'warning',
      });
    }
  }

  if (!option.isDefault && !option.summaryBullets.length && !option.differenceSummary.length) {
    warnings.push({
      id: 'differentiation-missing',
      text: 'No differentiation from default option',
      severity: 'warning',
    });
  }

  return warnings;
}

export function getOptionEditorSectionCompletion(
  option: TourStudioOptionCard
): Record<OptionEditorSectionId, OptionSectionCompletionState> {
  const optionContent = resolveOptionContent(option.optionContent);
  const merchandisingContent = asRecord(optionContent.merchandising);
  const operations = asRecord(optionContent.operations);
  const guestExperience = asRecord(optionContent.guestExperience);
  const pricing = asRecord(optionContent.pricing);
  const release = asRecord(optionContent.release);
  const policyMeta = asRecord(optionContent.policyMeta);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const availabilityType =
    asString(operations?.availabilityType) ??
    (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const datePlanIds = getOptionReusableDatePlanIds(option.optionContent);
  const slotDefinitions = asRecordArray(operations?.slotDefinitions);
  const requiredQuestions = asRecordArray(guestExperience?.requiredQuestions);
  const conditionalQuestions = asRecordArray(guestExperience?.conditionalQuestions);
  const addons = asRecordArray(guestExperience?.addons);
  const travelerTypePricing = asRecordArray(pricing?.travelerTypePricing);
  const pricingDateBlocks = asRecordArray(pricing?.pricingDateBlocks);
  const ageRangeIds = getOptionAgeRangeIds(option.optionContent);
  const hasStructuredTravelerPricing =
    travelerTypePricing.length > 0 || asBoolean(pricing?.childMustBeWithAdult) === true;
  const pickupEnabled = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const pickupCoverageCount = getOptionPickupCoverageCount(option.optionContent);
  const meetingConfigured =
    option.meetingSummary !== 'Meeting setup needed' &&
    option.meetingSummary !== PICKUP_COVERAGE_NEEDED;
  const hasPolicySignals =
    option.cancellationHrs !== null ||
    option.policyOverrides !== null ||
    release !== null ||
    policyMeta !== null;
  const hasBookingCutoff = typeof recurrence?.bookingCutoffHours === 'number';
  const hasDurationSignal =
    asString(merchandisingContent?.durationOverride) !== null ||
    slotDefinitions.length > 0 ||
    option.timeSlots.length > 0 ||
    availabilityType === 'OPENING_HOURS';
  const hasOptionSetupBasics =
    option.title.trim().length > 0 &&
    option.price > 0 &&
    option.pricingType.trim().length > 0 &&
    ageRangeIds.length > 0;
  const hasOptionSetupRefinements =
    option.summaryBullets.length >= 2 ||
    Boolean(option.description) ||
    hasLanguageConfiguration(option) ||
    hasDurationSignal;
  const availabilityPricingBlocked =
    option.price <= 0 ||
    option.pricingType.trim().length === 0 ||
    ageRangeIds.length === 0 ||
    option.scheduleSummary === SCHEDULE_NEEDED ||
    (availabilityType !== 'OPENING_HOURS' &&
      option.timeSlots.length === 0 &&
      slotDefinitions.length === 0);
  const availabilityPricingReady =
    !availabilityPricingBlocked &&
    (datePlanIds.length > 0 ||
      pricingDateBlocks.length > 0 ||
      option.pricingTiers.length > 0 ||
      travelerTypePricing.length > 0 ||
      addons.length > 0);
  const hasConnectivitySignals =
    requiredQuestions.length > 0 ||
    conditionalQuestions.length > 0 ||
    Boolean(asString(guestExperience?.guideModeNotes)) ||
    Boolean(asString(operations?.pricingPosture)) ||
    Boolean(asString(pricing?.channelPricingOverride)) ||
    option.reserveNowPay;

  return {
    'option-setup': !hasOptionSetupBasics
      ? 'blocked'
      : hasStructuredTravelerPricing && hasOptionSetupRefinements
        ? 'ready'
        : 'watch',
    'meeting-point-pickup':
      pickupEnabled && pickupCoverageCount === 0
        ? 'blocked'
        : meetingConfigured || pickupEnabled
          ? 'ready'
          : 'blocked',
    'connectivity-settings': hasConnectivitySignals || pickupEnabled ? 'ready' : 'watch',
    'availability-pricing': availabilityPricingBlocked
      ? 'blocked'
      : availabilityPricingReady
        ? 'ready'
        : 'watch',
    cutoff: hasBookingCutoff || hasPolicySignals ? 'ready' : 'watch',
  };
}
