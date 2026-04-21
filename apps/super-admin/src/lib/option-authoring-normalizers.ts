import type { TourStudioOptionCard } from './super-admin-studio-data';
import { resolveOptionContent } from './option-content';
import { getOptionAgeRangeIds } from './operational-master-data';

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
    isPremium: boolean;
  };
  merchandising: {
    summaryBullets: string[];
    whoItIsFor: string | null;
    variantLabel: string | null;
    badgeOverride: string | null;
    differenceFromBase: string | null;
    ctaCopy: string | null;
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
    datePlanIds: string[];
    slotOverrides: Array<Record<string, unknown>>;
    bookingCutoffHours: number | null;
    releaseWindowHours: number | null;
    availabilityNote: string | null;
  };
  guestExperience: {
    languages: string[];
    languageModes: Array<Record<string, unknown>>;
    guideModeNotes: string | null;
    requiredQuestions: Array<Record<string, unknown>>;
    conditionalQuestions: Array<Record<string, unknown>>;
    addons: Array<Record<string, unknown>>;
  };
  policy: {
    cancellationMode: 'INHERIT_TOUR' | 'CUSTOM';
    cancellationHours: number | null;
    overrides: Record<string, unknown> | null;
    freeCancelHours: number | null;
    partialRefundHours: number | null;
    partialRefundPct: number | null;
    noRefundHours: number | null;
    weatherPolicy: string | null;
    childPolicy: string | null;
    accessibilityPolicy: string | null;
    lateArrivalPolicy: string | null;
    idRequirements: string | null;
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
  const merchandising = optionContent.merchandising;
  const pricing = optionContent.pricing;
  const operations = optionContent.operations;
  const guestExperience = optionContent.guestExperience;
  const policyMeta = optionContent.policyMeta;

  const scheduleRules = option.scheduleRules;
  const recurrence = asRecord(scheduleRules?.recurrence);
  const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);

  const capacityRules = option.capacityRules;
  const slotOverrides = asRecordArray(capacityRules?.slotOverrides);

  const channelOverrides = asRecordArray(pricing?.channelOverrides);
  const datePlanIds = asRecordArray(operations?.datePlans)
    .map((plan) => asString(plan.id))
    .filter((value): value is string => Boolean(value));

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
      isPremium: identity?.isPremium === true || identity?.premiumFlag === true,
    },
    merchandising: {
      summaryBullets: option.summaryBullets,
      whoItIsFor: asString(merchandising?.whoItIsFor),
      variantLabel: asString(merchandising?.variantLabel),
      badgeOverride: asString(
        merchandising?.badgeOverride ?? merchandising?.merchandisingBadgeOverride
      ),
      differenceFromBase: asString(merchandising?.differenceFromBase),
      ctaCopy: asString(merchandising?.ctaCopy),
    },
    pricing: {
      pricingType: option.pricingType,
      basePrice: option.price,
      ageRangeIds: getOptionAgeRangeIds(option.optionContent),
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
      datePlanIds,
      slotOverrides,
      bookingCutoffHours: asNumber(operations?.bookingCutoffHours),
      releaseWindowHours: asNumber(operations?.releaseWindowHours),
      availabilityNote: option.availabilityNote,
    },
    guestExperience: {
      languages: option.languages,
      languageModes: asRecordArray(guestExperience?.languageModes),
      guideModeNotes: asString(guestExperience?.guideModeNotes),
      requiredQuestions: asRecordArray(guestExperience?.requiredQuestions),
      conditionalQuestions: asRecordArray(guestExperience?.conditionalQuestions),
      addons: asRecordArray(guestExperience?.addons),
    },
    policy: {
      cancellationMode: 'CUSTOM',
      cancellationHours: option.cancellationHrs,
      overrides: option.policyOverrides,
      freeCancelHours: asNumber(option.policyOverrides?.freeCancelHours),
      partialRefundHours: asNumber(option.policyOverrides?.partialRefundHours),
      partialRefundPct: asNumber(option.policyOverrides?.partialRefundPct),
      noRefundHours: asNumber(option.policyOverrides?.noRefundHours),
      weatherPolicy: asString(option.policyOverrides?.weatherPolicy),
      childPolicy: asString(option.policyOverrides?.childPolicy),
      accessibilityPolicy: asString(option.policyOverrides?.accessibilityPolicy),
      lateArrivalPolicy: asString(option.policyOverrides?.lateArrivalPolicy),
      idRequirements: asString(option.policyOverrides?.idRequirements),
      reschedulePolicy: asString(option.policyOverrides?.reschedulePolicy),
      cancellationSummary: option.cancellationSummary,
    },
    logisticsOverride: {
      meetingSummary: option.meetingPoint ?? asString(option.meetingOverride?.address),
      meetingPointNote: asString(option.meetingOverride?.instructions),
      pickupOverride:
        option.meetingOverride?.pickupOverrideEnabled === true
          ? `Pickup enabled${asRecordArray(operations?.pickupZones).length ? ` · ${asRecordArray(operations?.pickupZones).length} zone(s)` : ''}`
          : null,
      override: option.meetingOverride,
      inheritedFromTour: false,
    },
    content: {
      ...(optionContent.raw ?? {}),
      ...(policyMeta ? { policy: policyMeta } : {}),
    },
  };
}
