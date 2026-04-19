import type { SuperAdminTourStudio, TourStudioOptionCard } from './super-admin-studio-data';
import {
  TOUR_AUTHORING_FIELD_INVENTORY,
  type AuthoringFieldInventoryEntry,
} from './tour-authoring-field-inventory';

export interface NormalizedTourAuthoringModel {
  tour: {
    id: string;
    status: string;
    title: string;
    internalTitle: string | null;
    slug: string | null;
    subtitle: string | null;
    referenceCode: string | null;
    taxonomy: {
      categoryId: string | null;
      locationId: string | null;
      destinationId: string | null;
      tags: string[];
      travelerSegments: string[];
      seasonalTags: string[];
      activityStyles: string[];
      pickupClassification: string | null;
    };
    media: {
      heroImageId: string | null;
      galleryImageIds: string[];
      videoUrl: string | null;
      verticalVideoUrl: string | null;
      altPolicy: 'manual' | 'generated';
      altText: string | null;
      qualityNotes: string | null;
    };
    summary: {
      shortDescription: string | null;
      durationLabel: string | null;
      ticketTypeLabel: string | null;
      confirmationLabel: string | null;
      accessibilityLabel: string | null;
      trustLabels: string[];
      marketingBadges: string[];
    };
    aboutActivity: {
      freeCancellation: boolean;
      guideLabel: string | null;
      pickupLabel: string | null;
      reserveNowPayLater: boolean;
    };
    logistics: {
      meetingType: string | null;
      pickupDetails: string | null;
      arrivalGuidance: string | null;
      pickupTimingOffsetMinutes: number | null;
      customPickupEnabled: boolean;
      endsAtMeetingPoint: boolean;
      meetingPoints: Array<Record<string, unknown>>;
    };
    content: {
      description: string | null;
      highlights: string[];
      includes: string[];
      excludes: string[];
      itinerary: Array<Record<string, unknown>>;
      important: {
        whatToBring: string[];
        notAllowed: string[];
        notSuitableFor: string[];
        knowBeforeYouGo: string[];
      };
      faqs: Array<Record<string, unknown>>;
    };
    merchandising: {
      isFeatured: boolean;
      badge: string | null;
      customTag: string | null;
      metaTitle: string | null;
      metaDescription: string | null;
    };
    booking: {
      questions: Array<{ question: string; required: boolean }>;
      addons: Array<{ id?: string; label: string; price: number; perPerson: boolean }>;
    };
  };
  options: NormalizedTourOptionModel[];
}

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
    childPrice: number | null;
    infantPrice: number | null;
    originalPrice: number | null;
    discountPct: number | null;
    pricingTiers: Array<Record<string, unknown>>;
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
    slotOverrides: Array<Record<string, unknown>>;
    bookingCutoffHours: number | null;
    releaseWindowHours: number | null;
    availabilityNote: string | null;
  };
  guestExperience: {
    languages: string[];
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

export interface FieldMappingReport {
  total: number;
  mapped: number;
  inventory: AuthoringFieldInventoryEntry[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === 'yes' || normalized === 'included';
  }
  return false;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter((item): item is string => Boolean(item));
}

function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

function normalizeOption(option: TourStudioOptionCard, tourId: string): NormalizedTourOptionModel {
  const hasMeetingOverride = Boolean(option.meetingPoint || option.meetingOverride);
  const optionContent = asRecord(option.optionContent);
  const merchandising = asRecord(optionContent?.merchandising);
  const pricing = asRecord(optionContent?.pricing);
  const operations = asRecord(optionContent?.operations);
  const guestExperience = asRecord(optionContent?.guestExperience);
  const policy = asRecord(optionContent?.policy);
  const logisticsOverride = asRecord(optionContent?.logisticsOverride);

  const scheduleRules = option.scheduleRules;
  const recurrence = asRecord(scheduleRules?.recurrence);
  const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);

  const capacityRules = option.capacityRules;
  const slotOverrides = asRecordArray(capacityRules?.slotOverrides);

  const channelOverrides = asRecordArray(pricing?.channelOverrides);

  return {
    id: option.id,
    tourId,
    status: option.status,
    title: option.title,
    internalLabel: asString(optionContent?.internalLabel),
    shortDescription: option.description,
    flags: {
      isDefault: option.isDefault,
      isPopular: option.isPopular,
      isPrivate: optionContent?.isPrivate === true,
      isPremium: optionContent?.isPremium === true,
    },
    merchandising: {
      summaryBullets: option.summaryBullets,
      whoItIsFor: asString(merchandising?.whoItIsFor),
      variantLabel: asString(merchandising?.variantLabel),
      badgeOverride: asString(merchandising?.badgeOverride),
      differenceFromBase: asString(merchandising?.differenceFromBase),
      ctaCopy: asString(merchandising?.ctaCopy),
    },
    pricing: {
      pricingType: option.pricingType,
      basePrice: option.price,
      childPrice: option.childPrice,
      infantPrice: asNumber(pricing?.infantPrice),
      originalPrice: option.originalPrice,
      discountPct: option.discountPct,
      pricingTiers: option.pricingTiers,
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
      slotOverrides,
      bookingCutoffHours: asNumber(operations?.bookingCutoffHours),
      releaseWindowHours: asNumber(operations?.releaseWindowHours),
      availabilityNote: option.availabilityNote,
    },
    guestExperience: {
      languages: option.languages,
      guideModeNotes: option.greetingLang,
      requiredQuestions: asRecordArray(guestExperience?.requiredQuestions),
      conditionalQuestions: asRecordArray(guestExperience?.conditionalQuestions),
      addons: asRecordArray(guestExperience?.addons),
    },
    policy: {
      cancellationMode: option.policyOverrides ? 'CUSTOM' : 'INHERIT_TOUR',
      cancellationHours: option.cancellationHrs,
      overrides: option.policyOverrides,
      freeCancelHours: asNumber(policy?.freeCancelHours),
      partialRefundHours: asNumber(policy?.partialRefundHours),
      partialRefundPct: asNumber(policy?.partialRefundPct),
      noRefundHours: asNumber(policy?.noRefundHours),
      weatherPolicy: asString(policy?.weatherPolicy),
      childPolicy: asString(policy?.childPolicy),
      accessibilityPolicy: asString(policy?.accessibilityPolicy),
      lateArrivalPolicy: asString(policy?.lateArrivalPolicy),
      idRequirements: asString(policy?.idRequirements),
      reschedulePolicy: asString(policy?.reschedulePolicy),
      cancellationSummary: option.cancellationSummary,
    },
    logisticsOverride: {
      meetingSummary: option.meetingPoint,
      meetingPointNote: asString(logisticsOverride?.meetingPointNote),
      pickupOverride: asString(logisticsOverride?.pickupOverride),
      override: option.meetingOverride,
      inheritedFromTour: !hasMeetingOverride,
    },
    content: optionContent,
  };
}

export function normalizeTourStudioPayloadForAuthoring(
  studio: SuperAdminTourStudio
): NormalizedTourAuthoringModel {
  const tourContent = asRecord(studio.tourContent);
  const admin = asRecord(tourContent?.admin);
  const taxonomy = asRecord(tourContent?.taxonomy);
  const media = asRecord(tourContent?.media);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const important = asRecord(tourContent?.important);
  const seo = asRecord(tourContent?.seo);
  const faqs = asRecordArray(tourContent?.faqs);
  const meetingInfo = asRecord(studio.meetingInfo);

  return {
    tour: {
      id: studio.tour.id,
      status: studio.status,
      title: studio.tour.title,
      internalTitle: asString(admin?.internalTitle),
      slug: studio.slug,
      subtitle: studio.subtitle,
      referenceCode: asString(admin?.referenceCode),
      taxonomy: {
        categoryId: studio.categoryId,
        locationId: studio.locationId,
        destinationId: studio.destinationId,
        tags: asStringArray(taxonomy?.tags),
        travelerSegments: asStringArray(taxonomy?.audienceTags),
        seasonalTags: asStringArray(taxonomy?.seasonalityTags),
        activityStyles: asStringArray(taxonomy?.travelStyleTags),
        pickupClassification: asString(taxonomy?.pickupClassification),
      },
      media: {
        heroImageId: studio.heroImage,
        galleryImageIds: studio.gallery,
        videoUrl: studio.videoUrl,
        verticalVideoUrl: studio.verticalVideo,
        altPolicy: media?.altPolicy === 'manual' ? 'manual' : 'generated',
        altText: asString(media?.altText),
        qualityNotes: asString(media?.qualityNotes),
      },
      summary: {
        shortDescription: asString(summary?.shortDescription),
        durationLabel: studio.durationText,
        ticketTypeLabel: asString(aboutActivity?.ticketType),
        confirmationLabel: asString(aboutActivity?.confirmation),
        accessibilityLabel: asString(aboutActivity?.accessibility),
        trustLabels: asStringArray(summary?.trustLabels),
        marketingBadges: asStringArray(summary?.marketingBadges),
      },
      aboutActivity: {
        freeCancellation:
          asBoolean(aboutActivity?.freeCancellation) ||
          Boolean(asString(aboutActivity?.cancellation)),
        guideLabel: asString(asRecord(studio.guideInfo)?.guideLabel),
        pickupLabel: asString(aboutActivity?.pickup),
        reserveNowPayLater: aboutActivity?.reserveNowPayLater === true,
      },
      logistics: {
        meetingType: asString(meetingInfo?.meetingType),
        pickupDetails: asString(meetingInfo?.pickupDetails),
        arrivalGuidance: asString(meetingInfo?.arrivalGuidance),
        pickupTimingOffsetMinutes:
          typeof meetingInfo?.pickupTimingOffset === 'number'
            ? meetingInfo.pickupTimingOffset
            : null,
        customPickupEnabled: meetingInfo?.customPickupToggle === true,
        endsAtMeetingPoint: meetingInfo?.endAtMeetingPoint === true,
        meetingPoints: asRecordArray(meetingInfo?.meetingPoints),
      },
      content: {
        description: studio.description,
        highlights: studio.highlights,
        includes: studio.includes,
        excludes: studio.excludes,
        itinerary: studio.itineraryDraft,
        important: {
          whatToBring: asStringArray(important?.whatToBring),
          notAllowed: asStringArray(important?.notAllowed),
          notSuitableFor: asStringArray(important?.notSuitableFor),
          knowBeforeYouGo: asStringArray(important?.knowBeforeYouGo),
        },
        faqs,
      },
      merchandising: {
        isFeatured: studio.isFeatured,
        badge: studio.badge,
        customTag: studio.customTag,
        metaTitle: asString(seo?.metaTitle),
        metaDescription: asString(seo?.metaDescription),
      },
      booking: {
        questions: studio.bookingQuestions,
        addons: studio.addons,
      },
    },
    options: studio.options.map((option) => normalizeOption(option, studio.tour.id)),
  };
}

export function buildAuthoringFieldMappingReport(): FieldMappingReport {
  return {
    total: TOUR_AUTHORING_FIELD_INVENTORY.length,
    mapped: TOUR_AUTHORING_FIELD_INVENTORY.filter((entry) => Boolean(entry.normalizedPath)).length,
    inventory: TOUR_AUTHORING_FIELD_INVENTORY,
  };
}
