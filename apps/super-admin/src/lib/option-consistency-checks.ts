import type { TourStudioOptionCard } from './super-admin-studio-data';
import type { OptionEditorSectionId } from './option-editor-sections';
import { isSellableTourOptionStatus } from '@sealand/catalog-types';
import {
  getOptionPickupCoverageCount,
  isPickupEnabledFromMeetingOverride,
} from './operational-master-data';
import { resolveOptionContent } from './option-content';
import { getOptionTravelerCategoryIds } from './option-traveler-categories';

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

function isGroupPricingBasis(value: string | null | undefined) {
  return ['PER_GROUP', 'PER_VEHICLE', 'PER_BOAT', 'PER_TABLE', 'PER_PACKAGE'].includes(value ?? '');
}

function hasLanguageConfiguration(option: TourStudioOptionCard) {
  return option.languages.length > 0;
}

function isActive(option: TourStudioOptionCard) {
  return isSellableTourOptionStatus(option.status);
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
  if (defaultOptions.length === 1 && !isSellableTourOptionStatus(defaultOptions[0].status)) {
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

export function deriveOptionWizardWarnings(
  option: TourStudioOptionCard,
  allOptions: TourStudioOptionCard[]
): OptionConsistencyIssue[] {
  const warnings: OptionConsistencyIssue[] = [];
  const optionContent = resolveOptionContent(option.optionContent);
  const pricing = asRecord(optionContent.pricing);
  const ageRangeIds = getOptionTravelerCategoryIds(pricing?.ageRangeIds);
  const travelerTypePricing = asRecordArray(pricing?.travelerTypePricing);
  const groupSizeBands = asRecordArray(pricing?.groupSizeBands);
  const groupPriceTiers = asRecordArray(pricing?.groupPriceTiers);
  const isGroupPricing = isGroupPricingBasis(option.pricingType);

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
  if (!option.pricingType || option.pricingType === '') {
    warnings.push({
      id: 'pricing-type-missing',
      text: 'Pricing type is not set',
      severity: 'blocked',
    });
  }
  if (isGroupPricing) {
    if (groupSizeBands.length === 0) {
      warnings.push({
        id: 'group-size-bands-missing',
        text: 'No group or vehicle size bands are configured for this option',
        severity: 'blocked',
      });
    }
    if (groupPriceTiers.length === 0) {
      warnings.push({
        id: 'group-pricing-structure-missing',
        text: 'Group pricing is selected but structured group prices are not saved yet',
        severity: 'warning',
      });
    }
  } else if (ageRangeIds.length === 0) {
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

  return warnings;
}

export function getOptionEditorSectionCompletion(
  option: TourStudioOptionCard
): Record<OptionEditorSectionId, OptionSectionCompletionState> {
  const optionContent = resolveOptionContent(option.optionContent);
  const operations = asRecord(optionContent.operations);
  const guestExperience = asRecord(optionContent.guestExperience);
  const pricing = asRecord(optionContent.pricing);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const availabilityType =
    asString(operations?.availabilityType) ??
    (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const addons = asRecordArray(guestExperience?.addons);
  const travelerTypePricing = asRecordArray(pricing?.travelerTypePricing);
  const groupSizeBands = asRecordArray(pricing?.groupSizeBands);
  const groupPriceTiers = asRecordArray(pricing?.groupPriceTiers);
  const pricingDateBlocks = asRecordArray(pricing?.pricingDateBlocks);
  const ageRangeIds = getOptionTravelerCategoryIds(pricing?.ageRangeIds);
  const isGroupPricing = isGroupPricingBasis(option.pricingType);
  const pickupEnabled = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const pickupCoverageCount = getOptionPickupCoverageCount(option.optionContent);
  const meetingConfigured =
    option.meetingSummary !== 'Meeting setup needed' &&
    option.meetingSummary !== PICKUP_COVERAGE_NEEDED;
  const hasBookingCutoff = typeof recurrence?.bookingCutoffHours === 'number';
  const hasCutoffSignals =
    hasBookingCutoff ||
    Boolean(
      asString(asRecord(operations?.cutoff)?.defaultCutoffLabel) ||
      asString(asRecord(operations?.cutoff)?.lastMinuteBookingBehavior) ||
      asString(asRecord(operations?.cutoff)?.slotCutoffOverrideNotes) ||
      asBoolean(asRecord(operations?.cutoff)?.slotCutoffOverridesEnabled)
    );
  const hasOptionSetupBasics = hasLanguageConfiguration(option);
  const groupCapacityRules = asRecord(option.capacityRules);
  const maxGroupsPerTimeSlot =
    typeof pricing?.maxGroupsPerTimeSlot === 'number'
      ? pricing.maxGroupsPerTimeSlot
      : typeof groupCapacityRules?.perBookingMax === 'number'
        ? groupCapacityRules.perBookingMax
        : null;
  const hasGroupPricingReady =
    groupSizeBands.length > 0 && groupPriceTiers.length > 0 && (maxGroupsPerTimeSlot ?? 0) > 0;
  const hasTravelerPricingReady = ageRangeIds.length > 0;
  const availabilityPricingBlocked =
    option.price <= 0 ||
    option.pricingType.trim().length === 0 ||
    (isGroupPricing ? !hasGroupPricingReady : !hasTravelerPricingReady) ||
    option.scheduleSummary === SCHEDULE_NEEDED ||
    (availabilityType !== 'OPENING_HOURS' && option.timeSlots.length === 0);
  const availabilityPricingReady =
    !availabilityPricingBlocked &&
    (pricingDateBlocks.length > 0 ||
      option.pricingTiers.length > 0 ||
      travelerTypePricing.length > 0 ||
      groupPriceTiers.length > 0 ||
      addons.length > 0);
  return {
    'option-setup': hasOptionSetupBasics ? 'ready' : 'blocked',
    'meeting-point-pickup':
      pickupEnabled && pickupCoverageCount === 0
        ? 'blocked'
        : meetingConfigured || pickupEnabled
          ? 'ready'
          : 'blocked',
    'availability-pricing': availabilityPricingBlocked
      ? 'blocked'
      : availabilityPricingReady
        ? 'ready'
        : 'watch',
    cutoff: hasCutoffSignals ? 'ready' : 'watch',
  };
}
