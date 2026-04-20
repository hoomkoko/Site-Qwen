import type { TourStudioOptionCard } from './super-admin-studio-data';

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
  if (!option.languages.length && !option.greetingLang) {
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
  if (option.meetingSummary === 'Meeting setup needed') {
    warnings.push({
      id: 'meeting-setup-needed',
      text: 'Meeting or pickup setup is not configured for this option',
      severity: 'blocked',
    });
  }
  if (option.meetingSummary === 'Pickup enabled · zones missing') {
    warnings.push({
      id: 'pickup-zones-missing',
      text: 'Pickup is enabled but no pickup zones are assigned',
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
        text: 'No time slots configured — guests cannot select a departure time',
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
): Record<
  | 'identity-sellability'
  | 'pricing-guests'
  | 'schedule-operations'
  | 'languages-questions-policies',
  OptionSectionCompletionState
> {
  return {
    'identity-sellability':
      option.title.trim().length === 0
        ? 'blocked'
        : option.summaryBullets.length >= 2
          ? 'ready'
          : 'watch',
    'pricing-guests': option.price > 0 ? 'ready' : 'blocked',
    'schedule-operations':
      option.scheduleSummary === SCHEDULE_NEEDED
        ? 'blocked'
        : option.readinessScore >= 60
          ? 'ready'
          : 'watch',
    'languages-questions-policies':
      option.languages.length > 0 || Boolean(option.greetingLang) ? 'ready' : 'watch',
  };
}
