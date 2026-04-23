import type { TourStudioOptionCard } from './super-admin-studio-data';
import { resolveOptionContent } from './option-content';
import { getOptionTravelerCategoryIds } from './option-traveler-categories';

export interface NormalizedTourOptionModel {
  id: string;
  tourId: string;
  status: string;
  title: string;
  internalLabel: string | null;
  shortDescription: string | null;
  flags: {
    isDefault: boolean;
    isPopular: boolean;
    isPrivate: boolean;
  };
  pricing: {
    pricingType: string;
    basePrice: number;
    ageRangeIds: string[];
    travelerTypePricing: Array<Record<string, unknown>>;
    childMustBeWithAdult: boolean;
    childPrice: number | null;
    infantPrice: number | null;
    originalPrice: number | null;
    discountPct: number | null;
    pricingTiers: Array<Record<string, unknown>>;
    pricingDateBlocks: Array<Record<string, unknown>>;
    channelOverrides: Array<Record<string, unknown>>;
  };
  operations: {
    timezone: string;
    availabilityType: string;
    recurrence: Record<string, unknown> | null;
    operatingWindows: Array<Record<string, unknown>>;
    blackoutDates: Array<Record<string, unknown>>;
    timeSlots: string[];
    scheduleRules: Record<string, unknown> | null;
    capacityRules: Record<string, unknown> | null;
    capacity: Record<string, unknown> | null;
    bookingCutoffHours: number | null;
  };
  guestExperience: {
    languages: string[];
    requiredQuestions: Array<Record<string, unknown>>;
    conditionalQuestions: Array<Record<string, unknown>>;
    addons: Array<Record<string, unknown>>;
  };
  policy: {
    cancellationHours: number | null;
    overrides: Record<string, unknown> | null;
    weatherPolicy: string | null;
    childPolicy: string | null;
    accessibilityPolicy: string | null;
    lateArrivalPolicy: 'allow_join_if_possible' | 'contact_support' | 'no_show' | null;
    reschedulePolicy: string | null;
    cancellationSummary: string;
  };
  logisticsOverride: {
    meetingSummary: string | null;
    meetingPointNote: string | null;
    pickupOverride: string | null;
    override: Record<string, unknown> | null;
    inheritedFromTour: boolean;
  };
  content: Record<string, unknown> | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

export function normalizeTourOptionForAuthoring(
  option: TourStudioOptionCard,
  tourId: string
): NormalizedTourOptionModel {
  const optionContent = resolveOptionContent(option.optionContent);
  const identity = optionContent.identity;
  const pricing = optionContent.pricing;
  const operations = optionContent.operations;
  const guestExperience = optionContent.guestExperience;
  const policyMeta = optionContent.policyMeta;

  const scheduleRules = option.scheduleRules;
  const recurrence = asRecord(scheduleRules?.recurrence);
  const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);

  const capacityRules = option.capacityRules;

  const channelOverrides = asRecordArray(pricing?.channelOverrides);

  return {
    id: option.id,
    tourId,
    status: option.status,
    title: option.title,
    internalLabel: asString(identity?.internalLabel),
    shortDescription: option.description,
    flags: {
      isDefault: option.isDefault,
      isPopular: option.isPopular,
      isPrivate: identity?.isPrivate === true || identity?.privateFlag === true,
    },
    pricing: {
      pricingType: option.pricingType,
      basePrice: option.price,
      ageRangeIds: getOptionTravelerCategoryIds(pricing?.ageRangeIds),
      travelerTypePricing: asRecordArray(pricing?.travelerTypePricing),
      childMustBeWithAdult: pricing?.childMustBeWithAdult === true,
      childPrice: option.childPrice,
      infantPrice: option.infantPrice ?? asNumber(pricing?.infantPrice),
      originalPrice: option.originalPrice,
      discountPct: option.discountPct,
      pricingTiers: option.pricingTiers,
      pricingDateBlocks: asRecordArray(pricing?.pricingDateBlocks),
      channelOverrides,
    },
    operations: {
      timezone: asString(operations?.timezone) ?? 'UTC',
      availabilityType:
        asString(operations?.availabilityType) ??
        (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS'),
      recurrence,
      operatingWindows,
      blackoutDates,
      timeSlots: option.timeSlots,
      scheduleRules: option.scheduleRules,
      capacityRules: option.capacityRules,
      capacity: option.capacityRules,
      bookingCutoffHours: asNumber(operations?.bookingCutoffHours),
    },
    guestExperience: {
      languages: option.languages,
      requiredQuestions: asRecordArray(guestExperience?.requiredQuestions),
      conditionalQuestions: asRecordArray(guestExperience?.conditionalQuestions),
      addons: asRecordArray(guestExperience?.addons),
    },
    policy: {
      cancellationHours:
        option.cancellationHrs ?? asNumber(option.policyOverrides?.freeCancelHours),
      overrides: option.policyOverrides,
      weatherPolicy: asString(option.policyOverrides?.weatherPolicy),
      childPolicy: asString(option.policyOverrides?.childPolicy),
      accessibilityPolicy: asString(option.policyOverrides?.accessibilityPolicy),
      lateArrivalPolicy:
        option.policyOverrides?.lateArrivalPolicy === 'allow_join_if_possible' ||
        option.policyOverrides?.lateArrivalPolicy === 'contact_support' ||
        option.policyOverrides?.lateArrivalPolicy === 'no_show'
          ? option.policyOverrides.lateArrivalPolicy
          : null,
      reschedulePolicy: asString(option.policyOverrides?.reschedulePolicy),
      cancellationSummary: option.cancellationSummary,
    },
    logisticsOverride: {
      meetingSummary: option.meetingPoint ?? asString(option.meetingOverride?.address),
      meetingPointNote: asString(option.meetingOverride?.instructions),
      pickupOverride:
        option.meetingOverride?.pickupOverrideEnabled === true ? 'Pickup enabled' : null,
      override: option.meetingOverride,
      inheritedFromTour: false,
    },
    content: {
      ...(optionContent.raw ?? {}),
      ...(policyMeta ? { policy: policyMeta } : {}),
    },
  };
}
