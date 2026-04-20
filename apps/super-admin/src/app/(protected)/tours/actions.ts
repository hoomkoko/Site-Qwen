'use server';

import {
  normalizeMultilineInput,
  superAdminOptionStudioCreateSchema,
  superAdminOptionStudioUpdateSchema,
  superAdminTourQuickActionSchema,
  superAdminTourReleaseActionSchema,
  superAdminTourStudioCreateSchema,
  superAdminTourStudioUpdateSchema,
} from '@sealand/validation';
import { revalidatePath } from 'next/cache';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { redirect } from 'next/navigation';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { normalizeWeekdayCode, normalizeWeekdayCodes } from '@/lib/availability-rule-engine';
import { getOperationalMasterData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

export interface StudioMutationState {
  status: 'idle' | 'success' | 'error';
  message: string;
  entityId?: string;
}

async function requireToursSurfaceAccess() {
  await requireSuperAdminSurfaceAccess('tours');
}

function parseOptionalNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1';
}

function parseOptionalText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : null;
}

function parseOptionalInteger(value: FormDataEntryValue | null) {
  const parsed = parseOptionalNumber(value);
  return parsed === null ? null : Math.round(parsed);
}

function parseDelimitedRows(
  value: FormDataEntryValue | null,
  mapper: (parts: string[], index: number) => Record<string, unknown> | null
) {
  return normalizeMultilineInput(value)
    .map((line, index) =>
      mapper(
        line.split('|').map((part) => part.trim()),
        index
      )
    )
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

/** Parse a JSON array from a hidden input, falling back to empty array on error. */
function parseJsonRows<T>(value: FormDataEntryValue | null): T[] {
  if (typeof value !== 'string' || !value.trim().startsWith('[')) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseBookingQuestions(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from InlineRepeaterTable
  if (raw.startsWith('[')) {
    return parseJsonRows<{ question: string; required: string }>(value).map((row) => ({
      question: row.question || '',
      required: row.required !== 'optional',
    }));
  }
  // Legacy pipe-delimited fallback
  return normalizeMultilineInput(value).map((line) => {
    const [question, requiredFlag] = line.split('|').map((part) => part.trim());
    return {
      question,
      required: requiredFlag ? requiredFlag.toLowerCase() !== 'optional' : true,
    };
  });
}

function parseAddons(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from InlineRepeaterTable
  if (raw.startsWith('[')) {
    return parseJsonRows<{ label: string; price: unknown; perPerson: string }>(value)
      .filter((row) => row.label)
      .map((row) => {
        const price = row.price !== '' ? Number(row.price) : 0;
        return {
          id: String(row.label)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-'),
          label: row.label,
          price: Number.isFinite(price) ? price : 0,
          perPerson: row.perPerson !== 'one-time',
        };
      });
  }
  // Legacy pipe-delimited fallback
  return parseDelimitedRows(value, (parts) => {
    const [label, priceRaw, pricingModeRaw] = parts;
    if (!label) {
      return null;
    }

    const price = priceRaw ? Number(priceRaw) : 0;

    return {
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      label,
      price: Number.isFinite(price) ? price : 0,
      perPerson: pricingModeRaw?.toLowerCase() !== 'one-time',
    };
  });
}

function parseFaqEntries(value: FormDataEntryValue | null) {
  return parseDelimitedRows(value, (parts) => {
    const [question, answer] = parts;
    if (!question || !answer) {
      return null;
    }

    return { question, answer };
  });
}

function parseItineraryEntries(value: FormDataEntryValue | null) {
  return parseDelimitedRows(value, (parts, index) => {
    const [title, description, duration, type, latRaw, lngRaw] = parts;
    const lat = latRaw ? Number(latRaw) : null;
    const lng = lngRaw ? Number(lngRaw) : null;

    return {
      title: title || `Stop ${index + 1}`,
      description: description || '',
      duration: duration || '',
      type: type || 'Stop',
      ...(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}),
    };
  });
}

function parseMeetingPoints(value: FormDataEntryValue | null) {
  return parseDelimitedRows(value, (parts) => {
    const [address, instructions, latRaw, lngRaw] = parts;
    if (!address) {
      return null;
    }

    const lat = latRaw ? Number(latRaw) : null;
    const lng = lngRaw ? Number(lngRaw) : null;

    return {
      address,
      instructions: instructions || null,
      ...(Number.isFinite(lat) ? { lat } : {}),
      ...(Number.isFinite(lng) ? { lng } : {}),
    };
  });
}

function mergeGuideLanguages(
  inPersonLanguages: string[],
  audioLanguages: string[],
  writtenLanguages: string[]
) {
  const languages = new Map<
    string,
    { language: string; inPerson: boolean; audio: boolean; written: boolean }
  >();

  for (const language of inPersonLanguages) {
    languages.set(language, { language, inPerson: true, audio: false, written: false });
  }

  for (const language of audioLanguages) {
    const existing = languages.get(language);
    languages.set(language, {
      language,
      inPerson: existing?.inPerson ?? false,
      audio: true,
      written: existing?.written ?? false,
    });
  }

  for (const language of writtenLanguages) {
    const existing = languages.get(language);
    languages.set(language, {
      language,
      inPerson: existing?.inPerson ?? false,
      audio: existing?.audio ?? false,
      written: true,
    });
  }

  return [...languages.values()];
}

function parsePricingTierRows(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from InlineRepeaterTable
  if (raw.startsWith('[')) {
    return parseJsonRows<{ label: string; amount: unknown; kind: string; description: string }>(
      value
    )
      .filter((row) => row.label)
      .map((row) => {
        const amount = row.amount !== '' ? Number(row.amount) : 0;
        return {
          label: row.label,
          amount: Number.isFinite(amount) ? amount : 0,
          kind: row.kind || 'base',
          description: row.description || null,
        };
      });
  }
  // Legacy pipe-delimited fallback
  return parseDelimitedRows(value, (parts) => {
    const [label, amountRaw, kind, description] = parts;
    if (!label) {
      return null;
    }

    const amount = amountRaw ? Number(amountRaw) : 0;

    return {
      label,
      amount: Number.isFinite(amount) ? amount : 0,
      kind: kind || 'base',
      description: description || null,
    };
  });
}

function parseTokenList(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return [];
  }

  return normalizeWeekdayCodes(value);
}

function parseTextListValues(values: FormDataEntryValue[]) {
  return [
    ...new Set(
      values
        .map((value) => parseOptionalText(value))
        .filter((value): value is string => Boolean(value))
    ),
  ];
}

function parseScheduleWindowRows(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from OperatingWindowBuilder
  if (raw.startsWith('[')) {
    return parseJsonRows<{
      label: string;
      startTime: string;
      endTime: string;
      daysOfWeek: string[];
      note: string;
    }>(value)
      .filter((row) => row.label)
      .map((row) => ({
        label: row.label,
        startTime: row.startTime || null,
        endTime: row.endTime || null,
        daysOfWeek: Array.isArray(row.daysOfWeek) ? normalizeWeekdayCodes(row.daysOfWeek) : [],
        note: row.note || null,
      }));
  }
  // Legacy pipe-delimited fallback
  return parseDelimitedRows(value, (parts) => {
    const [label, startTime, endTime, daysRaw, note] = parts;
    if (!label) {
      return null;
    }

    return {
      label,
      startTime: startTime || null,
      endTime: endTime || null,
      daysOfWeek: daysRaw
        ? daysRaw
            .split(',')
            .map((item) => normalizeWeekdayCode(item))
            .filter((item): item is NonNullable<typeof item> => item !== null)
        : [],
      note: note || null,
    };
  });
}

function parseBlackoutDateRows(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from BlackoutDateRangeList
  if (raw.startsWith('[')) {
    return parseJsonRows<{
      startDate: string;
      endDate: string;
      reason: string;
      scope: string;
    }>(value)
      .filter((row) => row.startDate)
      .map((row) => ({
        startDate: row.startDate,
        endDate: row.endDate || null,
        reason: row.reason || null,
        scope: row.scope || null,
      }));
  }
  // Legacy pipe-delimited fallback
  return parseDelimitedRows(value, (parts) => {
    const [startDate, endDate, reason, scope] = parts;
    if (!startDate) {
      return null;
    }

    return {
      startDate,
      endDate: endDate || null,
      reason: reason || null,
      scope: scope || null,
    };
  });
}

function parseCapacitySlotOverrides(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (raw.startsWith('[')) {
    return parseJsonRows<{ slot: string; capacity: unknown; note: string }>(value)
      .filter((row) => row.slot)
      .map((row) => {
        const capacity = row.capacity !== '' ? Number(row.capacity) : 0;

        return {
          slot: row.slot,
          capacity: Number.isFinite(capacity) ? Math.round(capacity) : 0,
          note: row.note || null,
        };
      });
  }

  return parseDelimitedRows(value, (parts) => {
    const [slot, capacityRaw, note] = parts;
    if (!slot) {
      return null;
    }

    const capacity = capacityRaw ? Number(capacityRaw) : 0;

    return {
      slot,
      capacity: Number.isFinite(capacity) ? Math.round(capacity) : 0,
      note: note || null,
    };
  });
}

function buildTourPayload(formData: FormData) {
  const guideLanguages = normalizeMultilineInput(formData.get('guideLanguages'));
  const audioGuideLanguages = normalizeMultilineInput(formData.get('audioGuideLanguages'));
  const writtenGuideLanguages = normalizeMultilineInput(formData.get('writtenGuideLanguages'));
  const supportedLangs = mergeGuideLanguages(
    guideLanguages,
    audioGuideLanguages,
    writtenGuideLanguages
  );
  const meetingPoints = parseMeetingPoints(formData.get('meetingPoints'));
  const itinerary = parseItineraryEntries(formData.get('itineraryEntries'));
  const bookingQuestions = parseBookingQuestions(formData.get('bookingQuestions'));
  const addons = parseAddons(formData.get('addons'));

  return {
    title: formData.get('title'),
    slug: parseOptionalText(formData.get('slug')),
    subtitle: formData.get('subtitle'),
    status: formData.get('status'),
    price: parseOptionalNumber(formData.get('price')),
    adultPrice: parseOptionalNumber(formData.get('adultPrice')),
    childPrice: parseOptionalNumber(formData.get('childPrice')),
    infantPrice: parseOptionalNumber(formData.get('infantPrice')),
    adultDiscount: parseOptionalNumber(formData.get('adultDiscount')),
    childDiscount: parseOptionalNumber(formData.get('childDiscount')),
    infantDiscount: parseOptionalNumber(formData.get('infantDiscount')),
    basePriceDiscount: parseOptionalNumber(formData.get('basePriceDiscount')),
    durationText: formData.get('durationText'),
    durationHours: parseOptionalNumber(formData.get('durationHours')),
    pricingType: parseOptionalText(formData.get('pricingType')),
    currency: parseOptionalText(formData.get('currency')) ?? 'TRY',
    capacity: parseOptionalInteger(formData.get('capacity')),
    mainImage: formData.get('mainImage'),
    gallery: normalizeMultilineInput(formData.get('gallery')),
    badge: parseOptionalText(formData.get('badge')),
    customTag: parseOptionalText(formData.get('customTag')),
    videoUrl: parseOptionalText(formData.get('videoUrl')),
    verticalVideo: parseOptionalText(formData.get('verticalVideo')),
    isFeatured: parseCheckbox(formData.get('isFeatured')),
    isGroupPackage: parseCheckbox(formData.get('isGroupPackage')),
    comboDiscount: parseOptionalNumber(formData.get('comboDiscount')),
    categoryId: parseOptionalText(formData.get('categoryId')),
    locationId: parseOptionalText(formData.get('locationId')),
    destinationId: parseOptionalText(formData.get('destinationId')),
    description: formData.get('description'),
    highlights: normalizeMultilineInput(formData.get('highlights')),
    includes: normalizeMultilineInput(formData.get('includes')),
    excludes: normalizeMultilineInput(formData.get('excludes')),
    importantInfo: normalizeMultilineInput(formData.get('importantInfo')),
    itinerary,
    bookingQuestions,
    addons,
    guideInfo: {
      hasGuides: supportedLangs.length > 0 || Boolean(parseOptionalText(formData.get('guideMode'))),
      inPersonType: parseOptionalText(formData.get('guideMode')),
      supportedLangs,
      audioGuide: {
        enabled: audioGuideLanguages.length > 0,
        languages: audioGuideLanguages,
      },
      notes: parseOptionalText(formData.get('guideNotes')),
    },
    meetingInfo: {
      meetingType: parseOptionalText(formData.get('meetingType')),
      pickupDetails: parseOptionalText(formData.get('pickupDetails')),
      arrivalGuidance: parseOptionalText(formData.get('arrivalGuidance')),
      customPickupToggle: parseCheckbox(formData.get('customPickupToggle')),
      pickupTimingOffset: parseOptionalInteger(formData.get('pickupTimingOffset')),
      endAtMeetingPoint: parseCheckbox(formData.get('endAtMeetingPoint')),
      meetingPoints,
    },
    tourContent: {
      admin: {
        internalTitle: parseOptionalText(formData.get('internalTitle')),
        referenceCode: parseOptionalText(formData.get('referenceCode')),
        merchPriority: parseOptionalNumber(formData.get('merchPriority')),
        listingPosture: parseOptionalText(formData.get('listingPosture')),
        flags: {
          private: parseCheckbox(formData.get('isPrivate')),
          combo: parseCheckbox(formData.get('isCombo')),
        },
      },
      taxonomy: {
        destinationId: parseOptionalText(formData.get('destinationId')),
        tourType: parseOptionalText(formData.get('tourType')),
        activityType: parseOptionalText(formData.get('activityType')),
        tags: normalizeMultilineInput(formData.get('tags')),
        audienceTags: normalizeMultilineInput(formData.get('audienceTags')),
        travelStyleTags: normalizeMultilineInput(formData.get('travelStyleTags')),
        experienceLevel: parseOptionalText(formData.get('experienceLevel')),
        seasonalityTags: normalizeMultilineInput(formData.get('seasonalityTags')),
        pickupClassification: parseOptionalText(formData.get('pickupClassification')),
        activityBadges: normalizeMultilineInput(formData.get('activityBadges')),
      },
      media: {
        altText: parseOptionalText(formData.get('mediaAltText')),
        tags: normalizeMultilineInput(formData.get('mediaTags')),
        qualityNotes: parseOptionalText(formData.get('mediaQualityNotes')),
      },
      summary: {
        shortDescription: parseOptionalText(formData.get('shortDescription')),
        marketingBadges: normalizeMultilineInput(formData.get('marketingBadges')),
        trustLabels: normalizeMultilineInput(formData.get('trustLabels')),
        likelyToSellOut: parseCheckbox(formData.get('likelyToSellOut')),
        bestSeller: parseCheckbox(formData.get('bestSeller')),
        topRated: parseCheckbox(formData.get('topRated')),
        officialGuide: parseCheckbox(formData.get('officialGuide')),
      },
      aboutActivity: {
        reserveNowPayLater: parseCheckbox(formData.get('reserveNowPayLater')),
      },
      guide: {
        notes: parseOptionalText(formData.get('guideNotes')),
      },
      logistics: {
        arrivalGuidance: parseOptionalText(formData.get('arrivalGuidance')),
        customPickupToggle: parseCheckbox(formData.get('customPickupToggle')),
        pickupTimingOffset: parseOptionalInteger(formData.get('pickupTimingOffset')),
        endAtMeetingPoint: parseCheckbox(formData.get('endAtMeetingPoint')),
      },
      important: {
        whatToBring: normalizeMultilineInput(formData.get('whatToBring')),
        notAllowed: normalizeMultilineInput(formData.get('notAllowed')),
        notSuitableFor: normalizeMultilineInput(formData.get('notSuitableFor')),
        knowBeforeYouGo: normalizeMultilineInput(formData.get('knowBeforeYouGo')),
        accessibilityNotes: normalizeMultilineInput(formData.get('accessibilityNotes')),
        ageRestrictions: normalizeMultilineInput(formData.get('ageRestrictions')),
        weatherNotes: normalizeMultilineInput(formData.get('weatherNotes')),
      },
      faqs: parseFaqEntries(formData.get('faqEntries')),
      policies: {
        cancellationDetails: parseOptionalText(formData.get('cancellationDetails')),
        refundPolicy: parseOptionalText(formData.get('refundPolicy')),
        weatherPolicy: parseOptionalText(formData.get('weatherPolicy')),
        childPolicy: parseOptionalText(formData.get('childPolicy')),
        idDocumentRules: parseOptionalText(formData.get('idDocumentRules')),
        safetyNotes: parseOptionalText(formData.get('safetyNotes')),
      },
      seo: {
        metaTitle: parseOptionalText(formData.get('metaTitle')),
        metaDescription: parseOptionalText(formData.get('metaDescription')),
        canonicalSlug: parseOptionalText(formData.get('canonicalSlug')),
        ogImage: parseOptionalText(formData.get('ogImage')),
        schemaPreview: parseOptionalText(formData.get('schemaPreview')),
        searchSnippet: parseOptionalText(formData.get('searchSnippet')),
      },
    },
    startDate: parseOptionalText(formData.get('startDate')),
    endDate: parseOptionalText(formData.get('endDate')),
  };
}

async function buildOptionPayload(formData: FormData) {
  const masterData = await getOperationalMasterData().catch(() => ({
    pickupZones: [],
    datePlans: [],
    ageRanges: [],
    seasonPresets: [],
  }));
  const meetingOverrideAddress = parseOptionalText(formData.get('meetingOverrideAddress'));
  const meetingOverrideLabel = parseOptionalText(formData.get('meetingOverrideLabel'));
  const meetingOverrideInstructions = parseOptionalText(
    formData.get('meetingOverrideInstructions')
  );
  const meetingOverrideLat = parseOptionalNumber(formData.get('meetingOverrideLat'));
  const meetingOverrideLng = parseOptionalNumber(formData.get('meetingOverrideLng'));
  const recurrenceFrequency = parseOptionalText(formData.get('recurrenceFrequency')) ?? 'manual';
  const recurrenceInterval = parseOptionalInteger(formData.get('recurrenceInterval'));
  const recurrenceDaysOfWeek = parseTokenList(formData.get('recurrenceDaysOfWeek'));
  const recurrenceStartDate = parseOptionalText(formData.get('recurrenceStartDate'));
  const recurrenceEndDate = parseOptionalText(formData.get('recurrenceEndDate'));
  const bookingCutoffHours = parseOptionalInteger(formData.get('bookingCutoffHours'));
  const operatingWindows = parseScheduleWindowRows(formData.get('operatingWindows'));
  const blackoutDates = parseBlackoutDateRows(formData.get('blackoutDates'));
  const capacityMode = parseOptionalText(formData.get('capacityMode')) ?? 'fixed_total';
  const minGuests = parseOptionalInteger(formData.get('minGuests'));
  const maxGuests = parseOptionalInteger(formData.get('maxGuests'));
  const perBookingMax = parseOptionalInteger(formData.get('perBookingMax'));
  const releaseWindowHours = parseOptionalInteger(formData.get('releaseWindowHours'));
  const slotOverrides = parseCapacitySlotOverrides(formData.get('slotOverrides'));
  const logisticsMode = parseOptionalText(formData.get('logisticsMode'));
  const pickupEnabled = logisticsMode
    ? logisticsMode === 'pickup'
    : parseCheckbox(formData.get('pickupOverrideEnabled'));
  const pickupZoneIds = parseTextListValues(formData.getAll('pickupZoneIds'));
  const datePlanIds = parseTextListValues(formData.getAll('datePlanIds'));
  const ageRangeIds = parseTextListValues(formData.getAll('ageRangeIds'));
  const seasonPresetIds = parseTextListValues(formData.getAll('seasonPresetIds'));
  const selectedPickupZones = masterData.pickupZones.filter((zone) =>
    pickupZoneIds.includes(zone.id)
  );
  const selectedDatePlans = masterData.datePlans.filter((plan) => datePlanIds.includes(plan.id));
  const selectedAgeRanges = masterData.ageRanges.filter((ageRange) =>
    ageRangeIds.includes(ageRange.id)
  );
  const selectedSeasonPresets = masterData.seasonPresets.filter((preset) =>
    seasonPresetIds.includes(preset.id)
  );
  const policyCancellationMode =
    parseOptionalText(formData.get('policyCancellationMode')) ?? 'custom';
  const freeCancelHours = parseOptionalInteger(formData.get('policyFreeCancelHours'));
  const partialRefundHours = parseOptionalInteger(formData.get('policyPartialRefundHours'));
  const partialRefundPct = parseOptionalInteger(formData.get('policyPartialRefundPct'));
  const noRefundHours = parseOptionalInteger(formData.get('policyNoRefundHours'));
  const weatherPolicy = parseOptionalText(formData.get('policyWeatherPolicy'));
  const childPolicy = parseOptionalText(formData.get('policyChildPolicy'));
  const accessibilityPolicy = parseOptionalText(formData.get('policyAccessibilityPolicy'));
  const lateArrivalPolicy = parseOptionalText(formData.get('policyLateArrivalPolicy'));
  const idRequirements = parseOptionalText(formData.get('policyIdRequirements'));
  const reschedulePolicy = parseOptionalText(formData.get('policyReschedulePolicy'));
  const privateBookingPolicy = parseOptionalText(formData.get('policyPrivateBookingPolicy'));
  const internalLabel = parseOptionalText(formData.get('internalLabel'));
  const optionType = parseOptionalText(formData.get('optionType'));
  const privateFlag = parseCheckbox(formData.get('privateFlag'));
  const premiumFlag = parseCheckbox(formData.get('premiumFlag'));
  const whoItIsFor = parseOptionalText(formData.get('whoItIsFor'));
  const durationOverride = parseOptionalText(formData.get('durationOverride'));
  const variantLabel = parseOptionalText(formData.get('variantLabel'));
  const differenceFromBase = parseOptionalText(formData.get('differenceFromBase'));
  const merchandisingBadgeOverride = parseOptionalText(formData.get('merchandisingBadgeOverride'));
  const channelPricingOverride = parseOptionalText(formData.get('channelPricingOverride'));
  const guideModeNotes = parseOptionalText(formData.get('guideModeNotes'));
  const channelVisibilityLanguages = normalizeMultilineInput(
    formData.get('channelVisibilityLanguages')
  );
  const availabilityType = parseOptionalText(formData.get('availabilityType'));
  const scheduleTimezone = parseOptionalText(formData.get('scheduleTimezone'));
  const pricingPosture = parseOptionalText(formData.get('pricingPosture'));
  const optionAddonsRaw =
    typeof formData.get('optionAddons') === 'string'
      ? (formData.get('optionAddons') as string).trim()
      : '';
  const addonRows = optionAddonsRaw.startsWith('[')
    ? parseJsonRows<{ label: string; amount: unknown; pricingMode: string; description: string }>(
        formData.get('optionAddons')
      )
        .filter((row) => row.label)
        .map((row, index) => {
          const amount = row.amount !== '' ? Number(row.amount) : 0;
          return {
            id: `addon-${index + 1}`,
            label: row.label,
            amount: Number.isFinite(amount) ? amount : 0,
            pricingMode: row.pricingMode || 'per-person',
            description: row.description || null,
          };
        })
    : parseDelimitedRows(formData.get('optionAddons'), (parts, index) => {
        const [label, amountRaw, pricingModeRaw, description] = parts;
        if (!label) {
          return null;
        }

        const amount = amountRaw ? Number(amountRaw) : 0;

        return {
          id: `addon-${index + 1}`,
          label,
          amount: Number.isFinite(amount) ? amount : 0,
          pricingMode: pricingModeRaw || 'per-person',
          description: description || null,
        };
      });
  const requiredQuestionsRaw =
    typeof formData.get('requiredQuestions') === 'string'
      ? (formData.get('requiredQuestions') as string).trim()
      : '';
  const requiredQuestionRows = requiredQuestionsRaw.startsWith('[')
    ? parseJsonRows<{ question: string; hint: string; questionType?: string }>(
        formData.get('requiredQuestions')
      )
        .filter((row) => row.question)
        .map((row, index) => ({
          id: `required-question-${index + 1}`,
          question: row.question,
          hint: row.hint || null,
          questionType: row.questionType || 'short_text',
          required: true,
        }))
    : parseDelimitedRows(formData.get('requiredQuestions'), (parts, index) => {
        const [question, hint] = parts;
        if (!question) {
          return null;
        }

        return {
          id: `required-question-${index + 1}`,
          question,
          hint: hint || null,
          questionType: 'short_text',
          required: true,
        };
      });
  const conditionalQuestionsRaw =
    typeof formData.get('conditionalQuestions') === 'string'
      ? (formData.get('conditionalQuestions') as string).trim()
      : '';
  const conditionalQuestionRows = conditionalQuestionsRaw.startsWith('[')
    ? parseJsonRows<{ question: string; condition: string }>(formData.get('conditionalQuestions'))
        .filter((row) => row.question)
        .map((row, index) => ({
          id: `conditional-question-${index + 1}`,
          question: row.question,
          condition: row.condition || null,
          required: false,
        }))
    : parseDelimitedRows(formData.get('conditionalQuestions'), (parts, index) => {
        const [question, condition] = parts;
        if (!question) {
          return null;
        }

        return {
          id: `conditional-question-${index + 1}`,
          question,
          condition: condition || null,
          required: false,
        };
      });
  const slotDefinitionsRaw =
    typeof formData.get('slotDefinitions') === 'string'
      ? (formData.get('slotDefinitions') as string).trim()
      : '';
  const slotDefinitionRows = slotDefinitionsRaw.startsWith('[')
    ? parseJsonRows<{
        label: string;
        startTime: string;
        duration: unknown;
        boardingLeadTime: unknown;
        checkinCutoff: unknown;
      }>(formData.get('slotDefinitions'))
        .filter((row) => row.startTime || row.label)
        .map((row, index) => ({
          id: `slot-def-${index + 1}`,
          label: row.label || null,
          startTime: row.startTime || null,
          duration: row.duration !== '' && row.duration !== null ? Number(row.duration) : null,
          boardingLeadTime:
            row.boardingLeadTime !== '' && row.boardingLeadTime !== null
              ? Number(row.boardingLeadTime)
              : null,
          checkinCutoff:
            row.checkinCutoff !== '' && row.checkinCutoff !== null
              ? Number(row.checkinCutoff)
              : null,
        }))
    : [];
  const derivedTimeSlots = slotDefinitionRows
    .map((s) => s.startTime)
    .filter((t): t is string => Boolean(t));
  const languageModesRaw =
    typeof formData.get('languageModes') === 'string'
      ? (formData.get('languageModes') as string).trim()
      : '';
  const parsedLanguageModes = languageModesRaw.startsWith('[')
    ? parseJsonRows<{
        language: string;
        inPerson: unknown;
        audio: unknown;
        written: unknown;
      }>(formData.get('languageModes'))
        .filter((row) => row.language)
        .map((row) => ({
          language: row.language,
          inPerson: row.inPerson === true || row.inPerson === 'true',
          audio: row.audio === true || row.audio === 'true',
          written: row.written === true || row.written === 'true',
        }))
    : null;
  const ctaCopy = parseOptionalText(formData.get('ctaCopy'));
  const manualSoldOutOverride = parseCheckbox(formData.get('manualSoldOutOverride'));
  const stockWarningThreshold = parseOptionalInteger(formData.get('stockWarningThreshold'));
  const releaseNotes = parseOptionalText(formData.get('releaseNotes'));
  const ageRestrictionOverride = parseOptionalText(formData.get('ageRestrictionOverride'));
  const importantNoteOverride = parseOptionalText(formData.get('importantNoteOverride'));
  const hasRecurrenceDetails =
    recurrenceFrequency !== 'manual' ||
    recurrenceInterval !== null ||
    recurrenceDaysOfWeek.length > 0 ||
    recurrenceStartDate !== null ||
    recurrenceEndDate !== null ||
    bookingCutoffHours !== null;
  const hasScheduleRules =
    parseOptionalText(formData.get('scheduleTimezone')) !== null ||
    hasRecurrenceDetails ||
    operatingWindows.length > 0 ||
    blackoutDates.length > 0;
  const hasCapacityRules =
    capacityMode !== null ||
    minGuests !== null ||
    maxGuests !== null ||
    perBookingMax !== null ||
    releaseWindowHours !== null ||
    slotOverrides.length > 0;
  const hasPolicyOverrides =
    policyCancellationMode !== 'custom' ||
    freeCancelHours !== null ||
    partialRefundHours !== null ||
    partialRefundPct !== null ||
    noRefundHours !== null ||
    weatherPolicy !== null ||
    childPolicy !== null ||
    accessibilityPolicy !== null ||
    lateArrivalPolicy !== null ||
    idRequirements !== null ||
    reschedulePolicy !== null ||
    privateBookingPolicy !== null;

  return {
    tourId: formData.get('tourId'),
    title: formData.get('title'),
    description: formData.get('description'),
    status: formData.get('status'),
    price: formData.get('price'),
    childPrice: parseOptionalNumber(formData.get('childPrice')),
    infantPrice: parseOptionalNumber(formData.get('infantPrice')),
    originalPrice: parseOptionalNumber(formData.get('originalPrice')),
    discountPct: parseOptionalInteger(formData.get('discountPct')),
    pricingType: formData.get('pricingType'),
    isDefault: parseCheckbox(formData.get('isDefault')),
    isPopular: parseCheckbox(formData.get('isPopular')),
    reserveNowPay: parseCheckbox(formData.get('reserveNowPay')),
    sortOrder: parseOptionalInteger(formData.get('sortOrder')),
    greetingLang: parseOptionalText(formData.get('greetingLang')),
    meetingPoint: formData.get('meetingPoint'),
    cancellationHrs: parseOptionalNumber(formData.get('cancellationHrs')),
    languages: normalizeMultilineInput(formData.get('languages')),
    timeSlots:
      derivedTimeSlots.length > 0
        ? derivedTimeSlots
        : normalizeMultilineInput(formData.get('timeSlots')),
    summaryBullets: normalizeMultilineInput(formData.get('summaryBullets')),
    availabilityNote: parseOptionalText(formData.get('availabilityNote')),
    meetingOverride:
      logisticsMode === 'meeting-point' ||
      meetingOverrideAddress ||
      meetingOverrideLabel ||
      meetingOverrideInstructions ||
      meetingOverrideLat !== null ||
      meetingOverrideLng !== null ||
      pickupEnabled ||
      pickupZoneIds.length > 0
        ? {
            label: meetingOverrideLabel,
            address: meetingOverrideAddress,
            instructions: meetingOverrideInstructions,
            lat: meetingOverrideLat,
            lng: meetingOverrideLng,
            mapUrl: parseOptionalText(formData.get('meetingOverrideMapUrl')),
            pickupOverrideEnabled: pickupEnabled,
          }
        : null,
    pricingTiers: parsePricingTierRows(formData.get('pricingTiers')),
    scheduleRules: hasScheduleRules
      ? {
          timezone: scheduleTimezone,
          recurrence: hasRecurrenceDetails
            ? {
                frequency: recurrenceFrequency,
                interval: recurrenceInterval,
                daysOfWeek: recurrenceDaysOfWeek,
                startDate: recurrenceStartDate,
                endDate: recurrenceEndDate,
                bookingCutoffHours,
              }
            : null,
          operatingWindows,
          blackoutDates,
        }
      : null,
    capacityRules: hasCapacityRules
      ? {
          mode: capacityMode,
          minGuests,
          maxGuests,
          perBookingMax,
          releaseWindowHours,
          slotOverrides,
        }
      : null,
    policyOverrides: hasPolicyOverrides
      ? {
          cancellationMode: policyCancellationMode,
          freeCancelHours,
          partialRefundHours,
          partialRefundPct,
          noRefundHours,
          weatherPolicy,
          childPolicy,
          accessibilityPolicy,
          lateArrivalPolicy,
          idRequirements,
          reschedulePolicy,
          privateBookingPolicy,
        }
      : null,
    optionContent: {
      identity: {
        internalLabel,
        optionType,
        isPrivate: privateFlag,
        isPremium: premiumFlag,
      },
      merchandising: {
        whoItIsFor,
        durationOverride,
        variantLabel,
        differenceFromBase,
        badgeOverride: merchandisingBadgeOverride,
        ctaCopy,
      },
      pricing: {
        channelPricingOverride,
      },
      operations: {
        availabilityType,
        pricingPosture,
        timezone: scheduleTimezone,
        logisticsMode: logisticsMode ?? undefined,
        pickupZoneIds,
        pickupZones: selectedPickupZones,
        datePlanIds,
        datePlans: selectedDatePlans,
        ageRangeIds,
        ageRanges: selectedAgeRanges,
        seasonPresetIds,
        seasonPresets: selectedSeasonPresets,
        slotDefinitions: slotDefinitionRows.length > 0 ? slotDefinitionRows : undefined,
      },
      guestExperience: {
        guideModeNotes,
        channelVisibilityLanguages,
        addons: addonRows,
        requiredQuestions: requiredQuestionRows,
        conditionalQuestions: conditionalQuestionRows,
        languageModes: parsedLanguageModes ?? undefined,
      },
      release: {
        manualSoldOutOverride,
        stockWarningThreshold,
        releaseNotes,
      },
      policy: {
        ageRestrictionOverride,
        importantNoteOverride,
      },
    },
  };
}

function revalidateCatalogPaths(tourId?: string | null, optionId?: string | null) {
  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/tours');
  revalidatePath('/tours/new');
  revalidatePath('/homepage');
  revalidatePath('/media');
  revalidatePath('/bookings');
  revalidatePath('/reporting');
  revalidatePath('/users-access');
  revalidatePath('/reviews');
  revalidatePath('/settings');

  if (tourId) {
    revalidatePath(`/tours/${tourId}`);
    revalidatePath(`/tours/${tourId}/preview`);
    if (optionId) {
      revalidatePath(`/tours/${tourId}`);
    }
  }
}

type TourOptionDefaultRecord = {
  id: string;
  isDefault?: boolean | null;
  status?: string | null;
};

function isActiveOptionStatus(status: string | null | undefined) {
  return (status ?? '').toLowerCase() !== 'inactive';
}

async function listTourOptionDefaults(tourId: string) {
  return fetchAdminGateway<TourOptionDefaultRecord[]>(`/api/admin/tours/${tourId}/options`);
}

async function demoteOtherDefaultOptions(tourId: string, keepOptionId: string) {
  const options = await listTourOptionDefaults(tourId);
  const optionsToDemote = options.filter(
    (option) =>
      option.id !== keepOptionId && Boolean(option.isDefault) && isActiveOptionStatus(option.status)
  );

  if (!optionsToDemote.length) {
    return;
  }

  await Promise.all(
    optionsToDemote.map((option) =>
      fetchAdminGateway(`/api/admin/tours/${tourId}/options/${option.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isDefault: false }),
      })
    )
  );
}

async function ensureTourHasInitialOption(tourId: string, tourTitle: string) {
  const existingOptions = await listTourOptionDefaults(tourId);
  if (existingOptions.length > 0) {
    return existingOptions[0].id;
  }

  const firstOptionTitle =
    tourTitle.trim().length > 0 ? `${tourTitle.trim()} - Standard` : 'Standard option';
  const created = await fetchAdminGateway<{ id: string }>(`/api/admin/tours/${tourId}/options`, {
    method: 'POST',
    body: JSON.stringify({
      title: firstOptionTitle,
      description: null,
      status: 'draft',
      price: 0,
      childPrice: null,
      originalPrice: null,
      discountPct: null,
      pricingType: 'PER_PERSON',
      isDefault: false,
      isPopular: false,
      reserveNowPay: true,
      sortOrder: 0,
      greetingLang: null,
      meetingPoint: null,
      cancellationHrs: null,
      languages: [],
      timeSlots: [],
      summaryBullets: [],
      availabilityNote: null,
      meetingOverride: null,
      pricingTiers: [],
      scheduleRules: null,
      capacityRules: null,
      policyOverrides: null,
      optionContent: null,
    }),
  });

  return created.id;
}

export async function createTourStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireToursSurfaceAccess();
  const parsed = superAdminTourStudioCreateSchema.safeParse(buildTourPayload(formData));

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Tour form validation failed.',
    };
  }

  let createdTourId: string | null = null;

  try {
    const createRedirectIntent =
      typeof formData.get('createRedirectIntent') === 'string'
        ? String(formData.get('createRedirectIntent')).trim().toLowerCase()
        : '';

    const created = await fetchAdminGateway<{ id: string }>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify({
        title: parsed.data.title,
        status: parsed.data.status,
        subtitle: parsed.data.subtitle || null,
        slug: parsed.data.slug || undefined,
        durationText: parsed.data.durationText || null,
        durationHours: parsed.data.durationHours,
        mainImage: parsed.data.mainImage || null,
        gallery: parsed.data.gallery,
        badge: parsed.data.badge || null,
        customTag: parsed.data.customTag || null,
        videoUrl: parsed.data.videoUrl || null,
        verticalVideo: parsed.data.verticalVideo || null,
        description: parsed.data.description || null,
        highlights: parsed.data.highlights,
        includes: parsed.data.includes,
        excludes: parsed.data.excludes,
        importantInfo: parsed.data.importantInfo,
        isFeatured: parsed.data.isFeatured,
        isGroupPackage: parsed.data.isGroupPackage,
        comboDiscount: parsed.data.comboDiscount,
        categoryId: parsed.data.categoryId || null,
        destinationId: parsed.data.destinationId || null,
        locationId: parsed.data.locationId || null,
        itinerary: parsed.data.itinerary,
        tourContent: parsed.data.tourContent,
        startDate: parsed.data.startDate || null,
        endDate: parsed.data.endDate || null,
      }),
    });
    createdTourId = created.id;
    const initialOptionId = await ensureTourHasInitialOption(created.id, parsed.data.title);

    revalidateCatalogPaths(created.id, initialOptionId);
    if (createRedirectIntent === 'wizard') {
      redirect(`/tours/${created.id}?onboarding=1&step=option&optionId=${initialOptionId}`);
    }
    redirect(`/tours/${created.id}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (createdTourId) {
      await fetchAdminGateway(`/api/admin/tours/${createdTourId}`, {
        method: 'DELETE',
      }).catch(() => undefined);
      revalidateCatalogPaths(createdTourId);
    }
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The new tour could not be created right now.',
    };
  }
}

export async function updateTourStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireToursSurfaceAccess();
  const parsed = superAdminTourStudioUpdateSchema.safeParse({
    tourId: formData.get('tourId'),
    ...buildTourPayload(formData),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Tour form validation failed.',
    };
  }

  try {
    await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: parsed.data.title,
        slug: parsed.data.slug || null,
        subtitle: parsed.data.subtitle || null,
        status: parsed.data.status,
        durationText: parsed.data.durationText || null,
        durationHours: parsed.data.durationHours,
        mainImage: parsed.data.mainImage || null,
        gallery: parsed.data.gallery,
        badge: parsed.data.badge || null,
        customTag: parsed.data.customTag || null,
        videoUrl: parsed.data.videoUrl || null,
        verticalVideo: parsed.data.verticalVideo || null,
        isFeatured: parsed.data.isFeatured,
        isGroupPackage: parsed.data.isGroupPackage,
        comboDiscount: parsed.data.comboDiscount,
        categoryId: parsed.data.categoryId || null,
        destinationId: parsed.data.destinationId || null,
        locationId: parsed.data.locationId || null,
        description: parsed.data.description || null,
        highlights: parsed.data.highlights,
        includes: parsed.data.includes,
        excludes: parsed.data.excludes,
        importantInfo: parsed.data.importantInfo,
        itinerary: parsed.data.itinerary,
        tourContent: parsed.data.tourContent,
        startDate: parsed.data.startDate || null,
        endDate: parsed.data.endDate || null,
      }),
    });

    revalidateCatalogPaths(parsed.data.tourId);

    return {
      status: 'success',
      message: 'Tour studio changes saved to the shared admin gateway.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The tour update could not be saved right now.',
    };
  }
}

export async function createOptionStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireToursSurfaceAccess();
  const createMode =
    typeof formData.get('createMode') === 'string' ? String(formData.get('createMode')) : null;
  const payload = await buildOptionPayload(formData);
  const parsed = superAdminOptionStudioCreateSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Option form validation failed.',
    };
  }

  try {
    const existingOptions = await listTourOptionDefaults(parsed.data.tourId);
    const hasExistingDefault = existingOptions.some(
      (option) => Boolean(option.isDefault) && isActiveOptionStatus(option.status)
    );
    if (parsed.data.isDefault && hasExistingDefault) {
      return {
        status: 'error',
        message:
          'Only one default option is allowed. Clear the current default before saving another default option.',
      };
    }

    const effectiveIsDefault = parsed.data.isDefault;
    const created = await fetchAdminGateway<{ id: string }>(
      `/api/admin/tours/${parsed.data.tourId}/options`,
      {
        method: 'POST',
        body: JSON.stringify({
          title: parsed.data.title,
          description: parsed.data.description || null,
          status: parsed.data.status,
          price: parsed.data.price,
          childPrice: parsed.data.childPrice,
          infantPrice: parsed.data.infantPrice,
          originalPrice: parsed.data.originalPrice,
          discountPct: parsed.data.discountPct,
          pricingType: parsed.data.pricingType,
          isDefault: effectiveIsDefault,
          isPopular: parsed.data.isPopular,
          reserveNowPay: parsed.data.reserveNowPay,
          sortOrder: parsed.data.sortOrder,
          greetingLang: parsed.data.greetingLang,
          meetingPoint: parsed.data.meetingPoint || null,
          cancellationHrs: parsed.data.cancellationHrs,
          languages: parsed.data.languages,
          timeSlots: parsed.data.timeSlots,
          summaryBullets: parsed.data.summaryBullets,
          availabilityNote: parsed.data.availabilityNote || null,
          meetingOverride: parsed.data.meetingOverride,
          pricingTiers: parsed.data.pricingTiers,
          scheduleRules: parsed.data.scheduleRules,
          capacityRules: parsed.data.capacityRules,
          policyOverrides: parsed.data.policyOverrides,
          optionContent: parsed.data.optionContent,
        }),
      }
    );

    if (effectiveIsDefault) {
      await demoteOtherDefaultOptions(parsed.data.tourId, created.id);
    }

    revalidateCatalogPaths(parsed.data.tourId, created.id);
    if (createMode === 'drawer') {
      return {
        status: 'success',
        message: 'Option created and synced to Tour Studio.',
        entityId: created.id,
      };
    }

    redirect(`/tours/${parsed.data.tourId}?section=options&optionId=${created.id}`);
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The option could not be created right now.',
    };
  }
}

export async function updateOptionStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireToursSurfaceAccess();
  const optionPayload = await buildOptionPayload(formData);
  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    optionId: formData.get('optionId'),
    ...optionPayload,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Option form validation failed.',
    };
  }

  try {
    const existingOptions = await listTourOptionDefaults(parsed.data.tourId);
    const hasAnotherDefault = existingOptions.some(
      (option) =>
        option.id !== parsed.data.optionId &&
        Boolean(option.isDefault) &&
        isActiveOptionStatus(option.status)
    );
    if (parsed.data.isDefault && hasAnotherDefault) {
      return {
        status: 'error',
        message:
          'Only one default option is allowed. Clear the current default before saving another default option.',
      };
    }
    const effectiveIsDefault = parsed.data.isDefault;

    await fetchAdminGateway(
      `/api/admin/tours/${parsed.data.tourId}/options/${parsed.data.optionId}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          title: parsed.data.title,
          description: parsed.data.description || null,
          status: parsed.data.status,
          price: parsed.data.price,
          childPrice: parsed.data.childPrice,
          infantPrice: parsed.data.infantPrice,
          originalPrice: parsed.data.originalPrice,
          discountPct: parsed.data.discountPct,
          pricingType: parsed.data.pricingType,
          isDefault: effectiveIsDefault,
          isPopular: parsed.data.isPopular,
          reserveNowPay: parsed.data.reserveNowPay,
          sortOrder: parsed.data.sortOrder,
          greetingLang: parsed.data.greetingLang,
          meetingPoint: parsed.data.meetingPoint || null,
          cancellationHrs: parsed.data.cancellationHrs,
          languages: parsed.data.languages,
          timeSlots: parsed.data.timeSlots,
          summaryBullets: parsed.data.summaryBullets,
          availabilityNote: parsed.data.availabilityNote || null,
          meetingOverride: parsed.data.meetingOverride,
          pricingTiers: parsed.data.pricingTiers,
          scheduleRules: parsed.data.scheduleRules,
          capacityRules: parsed.data.capacityRules,
          policyOverrides: parsed.data.policyOverrides,
          optionContent: parsed.data.optionContent,
        }),
      }
    );

    if (effectiveIsDefault) {
      await demoteOtherDefaultOptions(parsed.data.tourId, parsed.data.optionId);
    }

    revalidateCatalogPaths(parsed.data.tourId, parsed.data.optionId);

    return {
      status: 'success',
      message: 'Option changes saved to the shared admin gateway.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The option update could not be saved right now.',
    };
  }
}

function statusForTourQuickAction(action: 'archive' | 'unarchive' | 'mark-draft' | 'mark-active') {
  return action === 'archive'
    ? 'inactive'
    : action === 'unarchive' || action === 'mark-active'
      ? 'active'
      : 'draft';
}

export async function updateTourQuickAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const parsed = superAdminTourQuickActionSchema.safeParse({
    tourId: formData.get('tourId'),
    action: formData.get('action'),
  });

  if (!parsed.success) {
    return;
  }

  if (parsed.data.action === 'duplicate') {
    const detail = await fetchAdminGateway<Record<string, unknown>>(
      `/api/admin/tours/${parsed.data.tourId}`
    );
    const clonedTitle = typeof detail.title === 'string' ? `${detail.title} (Copy)` : 'Copied tour';

    const created = await fetchAdminGateway<{ id: string }>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify({
        ...detail,
        title: clonedTitle,
        slug: undefined,
        status: 'draft',
        isFeatured: false,
      }),
    });

    revalidateCatalogPaths(created.id);
    redirect(`/tours/${created.id}`);
  }

  await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: statusForTourQuickAction(parsed.data.action) }),
  });

  revalidateCatalogPaths(parsed.data.tourId);
}

export async function updateTourInlineFieldAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const tourId = formData.get('tourId');
  const field = formData.get('field');
  const value = formData.get('value');

  if (typeof tourId !== 'string' || !tourId.trim() || typeof field !== 'string' || !field.trim()) {
    return;
  }

  const allowedFields = ['status', 'visibility', 'badge'];
  if (!allowedFields.includes(field)) {
    return;
  }

  const payload: Record<string, string | null> = {};

  if (field === 'status') {
    const statusMap: Record<string, string> = {
      published: 'active',
      validated: 'active',
      draft: 'draft',
      'qa-blocked': 'draft',
      hidden: 'inactive',
    };
    payload.status = typeof value === 'string' ? (statusMap[value] ?? value) : null;
  } else if (field === 'visibility') {
    const visToStatus: Record<string, string> = {
      visible: 'active',
      limited: 'active',
      hidden: 'inactive',
    };
    payload.status = typeof value === 'string' ? (visToStatus[value] ?? 'active') : 'inactive';
  } else if (field === 'badge') {
    payload.badge = typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  }

  await fetchAdminGateway(`/api/admin/tours/${tourId.trim()}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

  revalidateCatalogPaths(tourId.trim());
}

export async function updateToursBatchAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const actionValue = formData.get('action');
  const selectedTourIds = formData
    .getAll('tourId')
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean);

  if (
    typeof actionValue !== 'string' ||
    !['archive', 'unarchive', 'mark-draft', 'mark-active'].includes(actionValue) ||
    !selectedTourIds.length
  ) {
    return;
  }

  const action = actionValue as 'archive' | 'unarchive' | 'mark-draft' | 'mark-active';
  const nextStatus = statusForTourQuickAction(action);

  await Promise.all(
    selectedTourIds.map((tourId) =>
      fetchAdminGateway(`/api/admin/tours/${tourId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      })
    )
  );

  for (const tourId of selectedTourIds) {
    revalidateCatalogPaths(tourId);
  }
}

export async function updateTourReleaseAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const parsed = superAdminTourReleaseActionSchema.safeParse({
    tourId: formData.get('tourId'),
    action: formData.get('action'),
    changeNote: formData.get('changeNote'),
    scheduledFor: formData.get('scheduledFor'),
  });

  if (!parsed.success) {
    return;
  }

  if (parsed.data.action === 'publish') {
    const studio = await getSuperAdminTourStudio(parsed.data.tourId);
    if (!studio) {
      redirect(
        `/tours/${parsed.data.tourId}?actionStatus=error&actionMessage=${encodeURIComponent(
          'Publish validation failed because this tour could not be loaded.'
        )}`
      );
    }

    if (studio.publishReadiness.blockers.length > 0) {
      const summarizedBlockers = studio.publishReadiness.blockers
        .slice(0, 2)
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .join(' ');
      const remaining =
        studio.publishReadiness.blockers.length > 2
          ? ` (+${studio.publishReadiness.blockers.length - 2} more)`
          : '';
      const message = summarizedBlockers
        ? `Publish blocked. Resolve readiness blockers first: ${summarizedBlockers}${remaining}`
        : 'Publish blocked. Resolve readiness blockers first.';

      redirect(
        `/tours/${parsed.data.tourId}?actionStatus=error&actionMessage=${encodeURIComponent(message)}`
      );
    }
  }

  try {
    const response = await fetchAdminGateway<{ message?: string }>(
      `/api/admin/tours/${parsed.data.tourId}/release`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: parsed.data.action,
          changeNote: parsed.data.changeNote || null,
          scheduledFor: parsed.data.scheduledFor || null,
        }),
      }
    );

    revalidateCatalogPaths(parsed.data.tourId);
    redirect(
      `/tours/${parsed.data.tourId}?actionStatus=success&actionMessage=${encodeURIComponent(
        response.message ?? 'Action completed successfully.'
      )}`
    );
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message =
      error instanceof AdminGatewayError
        ? error.message
        : 'The action could not be completed right now.';

    redirect(
      `/tours/${parsed.data.tourId}?actionStatus=error&actionMessage=${encodeURIComponent(message)}`
    );
  }
}

export async function applyCatalogVersionAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const versionId = formData.get('versionId');
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');
  const changeNote = formData.get('changeNote');

  if (typeof versionId !== 'string' || versionId.trim().length === 0) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/versions/${versionId}/apply`, {
    method: 'POST',
    body: JSON.stringify({
      changeNote:
        typeof changeNote === 'string' && changeNote.trim().length > 0 ? changeNote.trim() : null,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim().length > 0 ? tourId : null,
    typeof optionId === 'string' && optionId.trim().length > 0 ? optionId : null
  );
}

export async function processScheduledCatalogReleasesAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const rawLimit = formData.get('limit');
  const limit =
    typeof rawLimit === 'string' && rawLimit.trim().length > 0 ? Number(rawLimit) : undefined;
  const normalizedLimit = Number.isFinite(limit) ? Math.min(100, Math.max(1, Number(limit))) : 25;

  await fetchAdminGateway(`/api/admin/process-catalog-releases?limit=${normalizedLimit}`, {
    method: 'POST',
  });

  revalidateCatalogPaths();
}

export async function batchApproveCatalogVersionsAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const versionIds = formData
    .getAll('versionId')
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
  const changeNoteRaw = formData.get('changeNote');
  const changeNote =
    typeof changeNoteRaw === 'string' && changeNoteRaw.trim().length > 0
      ? changeNoteRaw.trim()
      : null;

  if (!versionIds.length) {
    return;
  }

  await fetchAdminGateway('/api/admin/catalog/releases/batch-approve', {
    method: 'POST',
    body: JSON.stringify({ versionIds, changeNote }),
  });

  revalidateCatalogPaths();
}

function parseJsonAttributes(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function createChannelMappingAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const entityType = formData.get('entityType');
  const entityId = formData.get('entityId');
  const parentEntityId = formData.get('parentEntityId');
  const channelCode = formData.get('channelCode');
  const externalRef = formData.get('externalRef');
  const mappingStatus = formData.get('mappingStatus');
  const readiness = formData.get('readiness');
  const notes = formData.get('notes');
  const attributes = parseJsonAttributes(formData.get('attributes'));
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (
    typeof entityType !== 'string' ||
    typeof entityId !== 'string' ||
    typeof channelCode !== 'string' ||
    typeof externalRef !== 'string' ||
    !entityType.trim() ||
    !entityId.trim() ||
    !channelCode.trim() ||
    !externalRef.trim()
  ) {
    return;
  }

  await fetchAdminGateway('/api/admin/catalog/channel-mappings', {
    method: 'POST',
    body: JSON.stringify({
      entityType: entityType.trim(),
      entityId: entityId.trim(),
      parentEntityId:
        typeof parentEntityId === 'string' && parentEntityId.trim() ? parentEntityId.trim() : null,
      channelCode: channelCode.trim(),
      externalRef: externalRef.trim(),
      mappingStatus:
        typeof mappingStatus === 'string' && mappingStatus.trim()
          ? mappingStatus.trim()
          : 'pending',
      readiness: typeof readiness === 'string' && readiness.trim() ? readiness.trim() : 'watch',
      notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
      attributes,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

export async function updateChannelMappingAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const mappingId = formData.get('mappingId');
  const channelCode = formData.get('channelCode');
  const externalRef = formData.get('externalRef');
  const mappingStatus = formData.get('mappingStatus');
  const readiness = formData.get('readiness');
  const notes = formData.get('notes');
  const attributes = parseJsonAttributes(formData.get('attributes'));
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (typeof mappingId !== 'string' || !mappingId.trim()) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/channel-mappings/${mappingId.trim()}`, {
    method: 'PATCH',
    body: JSON.stringify({
      channelCode:
        typeof channelCode === 'string' && channelCode.trim() ? channelCode.trim() : undefined,
      externalRef:
        typeof externalRef === 'string' && externalRef.trim() ? externalRef.trim() : undefined,
      mappingStatus:
        typeof mappingStatus === 'string' && mappingStatus.trim()
          ? mappingStatus.trim()
          : undefined,
      readiness: typeof readiness === 'string' && readiness.trim() ? readiness.trim() : undefined,
      notes: typeof notes === 'string' ? notes : undefined,
      attributes,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

export async function deleteChannelMappingAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const mappingId = formData.get('mappingId');
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (typeof mappingId !== 'string' || !mappingId.trim()) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/channel-mappings/${mappingId.trim()}`, {
    method: 'DELETE',
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

// ─── Option quick actions (drawer) ───────────────────────────────────────────

interface OptionActionResult {
  success: boolean;
  message: string;
  newOptionId?: string;
}

export async function duplicateOptionAction(
  tourId: string,
  optionId: string
): Promise<OptionActionResult> {
  await requireToursSurfaceAccess();
  try {
    const option = await fetchAdminGateway<Record<string, unknown>>(
      `/api/admin/tours/${tourId}/options/${optionId}`
    );

    const clonedTitle =
      typeof option.title === 'string' && option.title.trim().length > 0
        ? `Copy of ${option.title.trim()}`
        : 'Copied option';

    const created = await fetchAdminGateway<{ id: string }>(`/api/admin/tours/${tourId}/options`, {
      method: 'POST',
      body: JSON.stringify({
        ...option,
        id: undefined,
        title: clonedTitle,
        isDefault: false,
        status: 'draft',
      }),
    });

    revalidateCatalogPaths(tourId, created.id);
    return { success: true, message: `Duplicated as "${clonedTitle}".`, newOptionId: created.id };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Option could not be duplicated right now.',
    };
  }
}

export async function setOptionDefaultAction(
  tourId: string,
  optionId: string
): Promise<OptionActionResult> {
  await requireToursSurfaceAccess();
  try {
    await fetchAdminGateway(`/api/admin/tours/${tourId}/options/${optionId}`, {
      method: 'PUT',
      body: JSON.stringify({ isDefault: true }),
    });

    await demoteOtherDefaultOptions(tourId, optionId);
    revalidateCatalogPaths(tourId, optionId);
    return { success: true, message: 'Default option updated.' };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Could not update default option right now.',
    };
  }
}

export async function archiveOptionAction(
  tourId: string,
  optionId: string
): Promise<OptionActionResult> {
  await requireToursSurfaceAccess();
  try {
    await fetchAdminGateway(`/api/admin/tours/${tourId}/options/${optionId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'inactive' }),
    });

    revalidateCatalogPaths(tourId, optionId);
    return { success: true, message: 'Option archived.' };
  } catch (error) {
    return {
      success: false,
      message: error instanceof AdminGatewayError ? error.message : 'Option could not be archived.',
    };
  }
}

export async function updateCatalogQaIssueAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const issueId = formData.get('issueId');
  const status = formData.get('status');
  const resolutionNote = formData.get('resolutionNote');

  if (
    typeof issueId !== 'string' ||
    !issueId.trim() ||
    typeof status !== 'string' ||
    !status.trim()
  ) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/qa-issues/${issueId.trim()}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: status.trim(),
      resolutionNote:
        typeof resolutionNote === 'string' && resolutionNote.trim().length > 0
          ? resolutionNote.trim()
          : null,
    }),
  });

  revalidateCatalogPaths();
}

// ─── Availability bulk operations ────────────────────────────────────────────

interface AvailabilityActionResult {
  success: boolean;
  message: string;
}

export async function bulkBlockDatesAction(
  tourId: string,
  optionIds: string[],
  startDate: string,
  endDate: string,
  reason: string
): Promise<AvailabilityActionResult> {
  await requireToursSurfaceAccess();

  if (!tourId || optionIds.length === 0 || !startDate || !endDate) {
    return { success: false, message: 'Missing required fields.' };
  }

  try {
    await Promise.all(
      optionIds.map(async (optionId) => {
        const option = await fetchAdminGateway<Record<string, unknown>>(
          `/api/admin/tours/${tourId}/options/${optionId}`
        );

        const existingRules =
          option.scheduleRules && typeof option.scheduleRules === 'object'
            ? (option.scheduleRules as Record<string, unknown>)
            : {};
        const existingBlackouts = Array.isArray(existingRules.blackoutDates)
          ? (existingRules.blackoutDates as Array<Record<string, unknown>>)
          : [];

        const updatedBlackouts = [
          ...existingBlackouts,
          { startDate, endDate: endDate || null, reason: reason || null, scope: 'this-option' },
        ];

        await fetchAdminGateway(`/api/admin/tours/${tourId}/options/${optionId}`, {
          method: 'PUT',
          body: JSON.stringify({
            scheduleRules: { ...existingRules, blackoutDates: updatedBlackouts },
          }),
        });
      })
    );

    revalidateCatalogPaths(tourId);
    return {
      success: true,
      message: `Blocked ${startDate} – ${endDate} for ${optionIds.length} option(s).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError ? error.message : 'Could not block dates right now.',
    };
  }
}

export async function bulkUnblockDatesAction(
  tourId: string,
  optionIds: string[],
  startDate: string,
  endDate: string
): Promise<AvailabilityActionResult> {
  await requireToursSurfaceAccess();

  if (!tourId || optionIds.length === 0 || !startDate || !endDate) {
    return { success: false, message: 'Missing required fields.' };
  }

  try {
    await Promise.all(
      optionIds.map(async (optionId) => {
        const option = await fetchAdminGateway<Record<string, unknown>>(
          `/api/admin/tours/${tourId}/options/${optionId}`
        );

        const existingRules =
          option.scheduleRules && typeof option.scheduleRules === 'object'
            ? (option.scheduleRules as Record<string, unknown>)
            : {};
        const existingBlackouts = Array.isArray(existingRules.blackoutDates)
          ? (existingRules.blackoutDates as Array<Record<string, unknown>>)
          : [];

        const updatedBlackouts = existingBlackouts.filter((b) => {
          const bStart = typeof b.startDate === 'string' ? b.startDate : '';
          const bEnd = typeof b.endDate === 'string' ? b.endDate : '';
          return !(bStart >= startDate && (bEnd <= endDate || !bEnd));
        });

        await fetchAdminGateway(`/api/admin/tours/${tourId}/options/${optionId}`, {
          method: 'PUT',
          body: JSON.stringify({
            scheduleRules: { ...existingRules, blackoutDates: updatedBlackouts },
          }),
        });
      })
    );

    revalidateCatalogPaths(tourId);
    return {
      success: true,
      message: `Unblocked ${startDate} – ${endDate} for ${optionIds.length} option(s).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError ? error.message : 'Could not unblock dates right now.',
    };
  }
}

export async function bulkAdjustCapacityAction(
  tourId: string,
  optionIds: string[],
  mode: string,
  maxGuests: number
): Promise<AvailabilityActionResult> {
  await requireToursSurfaceAccess();

  if (!tourId || optionIds.length === 0 || maxGuests < 1) {
    return { success: false, message: 'Missing required fields.' };
  }

  try {
    await Promise.all(
      optionIds.map(async (optionId) => {
        const option = await fetchAdminGateway<Record<string, unknown>>(
          `/api/admin/tours/${tourId}/options/${optionId}`
        );

        const existingCapacity =
          option.capacityRules && typeof option.capacityRules === 'object'
            ? (option.capacityRules as Record<string, unknown>)
            : {};

        await fetchAdminGateway(`/api/admin/tours/${tourId}/options/${optionId}`, {
          method: 'PUT',
          body: JSON.stringify({
            capacityRules: { ...existingCapacity, mode, maxGuests },
          }),
        });
      })
    );

    revalidateCatalogPaths(tourId);
    return {
      success: true,
      message: `Capacity updated to ${mode} / max ${maxGuests} for ${optionIds.length} option(s).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError ? error.message : 'Could not adjust capacity right now.',
    };
  }
}

export async function cloneScheduleAction(
  tourId: string,
  sourceOptionId: string,
  targetOptionIds: string[]
): Promise<AvailabilityActionResult> {
  await requireToursSurfaceAccess();

  if (!tourId || !sourceOptionId || targetOptionIds.length === 0) {
    return { success: false, message: 'Missing required fields.' };
  }

  try {
    const source = await fetchAdminGateway<Record<string, unknown>>(
      `/api/admin/tours/${tourId}/options/${sourceOptionId}`
    );

    const scheduleRules = source.scheduleRules ?? null;
    const capacityRules = source.capacityRules ?? null;

    await Promise.all(
      targetOptionIds.map((targetId) =>
        fetchAdminGateway(`/api/admin/tours/${tourId}/options/${targetId}`, {
          method: 'PUT',
          body: JSON.stringify({ scheduleRules, capacityRules }),
        })
      )
    );

    revalidateCatalogPaths(tourId);
    return {
      success: true,
      message: `Schedule cloned to ${targetOptionIds.length} option(s).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminGatewayError ? error.message : 'Could not clone schedule right now.',
    };
  }
}
