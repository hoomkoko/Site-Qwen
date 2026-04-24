'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { isSellableTourOptionStatus, resolveCanonicalOptionContent } from '@sealand/catalog-types';
import { toursApi } from '@/lib/api-client';
import { describePickupGeofence, getPickupGeofenceFromOptionContent } from '@/lib/geofence';
import { Clock, Languages, Check, Ticket, MapPin, Users } from 'lucide-react';
import { humanizeLabel } from '../components/pdpUtils';
import type {
  TourPdpViewModel,
  TourOptionViewModel,
  ItineraryStopViewModel,
  ReviewViewModel,
  SimilarTourViewModel,
  MeetingPointViewModel,
  PdpFactItem,
  PdpAddon,
  PdpBookingQuestion,
  PdpLogistics,
  PdpGuideInfo,
  PdpAudioGuide,
  PdpPickupArea,
  PdpPolicySummary,
  PdpPricingTier,
  PdpTravelerPrice,
  PdpBlackoutDate,
} from '../lib/pdp-view-model';

interface UseTourPdpViewModelResult {
  vm: TourPdpViewModel | null;
  loading: boolean;
  allTours: any[];
}

const WEEKDAY_NUMBERS: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

const WEEKDAY_LABELS: Record<string, string> = {
  SU: 'Sunday',
  MO: 'Monday',
  TU: 'Tuesday',
  WE: 'Wednesday',
  TH: 'Thursday',
  FR: 'Friday',
  SA: 'Saturday',
};

export function useTourPdpViewModel(
  t: (key: string) => string,
  initialTour?: Record<string, unknown>
): UseTourPdpViewModelResult {
  const params = useParams();
  const paramId = params.id as string;

  const [raw, setRaw] = useState<any>(initialTour ?? null);
  const [loading, setLoading] = useState(!initialTour);
  const [allTours, setAllTours] = useState<any[]>([]);

  const uiText = useCallback(
    (key: string, fallback: string) => {
      const r = t(key);
      return !r || r === key ? fallback : humanizeLabel(r);
    },
    [t]
  );

  useEffect(() => {
    if (initialTour) return;
    toursApi
      .get(paramId)
      .then((res) => setRaw(res.tour || res))
      .catch(() => setRaw(null))
      .finally(() => setLoading(false));
  }, [paramId, initialTour]);

  useEffect(() => {
    toursApi
      .list({ limit: '20' })
      .then((res: any) => setAllTours(res.tours || []))
      .catch(() => {});
  }, []);

  const reviews = useMemo<ReviewViewModel[]>(() => normalizeReviews(raw?.reviews || []), [raw]);

  const vm = useMemo<TourPdpViewModel | null>(() => {
    if (!raw) return null;
    return buildViewModel(raw, allTours, reviews, paramId, uiText);
  }, [raw, allTours, reviews, paramId, uiText]);

  return { vm, loading, allTours };
}

export function buildViewModel(
  raw: any,
  allTours: any[],
  reviews: ReviewViewModel[],
  currentId: string,
  uiText: (key: string, fallback: string) => string
): TourPdpViewModel {
  const tourOptions = normalizeOptions(raw.tourOptions || []);
  const defaultOption = tourOptions.find((option) => option.isDefault) || tourOptions[0] || null;
  const pricingOption = selectPricingOption(tourOptions) ?? defaultOption;
  const tourContent = asRecord(raw.tourContent);
  const summaryContent = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const importantRaw = asRecord(tourContent?.important) || {};
  const logistics = normalizeLogistics(raw.meetingInfo, defaultOption);
  const availableLanguages = defaultOption?.languages?.length
    ? defaultOption.languages
    : normalizeGuideInfo(raw.guideInfo).supportedLangs.map((language) => language.language);

  const cancellationLabel = firstString(
    aboutActivity?.cancellation,
    defaultOption?.policySummary.cancellation,
    formatCancellationHours(defaultOption?.cancellationHrs),
    formatCancellationHours(asNumber(asRecord(raw.cancellationPolicy)?.freeCancelHours))
  );
  const ticketTypeLabel = firstString(aboutActivity?.ticketType);
  const confirmationLabel = firstString(
    aboutActivity?.confirmation,
    defaultOption?.reserveNowPay ? 'Reserve now, pay later' : null
  );
  const pickupLabel = firstString(
    aboutActivity?.pickup,
    logistics.pickupSummary,
    logistics.meetingPoints[0]?.address
  );
  const accessibilityLabel = firstString(
    aboutActivity?.accessibility,
    defaultOption?.accessibilityLabel
  );

  const durationLabel = firstString(
    raw.durationText,
    asRecord(defaultOption?.optionContent?.merchandising)?.durationOverride
  );

  const aboutActivityItems: PdpFactItem[] = [
    durationLabel
      ? { id: 'duration', icon: Clock, label: uiText('duration', 'Duration'), value: durationLabel }
      : null,
    availableLanguages.length
      ? {
          id: 'language',
          icon: Languages,
          label: uiText('language', 'Language'),
          value: availableLanguages.join(', '),
        }
      : null,
    cancellationLabel
      ? {
          id: 'cancellation',
          icon: Check,
          label: uiText('cancellation', 'Cancellation'),
          value: cancellationLabel,
        }
      : null,
    ticketTypeLabel
      ? {
          id: 'ticket_type',
          icon: Ticket,
          label: uiText('ticket_type', 'Ticket type'),
          value: ticketTypeLabel,
        }
      : null,
    confirmationLabel
      ? {
          id: 'confirmation',
          icon: Check,
          label: uiText('confirmation', 'Confirmation'),
          value: confirmationLabel,
        }
      : null,
    pickupLabel
      ? { id: 'pickup', icon: MapPin, label: uiText('pickup', 'Pickup'), value: pickupLabel }
      : null,
    accessibilityLabel
      ? {
          id: 'accessibility',
          icon: Users,
          label: uiText('accessibility', 'Accessibility'),
          value: accessibilityLabel,
        }
      : null,
  ].filter((item): item is PdpFactItem => Boolean(item));

  const pricingType = normalizePricingType(pricingOption?.pricingType ?? raw.pricingType);
  const fromPrice = pricingOption?.price ?? asNumber(raw.price) ?? 0;
  const childPrice = pricingOption?.childPrice ?? 0;
  const infantPrice = pricingOption?.infantPrice ?? 0;
  const discountPct = pricingOption?.discountPct ?? 0;
  const originalFromPrice = pricingOption?.originalPrice ?? null;
  const marketingBadges = asStringArray(summaryContent?.marketingBadges);
  const trustLabels = asStringArray(summaryContent?.trustLabels);

  return {
    identity: {
      id: String(raw.id),
      slug: asString(raw.slug) ?? String(raw.id),
      title: asString(raw.title) ?? '',
      subtitle: firstString(raw.subtitle, summaryContent?.shortDescription),
      categoryName:
        asString(asRecord(raw.category)?.name) ??
        (typeof raw.category === 'string' ? raw.category : null),
      locationName:
        asString(asRecord(raw.location)?.name) ??
        (typeof raw.location === 'string' ? raw.location : null),
    },
    trust: {
      rating: asNumber(raw.rating) ?? 0,
      reviewCount: Array.isArray(raw.reviews)
        ? raw.reviews.length
        : (asNumber(raw.reviewCount) ?? 0),
      bookingCountLabel: null,
      badges: uniqueStrings([
        asString(raw.badge),
        asString(raw.customTag),
        ...marketingBadges,
        ...trustLabels,
      ]),
      likelyToSellOut: Boolean(summaryContent?.likelyToSellOut),
    },
    pricing: {
      fromPrice,
      originalFromPrice,
      otaPrice: asNumber(raw.otaPrice),
      discountPct,
      pricingType,
      isGroupPackage: isFixedUnitPricingType(pricingType) || Boolean(raw.isGroupPackage),
      customTag: asString(raw.customTag),
      adultPrice: fromPrice,
      childPrice,
      infantPrice,
      basePrice: asNumber(raw.basePrice) ?? fromPrice,
      adultDiscount: discountPct,
      childDiscount: defaultOption ? 0 : (asNumber(raw.childDiscount) ?? 0),
      infantDiscount: defaultOption ? 0 : (asNumber(raw.infantDiscount) ?? 0),
      basePriceDiscount: defaultOption ? 0 : (asNumber(raw.basePriceDiscount) ?? 0),
    },
    media: {
      hero: firstString(raw.mainImage),
      gallery: uniqueStrings([raw.mainImage, ...asStringArray(raw.gallery)]),
      videoUrl: asString(raw.videoUrl),
      verticalVideo: asString(raw.verticalVideo),
      videos: asStringArray(raw.videos),
    },
    summary: {
      cancellationLabel,
      reserveNowPayLater: Boolean(defaultOption?.reserveNowPay),
      durationLabel,
      guideLabel: availableLanguages.length > 0 ? availableLanguages.join(', ') : null,
      ticketTypeLabel,
      confirmationLabel,
      pickupLabel,
      accessibilityLabel,
    },
    options: tourOptions,
    itinerary: normalizeItinerary(raw.itinerary),
    content: {
      aboutActivityItems,
      highlights: asStringArray(raw.highlights),
      descriptionHtml: firstString(raw.description),
      inclusions: uniqueStrings(asStringArray(raw.includes)),
      exclusions: uniqueStrings(asStringArray(raw.excludes)),
      important: {
        whatToBring: asStringArray(importantRaw.whatToBring),
        notAllowed: asStringArray(importantRaw.notAllowed),
        notSuitableFor: asStringArray(importantRaw.notSuitableFor),
        knowBeforeYouGo: asStringArray(importantRaw.knowBeforeYouGo),
      },
    },
    logistics,
    reviews,
    similarTours: normalizeSimilarTours(allTours, currentId),
    guideInfo: normalizeGuideInfo(raw.guideInfo),
    audioGuide: normalizeAudioGuide(raw.audioGuide || asRecord(raw.guideInfo)?.audioGuide),
    schedule: {
      availableDays: deriveAvailableDays(defaultOption),
      slots: deriveScheduleSlots(defaultOption),
      availableFrom: defaultOption?.availableFrom ?? null,
      availableUntil: defaultOption?.availableUntil ?? null,
      blackoutDates: defaultOption?.blackoutDates ?? [],
    },
    addons: defaultOption?.addons ?? [],
    bookingQuestions: defaultOption?.bookingQuestions ?? [],
    policyFaqs: buildPolicyFaqs({
      raw,
      tourContent,
      option: defaultOption,
      logistics,
      cancellationLabel,
      confirmationLabel,
      uiText,
    }),
  };
}

function normalizeOptions(raw: any[]): TourOptionViewModel[] {
  const normalized = (Array.isArray(raw) ? raw : [])
    .map((option: any): TourOptionViewModel => {
      const resolvedOptionContent = resolveCanonicalOptionContent(option.optionContent);
      const optionContent = resolvedOptionContent.raw;
      const pricing = resolvedOptionContent.pricing;
      const operations = resolvedOptionContent.operations;
      const logistics = asRecord(operations?.logistics);
      const guestExperience = resolvedOptionContent.guestExperience;
      const meetingOverride = asRecord(option.meetingOverride);
      const policyOverrides = asRecord(option.policyOverrides);
      const scheduleRules = asRecord(option.scheduleRules);
      const recurrence = asRecord(scheduleRules?.recurrence);
      const capacityRules = asRecord(option.capacityRules);
      const travelerTypePricing = normalizeTravelerPricing(
        pricing?.travelerTypePricing,
        asNumber(option.price) ?? 0,
        asNumber(option.childPrice),
        pricing?.pricingCategories
      );
      const infantPrice = travelerTypePricing.find((row) => row.travelerType === 'infant')?.price;
      const pickupAreas = normalizePickupAreas(logistics?.pickupAreas);
      const meetingAddresses = normalizeMeetingAddresses(
        logistics?.meetingAddresses,
        option.meetingPoint,
        meetingOverride
      );
      const logisticsMode = firstString(operations?.logisticsMode, logistics?.mode);
      const pickupGeofence = getPickupGeofenceFromOptionContent(optionContent);
      const pickupEnabled =
        asBoolean(meetingOverride?.pickupOverrideEnabled) === true ||
        logisticsMode === 'pickup' ||
        pickupAreas.length > 0 ||
        Boolean(pickupGeofence);
      const cancellationHrs =
        asNumber(option.cancellationHrs) ?? asNumber(policyOverrides?.freeCancelHours);

      return {
        id: String(option.id || ''),
        title: firstString(option.title, option.label) ?? '',
        description: asString(option.description),
        price: asNumber(option.price) ?? 0,
        childPrice: asNumber(option.childPrice),
        infantPrice: infantPrice ?? null,
        originalPrice: asNumber(option.originalPrice),
        discountPct: asNumber(option.discountPct) ?? 0,
        pricingType:
          asString(option.pricingType) ?? asString(pricing?.pricingBasis) ?? 'PER_PERSON',
        isPopular: Boolean(option.isPopular),
        isDefault: Boolean(option.isDefault),
        languages: uniqueStrings([
          ...asStringArray(option.languages),
          asString(option.greetingLang),
        ]),
        timeSlots: uniqueStrings([
          ...asStringArray(option.timeSlots),
          ...extractWindowStartTimes(scheduleRules),
        ]),
        availableDays: deriveAvailableDaysFromRules(scheduleRules),
        summaryBullets: asStringArray(option.summaryBullets),
        availabilityNote: asString(option.availabilityNote),
        cancellationHrs,
        reserveNowPay: option.reserveNowPay !== false,
        meetingPoint: asString(option.meetingPoint),
        meetingOverride,
        sortOrder: asNumber(option.sortOrder) ?? 0,
        status: asString(option.status) ?? 'active',
        travelerTypePricing,
        pricingTiers: [
          ...normalizePricingTiers(option.pricingTiers),
          ...normalizeCategoryPriceTiers(pricing?.categoryPriceTiers, pricing?.pricingCategories),
        ],
        pricingDateBlocks: asRecordArray(pricing?.pricingDateBlocks),
        scheduleRules,
        capacityRules,
        policyOverrides,
        optionContent,
        pickupEnabled,
        pickupGeofence,
        pickupAreas,
        meetingAddresses,
        logisticsMode,
        logisticsSummary: buildOptionLogisticsSummary({
          pickupEnabled,
          pickupGeofence,
          pickupAreas,
          meetingAddresses,
          logistics,
          meetingOverride,
        }),
        scheduleSummary: buildScheduleSummary(scheduleRules, operations),
        availableFrom: firstString(recurrence?.startDate),
        availableUntil: firstString(recurrence?.endDate),
        blackoutDates: normalizeBlackoutDates(scheduleRules?.blackoutDates),
        capacitySummary: buildCapacitySummary(capacityRules, logistics),
        cutoffLabel: buildCutoffLabel(asRecord(operations?.cutoff)),
        addons: normalizeAddons(guestExperience?.addons),
        bookingQuestions: mergeBookingQuestions(
          normalizeBookingQuestions(guestExperience?.requiredQuestions, String(option.id || '')),
          normalizeBookingQuestions(guestExperience?.conditionalQuestions, String(option.id || ''))
        ),
        policySummary: buildPolicySummary(policyOverrides, cancellationHrs),
        accessibilityLabel: buildAccessibilityLabel(asRecord(guestExperience?.accessibility)),
        guideMaterials: asRecordArray(guestExperience?.guideMaterials)
          .map((item) => firstString(item.label, item.name))
          .filter((label): label is string => Boolean(label)),
        skipTheLineLabel: buildSkipTheLineLabel(asRecord(guestExperience?.skipTheLine)),
      };
    })
    .filter((option) => isSellableTourOptionStatus(option.status));

  return dedupeTourOptionsById(normalized).sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    if (a.isPopular && !b.isPopular) return -1;
    if (!a.isPopular && b.isPopular) return 1;
    return a.sortOrder - b.sortOrder;
  });
}

function dedupeTourOptionsById(options: TourOptionViewModel[]) {
  const seenIds = new Set<string>();
  const deduped: TourOptionViewModel[] = [];

  for (const option of options) {
    if (!option.id) {
      deduped.push(option);
      continue;
    }

    if (seenIds.has(option.id)) continue;
    seenIds.add(option.id);
    deduped.push(option);
  }

  return deduped;
}

function selectPricingOption(options: TourOptionViewModel[]) {
  const activeOptions = options.filter((option) => isSellableTourOptionStatus(option.status));
  const pricedOptions = activeOptions.filter((option) => option.price > 0);

  if (pricedOptions.length > 0) {
    return [...pricedOptions].sort((left, right) => left.price - right.price)[0];
  }

  return activeOptions.find((option) => option.isDefault) ?? activeOptions[0] ?? null;
}

function normalizeItinerary(raw: any[] | undefined): ItineraryStopViewModel[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return raw.map((item: any, idx: number) => {
    const description = String(item?.description || item?.desc || item?.info || '').trim();
    const info = String(item?.info || item?.description || item?.desc || '').trim();

    return {
      title: humanizeLabel(String(item?.title || `Stop ${idx + 1}`)),
      description,
      info: info || null,
      duration: humanizeLabel(String(item?.duration || 'Flexible')),
      label: humanizeLabel(String(item?.type || 'Stop')),
      coords:
        item?.coords ||
        (item?.lat !== undefined && item?.lng !== undefined ? [item.lat, item.lng] : null),
    };
  });
}

function normalizeReviews(raw: any[]): ReviewViewModel[] {
  return (Array.isArray(raw) ? raw : []).map((review: any) => ({
    id: String(review.id || ''),
    userName: review.user?.name || review.userName || 'Guest',
    overallRating: Number(review.overallRating) || 0,
    content: review.content || review.text || '',
    photos:
      review.images ||
      review.photos?.map((photo: any) => (typeof photo === 'string' ? photo : photo.url)) ||
      [],
    country: review.user?.country || review.country || null,
    createdAt: review.createdAt || null,
    adminReply: review.adminReply || null,
    adminReplyDate: review.adminReplyDate || null,
    adminName: review.adminName || null,
    user: review.user || null,
  }));
}

function normalizeSimilarTours(allTours: any[], currentId: string): SimilarTourViewModel[] {
  return allTours
    .filter((tour: any) => String(tour.id) !== currentId)
    .slice(0, 6)
    .map((tour: any) => {
      const priceOption = selectPricingOption(normalizeOptions(tour.tourOptions || []));

      return {
        id: String(tour.id),
        slug: asString(tour.slug) ?? String(tour.id),
        title: asString(tour.title) ?? '',
        mainImage: firstString(tour.mainImage) ?? '',
        price: priceOption?.price ?? asNumber(tour.price) ?? 0,
        rating: asNumber(tour.rating) ?? 0,
        reviewCount: asNumber(tour.reviewCount) ?? 0,
        duration: firstString(tour.durationText) ?? '',
        badge: asString(tour.badge),
      };
    });
}

function normalizeLogistics(meetingInfo: any, option?: TourOptionViewModel | null): PdpLogistics {
  const tourMeetingInfo = asRecord(meetingInfo);
  const optionLogistics = asRecord(option?.optionContent?.operations);
  const logisticsDetails = asRecord(optionLogistics?.logistics);
  const meetingMode = resolveMeetingMode(
    option?.logisticsMode,
    asString(tourMeetingInfo?.meetingType)
  );
  const meetingPoints = option?.meetingAddresses.length
    ? option.meetingAddresses
    : normalizeMeetingAddresses(tourMeetingInfo?.meetingPoints, null, option?.meetingOverride);
  const pickupAreas = option?.pickupAreas ?? [];
  const pickupSummary = option?.pickupEnabled
    ? firstString(
        logisticsDetails?.pickupDescription,
        option.logisticsSummary,
        tourMeetingInfo?.pickupDetails
      )
    : asString(tourMeetingInfo?.pickupDetails);

  return {
    meetingMode,
    pickupSummary,
    arrivalGuidance: firstString(logisticsDetails?.arrivalTimingNote),
    meetingPoints,
    pickupAreas,
    meetingPointPhotoUrl: asString(logisticsDetails?.meetingPointPhotoUrl),
    pickupTimingNote: asString(logisticsDetails?.pickupTimingNote),
    pickupConfirmationNote: asString(logisticsDetails?.pickupConfirmationNote),
    dropoffDetails: asString(logisticsDetails?.dropoffDetails),
  };
}

function normalizeGuideInfo(raw: any): PdpGuideInfo {
  const record = asRecord(raw);
  if (!record) return { hasGuides: false, inPersonType: null, supportedLangs: [] };
  const supportedLangs = asRecordArray(record.supportedLangs)
    .map((language) => ({
      language: asString(language.language) ?? '',
      inPerson: Boolean(language.inPerson),
      audio: Boolean(language.audio),
      written: Boolean(language.written),
    }))
    .filter((language) => language.language.length > 0);
  return {
    hasGuides: Boolean(record.hasGuides) || supportedLangs.length > 0,
    inPersonType: asString(record.inPersonType),
    supportedLangs,
  };
}

function normalizeAudioGuide(raw: any): PdpAudioGuide {
  const record = asRecord(raw);
  if (!record) return { enabled: false, description: null, languages: [] };
  return {
    enabled: Boolean(record.enabled),
    description: asString(record.description),
    languages: asStringArray(record.languages),
  };
}

function normalizeAddons(raw: unknown): PdpAddon[] {
  return asRecordArray(raw)
    .map((addon, idx) => {
      const label = firstString(addon.label, addon.name);
      if (!label) return null;
      const pricingMode = asString(addon.pricingMode);
      return {
        id: firstString(addon.id, label, String(idx)) ?? String(idx),
        label,
        price: asNumber(addon.price) ?? asNumber(addon.amount) ?? 0,
        perPerson: asBoolean(addon.perPerson) ?? pricingMode === 'per_person',
        pricingMode,
      } satisfies PdpAddon;
    })
    .filter(Boolean) as PdpAddon[];
}

function normalizeBookingQuestions(raw: unknown, optionId?: string): PdpBookingQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((question) => {
      if (typeof question === 'string') {
        return { question: question.trim(), required: true, appliesToOptionId: optionId ?? null };
      }
      const record = asRecord(question);
      if (!record) return null;
      const text = firstString(record.question, record.label);
      if (!text) return null;
      return {
        question: text,
        required: asBoolean(record.required) ?? true,
        appliesToOptionId: optionId ?? null,
      };
    })
    .filter(Boolean) as PdpBookingQuestion[];
}

function normalizeTravelerPricing(
  raw: unknown,
  adultPrice: number,
  childPrice: number | null,
  pricingCategoriesRaw?: unknown
): PdpTravelerPrice[] {
  const pricingCategoryByTravelerType = new Map(
    asRecordArray(pricingCategoriesRaw)
      .map((category) => {
        const travelerType = firstString(category.travelerType, category.ageRangeId, category.id);
        if (!travelerType) return null;
        return [travelerType, category] as const;
      })
      .filter((entry): entry is readonly [string, Record<string, unknown>] => Boolean(entry))
  );
  const rows = asRecordArray(raw)
    .map((row): PdpTravelerPrice | null => {
      const travelerType = firstString(row.travelerType, row.category, row.type, row.id);
      if (!travelerType) return null;
      const price = asNumber(row.price) ?? asNumber(row.amount);
      const category = pricingCategoryByTravelerType.get(travelerType);
      const isFree = asBoolean(row.isFree) ?? asBoolean(category?.freeOfCharge) ?? price === 0;
      return {
        travelerType,
        label: firstString(row.label, category?.label, travelerType) ?? travelerType,
        price: isFree ? 0 : price,
        isFree,
        ageRangeId: firstString(row.ageRangeId, row.id),
        minAge: asNumber(category?.minAge),
        maxAge: asNumber(category?.maxAge),
        permitted: asBoolean(category?.permitted) !== false,
        mustBeAccompanied: asBoolean(category?.mustBeAccompanied) ?? false,
      };
    })
    .filter((row): row is PdpTravelerPrice => Boolean(row));

  if (rows.length > 0) return rows;

  const fallbackRows: PdpTravelerPrice[] = [
    {
      travelerType: 'adult',
      label: 'Adult',
      price: adultPrice,
      isFree: adultPrice === 0,
      ageRangeId: 'adult',
      permitted: true,
    },
  ];
  if (childPrice !== null) {
    fallbackRows.push({
      travelerType: 'child',
      label: 'Child',
      price: childPrice,
      isFree: childPrice === 0,
      ageRangeId: 'child',
      permitted: true,
    });
  }
  return fallbackRows;
}

function normalizePricingTiers(raw: unknown): PdpPricingTier[] {
  return asRecordArray(raw)
    .map((tier): PdpPricingTier | null => {
      const label = firstString(tier.label, tier.name);
      if (!label) return null;
      return {
        label,
        amount: asNumber(tier.amount) ?? asNumber(tier.value) ?? 0,
        kind: firstString(tier.kind, tier.appliesTo) ?? 'tier',
        description: asString(tier.description),
        appliesTo: firstString(tier.appliesTo),
        minPartySize: asNumber(tier.minPartySize),
        maxPartySize: asNumber(tier.maxPartySize),
        commissionPercent: asNumber(tier.commissionPercent),
        payout: asNumber(tier.payout),
      };
    })
    .filter((tier): tier is PdpPricingTier => Boolean(tier));
}

function normalizeCategoryPriceTiers(
  raw: unknown,
  pricingCategoriesRaw: unknown
): PdpPricingTier[] {
  const categoryById = new Map(
    asRecordArray(pricingCategoriesRaw)
      .map((category) => {
        const id = firstString(category.id, category.travelerType, category.ageRangeId);
        if (!id) return null;
        return [id, category] as const;
      })
      .filter((entry): entry is readonly [string, Record<string, unknown>] => Boolean(entry))
  );

  return asRecordArray(raw)
    .map((tier): PdpPricingTier | null => {
      const categoryId = firstString(tier.categoryId, tier.appliesTo);
      if (!categoryId) return null;
      const category = categoryById.get(categoryId);
      const label = firstString(category?.label, tier.label, categoryId) ?? categoryId;
      const isFree = asBoolean(category?.freeOfCharge) ?? false;
      const amount = isFree ? 0 : (asNumber(tier.customerPays) ?? asNumber(tier.amount));
      if (amount === null) return null;

      return {
        label,
        amount,
        kind: 'category_tier',
        description: isFree ? 'Free of charge' : null,
        appliesTo: categoryId,
        minPartySize: asNumber(tier.minPartySize ?? tier.from),
        maxPartySize: asNumber(tier.maxPartySize ?? tier.to),
        commissionPercent: asNumber(tier.commissionPercent),
        payout: asNumber(tier.payout),
      };
    })
    .filter((tier): tier is PdpPricingTier => Boolean(tier));
}

function normalizePickupAreas(raw: unknown): PdpPickupArea[] {
  return asRecordArray(raw)
    .map((area) => {
      const label = firstString(area.label, area.name);
      const address = firstString(area.address);
      const note = firstString(area.note, area.instructions, area.description);
      if (!label && !address && !note) return null;
      return { label, address, note };
    })
    .filter((area): area is PdpPickupArea => Boolean(area));
}

function normalizeBlackoutDates(raw: unknown): PdpBlackoutDate[] {
  return asRecordArray(raw)
    .map((blackout) => {
      const startDate = firstString(blackout.startDate);
      if (!startDate) return null;
      return {
        startDate,
        endDate: firstString(blackout.endDate),
      };
    })
    .filter(Boolean) as PdpBlackoutDate[];
}

function normalizeMeetingAddresses(
  raw: unknown,
  fallbackMeetingPoint?: unknown,
  meetingOverride?: Record<string, unknown> | null
): MeetingPointViewModel[] {
  const rows = Array.isArray(raw) ? raw : [];
  const points = rows
    .map((item) => {
      const record = asRecord(item);
      if (!record) return null;
      const address = firstString(record.address, record.label, record.name);
      if (!address) return null;
      return {
        address,
        instructions: firstString(record.instructions, record.note, record.description),
        lat: asNumber(record.lat),
        lng: asNumber(record.lng),
      } satisfies MeetingPointViewModel;
    })
    .filter((point): point is MeetingPointViewModel => Boolean(point));

  const overrideAddress = firstString(meetingOverride?.address, fallbackMeetingPoint);
  if (points.length === 0 && overrideAddress) {
    points.push({
      address: overrideAddress,
      instructions: firstString(meetingOverride?.instructions, meetingOverride?.label),
      lat: asNumber(meetingOverride?.lat),
      lng: asNumber(meetingOverride?.lng),
    });
  }

  return points;
}

function buildScheduleSummary(
  scheduleRules: Record<string, unknown> | null,
  operations: Record<string, unknown> | null
) {
  const recurrence = asRecord(scheduleRules?.recurrence);
  const windows = asRecordArray(scheduleRules?.operatingWindows);
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);
  const parts = [
    firstString(recurrence?.label),
    firstString(operations?.availabilityType)
      ? labelize(firstString(operations?.availabilityType)!)
      : null,
    formatRecurrence(recurrence),
    formatDateWindow(recurrence),
    windows.length > 0 ? formatOperatingWindows(windows) : null,
    blackoutDates.length > 0
      ? `${blackoutDates.length} blackout date${blackoutDates.length === 1 ? '' : 's'} configured`
      : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function buildCapacitySummary(
  capacityRules: Record<string, unknown> | null,
  logistics: Record<string, unknown> | null
) {
  const maxGuests = asNumber(capacityRules?.maxGuests) ?? asNumber(logistics?.maxGroupSize);
  const minGuests = asNumber(capacityRules?.minGuests);
  const perBookingMax = asNumber(capacityRules?.perBookingMax);
  const mode = firstString(capacityRules?.mode);
  const parts = [
    mode && mode !== 'inherits_tour' ? labelize(mode) : null,
    minGuests !== null ? `Min ${minGuests} guests` : null,
    maxGuests !== null ? `Max ${maxGuests} guests` : null,
    perBookingMax !== null ? `Up to ${perBookingMax} per booking` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function buildCutoffLabel(cutoff: Record<string, unknown> | null) {
  const defaultCutoff = firstString(cutoff?.defaultCutoffLabel);
  const behavior = firstString(cutoff?.lastMinuteBookingBehavior);
  const parts = [
    defaultCutoff ? `${labelize(defaultCutoff)} cut-off` : null,
    behavior ? labelize(behavior) : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function buildOptionLogisticsSummary(params: {
  pickupEnabled: boolean;
  pickupGeofence: ReturnType<typeof getPickupGeofenceFromOptionContent>;
  pickupAreas: PdpPickupArea[];
  meetingAddresses: MeetingPointViewModel[];
  logistics: Record<string, unknown> | null;
  meetingOverride: Record<string, unknown> | null;
}) {
  if (params.pickupEnabled) {
    return firstString(
      params.logistics?.pickupDescription,
      describePickupGeofence(params.pickupGeofence),
      params.pickupAreas[0]?.label,
      params.pickupAreas[0]?.address,
      params.meetingOverride?.label
    );
  }
  return firstString(
    params.meetingAddresses[0]?.address,
    params.meetingOverride?.address,
    params.meetingOverride?.label
  );
}

function buildPolicySummary(
  rules: Record<string, unknown> | null,
  cancellationHrs: number | null
): PdpPolicySummary {
  return {
    cancellation: formatCancellationHours(asNumber(rules?.freeCancelHours) ?? cancellationHrs),
    weather: asString(rules?.weatherPolicy),
    child: asString(rules?.childPolicy),
    lateArrival: firstString(rules?.lateArrivalPolicy)
      ? labelize(firstString(rules?.lateArrivalPolicy)!)
      : null,
    reschedule: asString(rules?.reschedulePolicy),
  };
}

function buildAccessibilityLabel(accessibility: Record<string, unknown> | null) {
  if (!accessibility) return null;
  if (asBoolean(accessibility.wheelchairAccessible)) return 'Wheelchair accessible';
  return firstString(accessibility.label, accessibility.note);
}

function buildSkipTheLineLabel(skipTheLine: Record<string, unknown> | null) {
  if (!skipTheLine) return null;
  const enabled = Object.values(skipTheLine).some((value) => Boolean(value));
  return enabled ? 'Skip-the-line details configured' : null;
}

function buildPolicyFaqs(params: {
  raw: any;
  tourContent: Record<string, unknown> | null;
  option: TourOptionViewModel | null;
  logistics: PdpLogistics;
  cancellationLabel: string | null;
  confirmationLabel: string | null;
  uiText: (key: string, fallback: string) => string;
}) {
  const authoredFaqs = normalizeFaqs(params.tourContent?.faqs || params.raw.faqs);
  const policyFaqs = [
    params.cancellationLabel
      ? {
          q: params.uiText('faq_cancellation_title', 'What is the cancellation policy?'),
          a: params.cancellationLabel,
        }
      : null,
    params.confirmationLabel
      ? {
          q: params.uiText('faq_confirmation_title', 'How will I receive my confirmation?'),
          a: params.confirmationLabel,
        }
      : null,
    params.logistics.pickupSummary || params.logistics.meetingPoints[0]?.address
      ? {
          q: params.uiText('faq_meeting_title', 'Where do we meet?'),
          a:
            firstString(
              params.logistics.pickupSummary,
              params.logistics.meetingPoints[0]?.address
            ) ?? '',
        }
      : null,
    params.option?.policySummary.weather
      ? { q: 'What happens in bad weather?', a: params.option.policySummary.weather }
      : null,
    params.option?.policySummary.child
      ? { q: 'What is the child policy?', a: params.option.policySummary.child }
      : null,
    params.option?.policySummary.reschedule
      ? { q: 'Can I reschedule?', a: params.option.policySummary.reschedule }
      : null,
  ].filter((item): item is { q: string; a: string } => Boolean(item && item.a));

  return mergeFaqs(authoredFaqs, policyFaqs);
}

function normalizeFaqs(raw: unknown): { q: string; a: string }[] {
  return asRecordArray(raw)
    .map((faq) => {
      const q = firstString(faq.q, faq.question, faq.title);
      const a = firstString(faq.a, faq.answer, faq.content);
      return q && a ? { q, a } : null;
    })
    .filter((faq): faq is { q: string; a: string } => Boolean(faq));
}

function mergeFaqs(primary: { q: string; a: string }[], secondary: { q: string; a: string }[]) {
  const seen = new Set<string>();
  return [...primary, ...secondary].filter((faq) => {
    const key = faq.q.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function mergeBookingQuestions(primary: PdpBookingQuestion[], secondary: PdpBookingQuestion[]) {
  const seen = new Set<string>();
  return [...primary, ...secondary].filter((question) => {
    const key = question.question.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function deriveAvailableDays(option: TourOptionViewModel | null): number[] {
  const adminDays = option?.availableDays ?? [];
  return adminDays.length > 0 ? adminDays : [];
}

function deriveAvailableDaysFromRules(scheduleRules: Record<string, unknown> | null): number[] {
  const recurrenceDays = asStringArray(asRecord(scheduleRules?.recurrence)?.daysOfWeek);
  const windowDays = asRecordArray(scheduleRules?.operatingWindows).flatMap((window) =>
    asStringArray(window.daysOfWeek)
  );
  const adminDays = [...recurrenceDays, ...windowDays]
    .map((day) => WEEKDAY_NUMBERS[day])
    .filter((day): day is number => typeof day === 'number');
  return Array.from(new Set(adminDays)).sort();
}

function deriveScheduleSlots(option: TourOptionViewModel | null): string[] {
  const optionSlots = option?.timeSlots ?? [];
  return optionSlots.length > 0 ? optionSlots : [];
}

function extractWindowStartTimes(scheduleRules: Record<string, unknown> | null): string[] {
  return asRecordArray(scheduleRules?.operatingWindows)
    .map((window) => firstString(window.startTime))
    .filter((slot): slot is string => Boolean(slot));
}

function formatRecurrence(recurrence: Record<string, unknown> | null) {
  if (!recurrence) return null;
  const frequency = firstString(recurrence.frequency);
  const days = asStringArray(recurrence.daysOfWeek).map((day) => WEEKDAY_LABELS[day] ?? day);
  if (frequency === 'selected_days' && days.length > 0) return days.join(', ');
  if (frequency && frequency !== 'manual') return labelize(frequency);
  return days.length > 0 ? days.join(', ') : null;
}

function formatScheduleDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateWindow(recurrence: Record<string, unknown> | null) {
  if (!recurrence) return null;
  const startDate = firstString(recurrence.startDate);
  const endDate = firstString(recurrence.endDate);
  if (startDate && endDate) {
    return `Runs ${formatScheduleDate(startDate)} - ${formatScheduleDate(endDate)}`;
  }
  if (startDate) return `Starts ${formatScheduleDate(startDate)}`;
  if (endDate) return `Ends ${formatScheduleDate(endDate)}`;
  return null;
}

function formatOperatingWindows(windows: Record<string, unknown>[]) {
  return windows
    .map((window) => {
      const label = firstString(window.label);
      const start = firstString(window.startTime);
      const end = firstString(window.endTime);
      const time = start && end ? `${start}-${end}` : firstString(start, end);
      return [label, time].filter(Boolean).join(' ');
    })
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
}

function formatCancellationHours(hours: number | null | undefined) {
  if (hours === null || hours === undefined) return null;
  if (hours <= 0) return 'Cancellation policy applies at booking';
  return `Free cancellation until ${hours}h before start`;
}

function resolveMeetingMode(
  optionMode?: string | null,
  tourMode?: string | null
): PdpLogistics['meetingMode'] {
  if (optionMode === 'pickup') return 'pickup';
  if (optionMode === 'meeting-point') return 'meeting_point';
  if (optionMode === 'none') return 'unknown';
  const modeMap: Record<string, PdpLogistics['meetingMode']> = {
    PICKUP_ONLY: 'pickup',
    MEETING_POINT: 'meeting_point',
    MEET_OR_PICKUP: 'meet_or_pickup',
    PRIVATE_TRANSFER: 'private_transfer',
    pickup: 'pickup',
    meeting_point: 'meeting_point',
    meet_or_pickup: 'meet_or_pickup',
    private_transfer: 'private_transfer',
  };
  return modeMap[tourMode ?? ''] || 'unknown';
}

function normalizePricingType(
  value: unknown
):
  | 'PER_PERSON'
  | 'PER_GROUP'
  | 'PER_VEHICLE'
  | 'PER_BOAT'
  | 'PER_TABLE'
  | 'PER_PACKAGE'
  | 'PER_HOUR' {
  const pricingType = asString(value)?.toUpperCase();
  if (pricingType === 'PER_GROUP') return 'PER_GROUP';
  if (pricingType === 'PER_VEHICLE') return 'PER_VEHICLE';
  if (pricingType === 'PER_BOAT') return 'PER_BOAT';
  if (pricingType === 'PER_TABLE') return 'PER_TABLE';
  if (pricingType === 'PER_PACKAGE') return 'PER_PACKAGE';
  if (pricingType === 'PER_HOUR') return 'PER_HOUR';
  return 'PER_PERSON';
}

function isFixedUnitPricingType(pricingType: string) {
  return (
    pricingType === 'PER_GROUP' ||
    pricingType === 'PER_VEHICLE' ||
    pricingType === 'PER_BOAT' ||
    pricingType === 'PER_TABLE' ||
    pricingType === 'PER_PACKAGE'
  );
}

function labelize(value: string) {
  if (value === '15m') return '15 minutes before start';
  if (value === '30m') return '30 minutes before start';
  if (value.endsWith('h') && /^\d+h$/.test(value)) {
    return `${value.slice(0, -1)} hour${value === '1h' ? '' : 's'} before start`;
  }
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(asRecord(item)))
    : [];
}

function asString(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    const resolved = asString(value);
    if (resolved) return resolved;
  }
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value === 'true' || value === 'yes' || value === 'on') return true;
    if (value === 'false' || value === 'no' || value === 'off') return false;
  }
  return null;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => asString(item)).filter((item): item is string => Boolean(item));
  }
  const single = asString(value);
  return single ? [single] : [];
}

function uniqueStrings(values: unknown[]): string[] {
  return Array.from(new Set(values.map((value) => asString(value)).filter(Boolean) as string[]));
}
