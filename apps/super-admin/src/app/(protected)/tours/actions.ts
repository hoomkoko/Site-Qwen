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
import { isSellableTourOptionStatus } from '@sealand/catalog-types';
import { revalidatePath } from 'next/cache';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { redirect } from 'next/navigation';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { normalizeWeekdayCode, normalizeWeekdayCodes } from '@/lib/availability-rule-engine';
import {
  FAQ_ROW_KEYS,
  ITINERARY_ROW_KEYS,
  recoverSerializedRepeaterRow,
} from '@/lib/inline-repeater-row-recovery';
import { buildMeetingAddressPayload } from '@/lib/option-logistics-serialization';
import {
  SYSTEM_HOTEL_ADDRESS_QUESTION,
  SYSTEM_HOTEL_NAME_QUESTION,
} from '@/lib/operational-master-data';
import {
  getOptionTravelerCategory,
  type OptionTravelerCategoryId,
} from '@/lib/option-traveler-categories';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

export interface StudioMutationState {
  status: 'idle' | 'success' | 'error';
  message: string;
  entityId?: string;
  redirectTo?: string;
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

function parseOptionalText(value: unknown) {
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

function parseFaqEntries(value: FormDataEntryValue | null) {
  const jsonRows = parseJsonRows<{ question?: unknown; answer?: unknown }>(value);
  if (jsonRows.length > 0) {
    return jsonRows
      .map((row) => {
        const recovered = recoverSerializedRepeaterRow(row, 'question', FAQ_ROW_KEYS);

        return {
          question: parseOptionalText(recovered.question),
          answer: parseOptionalText(recovered.answer),
        };
      })
      .filter((row): row is { question: string; answer: string } =>
        Boolean(row.question && row.answer)
      );
  }

  return parseDelimitedRows(value, (parts) => {
    const [question, answer] = parts;
    if (!question || !answer) {
      return null;
    }

    return { question, answer };
  });
}

function parseItineraryEntries(value: FormDataEntryValue | null) {
  const jsonRows = parseJsonRows<{
    title?: unknown;
    description?: unknown;
    duration?: unknown;
    type?: unknown;
    lat?: unknown;
    lng?: unknown;
  }>(value);
  if (jsonRows.length > 0) {
    return jsonRows.map((row, index) => {
      const recovered = recoverSerializedRepeaterRow(row, 'title', ITINERARY_ROW_KEYS);
      const lat =
        typeof recovered.lat === 'string' || typeof recovered.lat === 'number'
          ? Number(recovered.lat)
          : null;
      const lng =
        typeof recovered.lng === 'string' || typeof recovered.lng === 'number'
          ? Number(recovered.lng)
          : null;

      return {
        title: parseOptionalText(recovered.title) || `Stop ${index + 1}`,
        description: parseOptionalText(recovered.description) || '',
        duration: parseOptionalText(recovered.duration) || '',
        type: parseOptionalText(recovered.type) || 'Stop',
        ...(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}),
      };
    });
  }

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

function parsePricingTierRows(value: FormDataEntryValue | null) {
  const parseAppliesToCategories = (input: string | null | undefined) => {
    if (!input) return [];
    const allowed = new Set(['adult', 'child', 'infant', 'senior', 'youth']);
    const tokens = input
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .filter((token) => token.length > 0);
    return [...new Set(tokens.filter((token) => allowed.has(token)))];
  };
  const raw = typeof value === 'string' ? value.trim() : '';
  // New JSON format from InlineRepeaterTable
  if (raw.startsWith('[')) {
    return parseJsonRows<{
      label: string;
      amount: unknown;
      kind: string;
      appliesTo: string;
      minPartySize: unknown;
      maxPartySize: unknown;
      description: string;
    }>(value)
      .filter((row) => row.label)
      .map((row) => {
        const amount = row.amount !== '' ? Number(row.amount) : 0;
        const minPartySize = row.minPartySize !== '' ? Number(row.minPartySize) : null;
        const maxPartySize = row.maxPartySize !== '' ? Number(row.maxPartySize) : null;
        return {
          label: row.label,
          amount: Number.isFinite(amount) ? amount : 0,
          kind: row.kind || 'base',
          appliesTo: row.appliesTo || null,
          appliesToCategories: parseAppliesToCategories(row.appliesTo),
          minPartySize:
            minPartySize !== null && Number.isFinite(minPartySize) ? minPartySize : null,
          maxPartySize:
            maxPartySize !== null && Number.isFinite(maxPartySize) ? maxPartySize : null,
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
      appliesTo: null,
      appliesToCategories: [],
      minPartySize: null,
      maxPartySize: null,
      description: description || null,
    };
  });
}

function parsePickupAreaRows(value: FormDataEntryValue | null) {
  return parseJsonRows<{ id?: string; label?: string; address?: string; note?: string }>(value)
    .map((row, index) => ({
      id: parseOptionalText(row.id) ?? `pickup-area-${index + 1}`,
      label: parseOptionalText(row.label),
      address: parseOptionalText(row.address),
      note: parseOptionalText(row.note),
    }))
    .filter((row) => Boolean(row.label || row.address));
}

function parsePickupGeofence(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;

  let row: {
    type?: string;
    center?: { lat?: string | number; lng?: string | number };
    radiusMeters?: string | number;
    address?: string | null;
  };

  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    row = parsed;
  } catch {
    return null;
  }

  if (!row || row.type !== 'circle') return null;

  const lat = Number(row.center?.lat);
  const lng = Number(row.center?.lng);
  const radiusMeters = Number(row.radiusMeters);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radiusMeters)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180 || radiusMeters <= 0) {
    return null;
  }

  return {
    type: 'circle' as const,
    center: { lat, lng },
    radiusMeters,
    address: parseOptionalText(row.address),
  };
}

function parseMeetingPointRows(value: FormDataEntryValue | null) {
  return parseJsonRows<{
    id?: string;
    address?: string;
    instructions?: string;
    lat?: string | number;
    lng?: string | number;
    mapUrl?: string;
  }>(value)
    .map((row, index) => {
      const lat =
        typeof row.lat === 'string' || typeof row.lat === 'number' ? Number(row.lat) : null;
      const lng =
        typeof row.lng === 'string' || typeof row.lng === 'number' ? Number(row.lng) : null;

      return {
        id: parseOptionalText(row.id) ?? `meeting-point-${index + 1}`,
        address: parseOptionalText(row.address),
        instructions: parseOptionalText(row.instructions),
        lat: lat !== null && Number.isFinite(lat) ? lat : null,
        lng: lng !== null && Number.isFinite(lng) ? lng : null,
        mapUrl: parseOptionalText(row.mapUrl),
      };
    })
    .filter((row) => Boolean(row.address));
}

function buildMeetingPointMapUrl(lat: number | null, lng: number | null) {
  if (lat === null || lng === null) {
    return null;
  }

  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

function parsePricingDateBlockRows(value: FormDataEntryValue | null) {
  const parseAppliesToCategories = (input: string | null | undefined) => {
    if (!input) return [];
    const allowed = new Set(['adult', 'child', 'infant', 'senior', 'youth']);
    const tokens = input
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .filter((token) => token.length > 0);
    return [...new Set(tokens.filter((token) => allowed.has(token)))];
  };
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw.startsWith('[')) return [];
  return parseJsonRows<{
    label: string;
    startDate: string;
    endDate: string;
    adjustmentMode: string;
    adjustmentValue: unknown;
    appliesTo: string;
    note: string;
  }>(value)
    .filter((row) => row.label && row.startDate && row.endDate)
    .map((row) => {
      const adjustmentValue = row.adjustmentValue !== '' ? Number(row.adjustmentValue) : null;
      return {
        label: row.label,
        startDate: row.startDate,
        endDate: row.endDate,
        adjustmentMode: row.adjustmentMode || 'flat_override',
        adjustmentValue:
          adjustmentValue !== null && Number.isFinite(adjustmentValue) ? adjustmentValue : null,
        appliesTo: row.appliesTo || null,
        appliesToCategories: parseAppliesToCategories(row.appliesTo),
        note: row.note || null,
      };
    });
}

function parseBooleanPayload(value: unknown, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['yes', 'true', 'on', '1'].includes(normalized)) return true;
    if (['no', 'false', 'off', '0'].includes(normalized)) return false;
  }
  return fallback;
}

function parseNumberPayload(value: unknown) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parsePricingCategoryMode(value: FormDataEntryValue | null) {
  return parseOptionalText(value) === 'category_based' ? 'category_based' : 'same_for_everyone';
}

function parsePricingCategoryRows(value: FormDataEntryValue | null) {
  return parseJsonRows<{
    id?: string;
    label?: string;
    kind?: string;
    travelerType?: string | null;
    minAge?: unknown;
    maxAge?: unknown;
    permitted?: unknown;
    freeOfCharge?: unknown;
    isFree?: unknown;
    mustBeAccompanied?: unknown;
    requiresAccompaniment?: unknown;
  }>(value)
    .map((row) => {
      const id = parseOptionalText(row.id);
      if (!id) return null;
      const travelerCategory = getOptionTravelerCategory(parseOptionalText(row.travelerType) ?? id);
      const label =
        parseOptionalText(row.label) ?? travelerCategory?.label ?? id.replaceAll('_', ' ');
      const minAge = parseNumberPayload(row.minAge);
      const maxAge = parseNumberPayload(row.maxAge);

      return {
        id,
        label,
        kind: travelerCategory ? 'traveler' : 'restricted',
        travelerType: travelerCategory?.id ?? null,
        minAge,
        maxAge,
        permitted: parseBooleanPayload(row.permitted, true),
        freeOfCharge: parseBooleanPayload(row.freeOfCharge ?? row.isFree, false),
        mustBeAccompanied: parseBooleanPayload(
          row.mustBeAccompanied ?? row.requiresAccompaniment,
          false
        ),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .slice(0, 12);
}

function parseCategoryPriceTierRows(value: FormDataEntryValue | null) {
  return parseJsonRows<{
    id?: string;
    categoryId?: string;
    from?: unknown;
    to?: unknown;
    customerPays?: unknown;
    amount?: unknown;
    price?: unknown;
    payoutAmount?: unknown;
    payout?: unknown;
    netPayout?: unknown;
  }>(value)
    .map((row, index) => {
      const categoryId = parseOptionalText(row.categoryId);
      if (!categoryId) return null;
      const minPartySize = parseNumberPayload(row.from);
      const maxPartySize = parseNumberPayload(row.to);
      const customerPays = parseNumberPayload(row.customerPays ?? row.amount ?? row.price);

      return {
        id: parseOptionalText(row.id) ?? `category-tier-${index + 1}`,
        categoryId,
        minPartySize,
        maxPartySize,
        customerPays,
        amount: customerPays,
        payoutAmount: parseNumberPayload(row.payoutAmount ?? row.payout ?? row.netPayout),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .slice(0, 60);
}

function parseGroupSizeBandRows(value: FormDataEntryValue | null, prefix: string) {
  return parseJsonRows<{
    id?: string;
    from?: unknown;
    to?: unknown;
    minPeople?: unknown;
    maxPeople?: unknown;
    minPartySize?: unknown;
    maxPartySize?: unknown;
  }>(value)
    .map((row, index) => {
      const from = parseNumberPayload(row.from ?? row.minPeople ?? row.minPartySize);
      const to = parseNumberPayload(row.to ?? row.maxPeople ?? row.maxPartySize);
      if (from === null && to === null) return null;

      return {
        id: parseOptionalText(row.id) ?? `${prefix}-${index + 1}`,
        from: from ?? to ?? 1,
        to: to ?? from ?? 1,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .slice(0, 24);
}

function parseGroupPriceTierRows(value: FormDataEntryValue | null) {
  return parseJsonRows<{
    id?: string;
    bandId?: string;
    bandType?: unknown;
    from?: unknown;
    to?: unknown;
    customerPays?: unknown;
    amount?: unknown;
    price?: unknown;
    payoutAmount?: unknown;
    payout?: unknown;
    netPayout?: unknown;
  }>(value)
    .map((row, index) => {
      const bandId = parseOptionalText(row.bandId);
      if (!bandId) return null;
      const bandType = parseOptionalText(row.bandType) === 'additional' ? 'additional' : 'group';
      const customerPays = parseNumberPayload(row.customerPays ?? row.amount ?? row.price);

      return {
        id: parseOptionalText(row.id) ?? `${bandType}-price-${index + 1}`,
        bandId,
        bandType,
        from: parseNumberPayload(row.from),
        to: parseNumberPayload(row.to),
        customerPays,
        amount: customerPays,
        payoutAmount: parseNumberPayload(row.payoutAmount ?? row.payout ?? row.netPayout),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .slice(0, 60);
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

type OptionAddonPricingMode = 'per_person' | 'per_booking' | 'quantity_based';
type BookingQuestionType = 'short_text' | 'long_text' | 'single_select' | 'yes_no' | 'number';
type BookingQuestionVisibilityRule =
  | 'none'
  | 'logistics_mode_pickup'
  | 'logistics_mode_meeting_point'
  | 'logistics_mode_none';

function normalizeOptionAddonPricingMode(value: unknown): OptionAddonPricingMode {
  if (typeof value === 'boolean') {
    return value ? 'per_person' : 'per_booking';
  }

  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (
    normalized === 'per_booking' ||
    normalized === 'per-booking' ||
    normalized === 'one_time' ||
    normalized === 'one-time'
  ) {
    return 'per_booking';
  }
  if (normalized === 'quantity_based' || normalized === 'quantity-based') {
    return 'quantity_based';
  }
  return 'per_person';
}

function parseOptionAddonRows(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (raw.startsWith('[')) {
    return parseJsonRows<{
      id?: string;
      label: string;
      amount?: unknown;
      price?: unknown;
      pricingMode?: unknown;
      perPerson?: unknown;
      description?: string;
      quantityTiers?: Array<{
        id?: string;
        from?: unknown;
        to?: unknown;
        minQuantity?: unknown;
        maxQuantity?: unknown;
        customerPays?: unknown;
        amount?: unknown;
        price?: unknown;
        payoutAmount?: unknown;
        payout?: unknown;
        netPayout?: unknown;
      }>;
    }>(value)
      .filter((row) => row.label)
      .map((row, index) => {
        const quantityTiers = Array.isArray(row.quantityTiers)
          ? row.quantityTiers
              .map((tier, tierIndex) => {
                const customerPays = parseNumberPayload(
                  tier.customerPays ?? tier.amount ?? tier.price
                );
                return {
                  id: parseOptionalText(tier.id) ?? `addon-${index + 1}-tier-${tierIndex + 1}`,
                  from: parseNumberPayload(tier.from ?? tier.minQuantity) ?? 1,
                  to: parseNumberPayload(tier.to ?? tier.maxQuantity) ?? 1,
                  customerPays,
                  amount: customerPays,
                  payoutAmount: parseNumberPayload(
                    tier.payoutAmount ?? tier.payout ?? tier.netPayout
                  ),
                };
              })
              .filter((tier) => tier.customerPays !== null || tier.payoutAmount !== null)
          : [];
        const firstAmount =
          quantityTiers.find((tier) => tier.customerPays !== null)?.customerPays ??
          parseNumberPayload(row.amount ?? row.price) ??
          0;

        return {
          id: parseOptionalText(row.id) ?? `addon-${index + 1}`,
          label: row.label,
          amount: firstAmount,
          pricingMode: normalizeOptionAddonPricingMode(row.pricingMode ?? row.perPerson),
          description: row.description || null,
          quantityTiers,
        };
      });
  }

  return parseDelimitedRows(value, (parts, index) => {
    const [label, amountRaw, pricingModeRaw, description] = parts;
    if (!label) {
      return null;
    }

    const amount = amountRaw ? Number(amountRaw) : 0;
    const safeAmount = Number.isFinite(amount) ? amount : 0;

    return {
      id: `addon-${index + 1}`,
      label,
      amount: safeAmount,
      pricingMode: normalizeOptionAddonPricingMode(pricingModeRaw),
      description: description || null,
      quantityTiers: [
        {
          id: `addon-${index + 1}-tier-1`,
          from: 1,
          to: 20,
          customerPays: safeAmount,
          amount: safeAmount,
          payoutAmount: null,
        },
      ],
    };
  });
}

function normalizeBookingQuestionType(value: unknown): BookingQuestionType {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (normalized === 'long_text') return 'long_text';
  if (normalized === 'single_select' || normalized === 'select') return 'single_select';
  if (normalized === 'yes_no' || normalized === 'yes/no') return 'yes_no';
  if (normalized === 'number') return 'number';
  return 'short_text';
}

function normalizeBookingQuestionVisibilityRule(
  value: unknown
): BookingQuestionVisibilityRule | null {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (normalized === 'logistics_mode_pickup') return 'logistics_mode_pickup';
  if (normalized === 'logistics_mode_meeting_point') return 'logistics_mode_meeting_point';
  if (normalized === 'logistics_mode_none') return 'logistics_mode_none';
  if (normalized === 'none' || normalized === '') return 'none';
  return null;
}

function parseSelectOptions(value: unknown) {
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((item) => item.length > 0)
      ),
    ];
  }

  if (typeof value !== 'string') return [];
  return [
    ...new Set(
      value
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    ),
  ];
}

function toQuestionKey(question: string) {
  return question.trim().toLowerCase();
}

const SYSTEM_PICKUP_QUESTION_KEYS = new Set(
  [SYSTEM_HOTEL_NAME_QUESTION, SYSTEM_HOTEL_ADDRESS_QUESTION].map(toQuestionKey)
);

function sanitizeBookingQuestions(input: {
  requiredRows: Array<Record<string, unknown>>;
  conditionalRows: Array<Record<string, unknown>>;
  pickupEnabled: boolean;
  logisticsMode: 'none' | 'pickup' | 'meeting-point';
}) {
  const blockedQuestionKeys = input.pickupEnabled ? SYSTEM_PICKUP_QUESTION_KEYS : new Set<string>();
  const seenQuestionKeys = new Set<string>();

  const requiredQuestions = input.requiredRows
    .map((row, index) => {
      const question = parseOptionalText(row.question);
      if (!question) return null;

      const questionKey = toQuestionKey(question);
      if (blockedQuestionKeys.has(questionKey) || seenQuestionKeys.has(questionKey)) return null;
      seenQuestionKeys.add(questionKey);

      const questionType = normalizeBookingQuestionType(row.questionType);
      const selectOptions =
        questionType === 'single_select' ? parseSelectOptions(row.selectOptions) : [];

      return {
        id: `required-question-${index + 1}`,
        question,
        hint: parseOptionalText(row.hint),
        questionType,
        selectOptions,
        required: true,
        scope: 'booking' as const,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const defaultVisibilityRule: BookingQuestionVisibilityRule =
    input.logisticsMode === 'pickup'
      ? 'logistics_mode_pickup'
      : input.logisticsMode === 'meeting-point'
        ? 'logistics_mode_meeting_point'
        : 'logistics_mode_none';

  const conditionalQuestions = input.conditionalRows
    .map((row, index) => {
      const question = parseOptionalText(row.question);
      if (!question) return null;

      const questionKey = toQuestionKey(question);
      if (blockedQuestionKeys.has(questionKey) || seenQuestionKeys.has(questionKey)) return null;
      seenQuestionKeys.add(questionKey);

      const questionType = normalizeBookingQuestionType(row.questionType);
      const selectOptions =
        questionType === 'single_select' ? parseSelectOptions(row.selectOptions) : [];
      const condition = parseOptionalText(row.condition);
      const rawRule = normalizeBookingQuestionVisibilityRule(row.visibilityRule);
      const visibilityRule =
        rawRule === null
          ? defaultVisibilityRule
          : rawRule === 'none' && !condition
            ? defaultVisibilityRule
            : rawRule;

      return {
        id: `conditional-question-${index + 1}`,
        question,
        hint: parseOptionalText(row.hint),
        questionType,
        selectOptions,
        visibilityRule,
        condition,
        required: false,
        scope: 'booking' as const,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  return { requiredQuestions, conditionalQuestions };
}

type TravelerCategoryId = OptionTravelerCategoryId;

function buildTravelerTypePricing(
  ageRangeIds: TravelerCategoryId[],
  prices: Record<TravelerCategoryId, number | null>,
  pricingCategories: ReturnType<typeof parsePricingCategoryRows> = []
) {
  const selectedAgeRangeIds = new Set(ageRangeIds);
  const pricingCategoryByTravelerType = new Map(
    pricingCategories
      .filter((category) => category.travelerType)
      .map((category) => [category.travelerType, category])
  );

  return ageRangeIds
    .filter((ageRangeId) => selectedAgeRangeIds.has(ageRangeId))
    .map((ageRangeId) => {
      const category = getOptionTravelerCategory(ageRangeId);
      if (!category) return null;
      const categorySettings = pricingCategoryByTravelerType.get(category.id);
      const isFree =
        categorySettings?.freeOfCharge === true ||
        (category.id === 'infant' && prices[category.id] === 0);

      return {
        travelerType: category.id,
        ageRangeId: category.id,
        label: category.label,
        price: isFree ? 0 : prices[category.id],
        isFree,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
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
      .map((row, index) => {
        const daysOfWeek = Array.isArray(row.daysOfWeek)
          ? normalizeWeekdayCodes(row.daysOfWeek)
          : [];
        const label = parseOptionalText(row.label);
        const startTime = parseOptionalText(row.startTime);
        const endTime = parseOptionalText(row.endTime);
        const note = parseOptionalText(row.note);
        if (!label && !startTime && !endTime && daysOfWeek.length === 0 && !note) {
          return null;
        }

        return {
          label: label ?? `Window ${index + 1}`,
          startTime,
          endTime,
          daysOfWeek,
          note,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }
  // Legacy pipe-delimited fallback
  return parseDelimitedRows(value, (parts, index) => {
    const [label, startTime, endTime, daysRaw, note] = parts;
    const daysOfWeek = daysRaw
      ? daysRaw
          .split(',')
          .map((item) => normalizeWeekdayCode(item))
          .filter((item): item is NonNullable<typeof item> => item !== null)
      : [];
    if (!label && !startTime && !endTime && daysOfWeek.length === 0 && !note) {
      return null;
    }

    return {
      label: label || `Window ${index + 1}`,
      startTime: startTime || null,
      endTime: endTime || null,
      daysOfWeek,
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

function buildTourPayload(formData: FormData) {
  const itinerary = parseItineraryEntries(formData.get('itineraryEntries'));
  const keywordTags = normalizeMultilineInput(formData.get('keywordTags'));
  const audienceTags = normalizeMultilineInput(formData.get('audienceTags'));
  const travelStyleTags = normalizeMultilineInput(formData.get('travelStyleTags'));
  const seasonalityTags = normalizeMultilineInput(formData.get('seasonalityTags'));
  const photoExamples = normalizeMultilineInput(formData.get('photoExamples'));
  const meetingType = parseOptionalText(formData.get('meetingType'));
  const pickupDetails = parseOptionalText(formData.get('pickupDetails'));
  const pickupSpecificLocs = normalizeMultilineInput(formData.get('pickupSpecificLocs'));
  const pickupStartValue = parseOptionalInteger(formData.get('pickupStartValue')) ?? 0;
  const pickupStartUnit =
    parseOptionalText(formData.get('pickupStartUnit')) === 'hours' ? 'hours' : 'minutes';
  const pickupGeneralAreas = parseCheckbox(formData.get('pickupGeneralAreas'));
  const allowCustomPickup = parseCheckbox(formData.get('allowCustomPickup'));
  const endAtMeetingPoint = parseCheckbox(formData.get('endAtMeetingPoint'));
  const meetingPoints = parseMeetingPointRows(formData.get('meetingPoints'));
  const pickupTimingOffset =
    pickupStartValue > 0
      ? pickupStartUnit === 'hours'
        ? pickupStartValue * 60
        : pickupStartValue
      : 0;
  const hasMeetingInfo =
    Boolean(meetingType) ||
    Boolean(pickupDetails) ||
    pickupGeneralAreas ||
    allowCustomPickup ||
    !endAtMeetingPoint ||
    pickupSpecificLocs.length > 0 ||
    pickupStartValue > 0 ||
    meetingPoints.length > 0;
  const meetingInfo = hasMeetingInfo
    ? {
        meetingType,
        pickupGeneralAreas,
        pickupSpecificLocs,
        allowCustomPickup,
        customPickupToggle: allowCustomPickup,
        pickupStartValue,
        pickupStartUnit,
        pickupTimingOffset,
        pickupDetails,
        arrivalGuidance: pickupDetails,
        meetingPoints: meetingPoints.map((point) => ({
          address: point.address,
          instructions: point.instructions,
          lat: point.lat,
          lng: point.lng,
          mapUrl: point.mapUrl ?? buildMeetingPointMapUrl(point.lat, point.lng),
        })),
        endAtMeetingPoint,
      }
    : null;

  return {
    title: formData.get('title'),
    slug: parseOptionalText(formData.get('slug')),
    subtitle: formData.get('subtitle'),
    status: formData.get('status'),
    price: null,
    adultPrice: null,
    childPrice: null,
    infantPrice: null,
    adultDiscount: null,
    childDiscount: null,
    infantDiscount: null,
    basePriceDiscount: null,
    durationText: formData.get('durationText'),
    durationHours: null,
    pricingType: null,
    currency: parseOptionalText(formData.get('currency')) ?? 'TRY',
    capacity: null,
    mainImage: formData.get('mainImage'),
    gallery: normalizeMultilineInput(formData.get('gallery')),
    badge: parseOptionalText(formData.get('badge')),
    customTag: parseOptionalText(formData.get('customTag')),
    videoUrl: parseOptionalText(formData.get('videoUrl')),
    verticalVideo: parseOptionalText(formData.get('verticalVideo')),
    isFeatured: parseCheckbox(formData.get('isFeatured')),
    isGroupPackage: false,
    comboDiscount: null,
    categoryId: parseOptionalText(formData.get('categoryId')),
    locationId: parseOptionalText(formData.get('locationId')),
    destinationId: parseOptionalText(formData.get('destinationId')),
    description: formData.get('description'),
    highlights: normalizeMultilineInput(formData.get('highlights')),
    includes: normalizeMultilineInput(formData.get('includes')),
    excludes: normalizeMultilineInput(formData.get('excludes')),
    importantInfo: normalizeMultilineInput(formData.get('importantInfo')),
    itinerary,
    bookingQuestions: [],
    addons: [],
    guideInfo: null,
    meetingInfo,
    tourContent: {
      admin: {
        productLanguage: parseOptionalText(formData.get('productLanguage')),
        merchPriority: parseOptionalInteger(formData.get('merchPriority')),
        listingPosture: parseOptionalText(formData.get('listingPosture')),
      },
      taxonomy: {
        destinationId: parseOptionalText(formData.get('destinationId')),
        tags: keywordTags,
        audienceTags,
        travelStyleTags,
        seasonalityTags,
      },
      media: {
        altText: parseOptionalText(formData.get('mediaAltText')),
        tags: normalizeMultilineInput(formData.get('mediaTags')),
        qualityNotes: parseOptionalText(formData.get('mediaQualityNotes')),
        copyrightConfirmed: parseCheckbox(formData.get('photoCopyrightConfirmed')),
        requirementsAccepted: parseCheckbox(formData.get('photoRequirementsAccepted')),
        examples: photoExamples,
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
      guide: {},
      logistics: {},
      ai: {
        aiEnabled: parseCheckbox(formData.get('aiEnabled')),
        aiPrompt: parseOptionalText(formData.get('aiPrompt')),
        aiGeneratedDraft: parseOptionalText(formData.get('aiGeneratedDraft')),
        aiReviewNotes: parseOptionalText(formData.get('aiReviewNotes')),
      },
      inclusions: {
        foodIncluded: parseCheckbox(formData.get('foodIncluded')),
        mealTypes: normalizeMultilineInput(formData.get('mealTypes')),
        mealFormat: parseOptionalText(formData.get('mealFormat')),
        drinksIncluded: parseOptionalText(formData.get('drinksIncluded')),
        dietaryRestrictions: normalizeMultilineInput(formData.get('dietaryRestrictions')),
      },
      important: {
        whatToBring: normalizeMultilineInput(formData.get('whatToBring')),
        notAllowed: normalizeMultilineInput(formData.get('notAllowed')),
        notSuitableFor: normalizeMultilineInput(formData.get('notSuitableFor')),
        petPolicy: parseOptionalText(formData.get('petPolicy')),
        knowBeforeYouGo: normalizeMultilineInput(formData.get('knowBeforeYouGo')),
        accessibilityNotes: normalizeMultilineInput(formData.get('accessibilityNotes')),
        ageRestrictions: normalizeMultilineInput(formData.get('ageRestrictions')),
        weatherNotes: normalizeMultilineInput(formData.get('weatherNotes')),
        emergencyContact: parseOptionalText(formData.get('emergencyContact')),
        voucherNotes: parseOptionalText(formData.get('voucherNotes')),
      },
      faqs: parseFaqEntries(formData.get('faqEntries')),
      policies: {},
      seo: {
        metaTitle: parseOptionalText(formData.get('metaTitle')),
        metaDescription: parseOptionalText(formData.get('metaDescription')),
        canonicalSlug: parseOptionalText(formData.get('canonicalSlug')),
        ogImage: parseOptionalText(formData.get('ogImage')),
        schemaPreview: parseOptionalText(formData.get('schemaPreview')),
        searchSnippet: parseOptionalText(formData.get('searchSnippet')),
      },
    },
    startDate: null,
    endDate: null,
  };
}

function hasTourMeetingInfoInputs(formData: FormData) {
  return [
    'meetingType',
    'pickupDetails',
    'pickupSpecificLocs',
    'pickupStartValue',
    'pickupStartUnit',
    'pickupGeneralAreas',
    'allowCustomPickup',
    'endAtMeetingPoint',
    'meetingPoints',
  ].some((key) => formData.has(key));
}

async function buildOptionPayload(formData: FormData) {
  const meetingOverrideAddress = parseOptionalText(formData.get('meetingOverrideAddress'));
  const meetingOverrideLabel = parseOptionalText(formData.get('meetingOverrideLabel'));
  const meetingOverrideInstructions = parseOptionalText(
    formData.get('meetingOverrideInstructions')
  );
  const recurrenceFrequency = parseOptionalText(formData.get('recurrenceFrequency')) ?? 'manual';
  const recurrenceInterval = parseOptionalInteger(formData.get('recurrenceInterval'));
  const recurrenceDaysOfWeek = parseTokenList(formData.get('recurrenceDaysOfWeek'));
  const scheduleDisplayName = parseOptionalText(formData.get('scheduleDisplayName'));
  const recurrenceStartDate = parseOptionalText(formData.get('recurrenceStartDate'));
  const recurrenceEndDate = parseOptionalText(formData.get('recurrenceEndDate'));
  const bookingCutoffHours = parseOptionalInteger(formData.get('bookingCutoffHours'));
  const operatingWindows = parseScheduleWindowRows(formData.get('operatingWindows'));
  const blackoutDates = parseBlackoutDateRows(formData.get('blackoutDates'));
  const capacityMode = parseOptionalText(formData.get('capacityMode')) ?? 'fixed_total';
  const minGuests = parseOptionalInteger(formData.get('minGuests'));
  const maxGuests = parseOptionalInteger(formData.get('maxGuests'));
  const perBookingMax = parseOptionalInteger(formData.get('perBookingMax'));
  const logisticsMode = parseOptionalText(formData.get('logisticsMode'));
  const pickupEnabled = logisticsMode
    ? logisticsMode === 'pickup'
    : parseCheckbox(formData.get('pickupOverrideEnabled'));
  const pickupAreas = parsePickupAreaRows(formData.get('pickupAreas'));
  const pickupGeofence = parsePickupGeofence(formData.get('pickupGeofence'));
  const pricingCategoryMode = parsePricingCategoryMode(formData.get('pricingCategoryMode'));
  const showPricingCategoryAdvanced = parseCheckbox(formData.get('showPricingCategoryAdvanced'));
  const pricingCategories = parsePricingCategoryRows(formData.get('pricingCategories'));
  const categoryPriceTiers = parseCategoryPriceTierRows(formData.get('categoryPriceTiers'));
  const groupSizeBands = parseGroupSizeBandRows(formData.get('groupSizeBands'), 'group-size');
  const additionalParticipantBands = parseGroupSizeBandRows(
    formData.get('additionalParticipantBands'),
    'additional-participant'
  );
  const groupPriceTiers = parseGroupPriceTierRows(formData.get('groupPriceTiers'));
  const maxGroupsPerTimeSlot = parseOptionalInteger(formData.get('maxGroupsPerTimeSlot'));
  const ageRangeIdsFromCategories = pricingCategories
    .map((category) => category.travelerType)
    .filter((category): category is TravelerCategoryId => Boolean(category));
  const submittedAgeRangeIds = parseTextListValues(
    formData.getAll('ageRangeIds')
  ) as TravelerCategoryId[];
  const ageRangeIds =
    submittedAgeRangeIds.length > 0 ? submittedAgeRangeIds : ageRangeIdsFromCategories;
  const basePrice = parseOptionalNumber(formData.get('price')) ?? 0;
  const childPrice = parseOptionalNumber(formData.get('childPrice'));
  const infantPrice = parseOptionalNumber(formData.get('infantPrice'));
  const seniorPrice = parseOptionalNumber(formData.get('seniorPrice'));
  const youthPrice = parseOptionalNumber(formData.get('youthPrice'));
  const pricingType = parseOptionalText(formData.get('pricingType')) ?? 'PER_PERSON';
  const isGroupPricing = [
    'PER_GROUP',
    'PER_VEHICLE',
    'PER_BOAT',
    'PER_TABLE',
    'PER_PACKAGE',
  ].includes(pricingType);
  const childMustBeWithAdult =
    parseCheckbox(formData.get('childMustBeWithAdult')) ||
    pricingCategories.some(
      (category) => category.travelerType === 'child' && category.mustBeAccompanied
    );
  const travelerTypePricing = buildTravelerTypePricing(
    ageRangeIds,
    {
      adult: basePrice,
      child: childPrice,
      infant: infantPrice,
      senior: seniorPrice,
      youth: youthPrice,
    },
    pricingCategories
  );
  const internalLabel = parseOptionalText(formData.get('internalLabel'));
  const privateFlag = parseOptionalText(formData.get('privateActivity')) === 'yes';
  const durationOverride = parseOptionalText(formData.get('durationOverride'));
  const guideMaterials = normalizeMultilineInput(formData.get('guideMaterials'));
  const availabilityType = parseOptionalText(formData.get('availabilityType'));
  const scheduleTimezone = parseOptionalText(formData.get('scheduleTimezone'));
  const maxGroupSize = parseOptionalInteger(formData.get('maxGroupSize'));
  const durationValidityMode = parseOptionalText(formData.get('durationValidityMode'));
  const wheelchairAccessible = parseOptionalText(formData.get('wheelchairAccess')) === 'yes';
  const skipTheLineEnabled = parseOptionalText(formData.get('skipTheLineEnabled')) === 'yes';
  const skipTheLineMode = parseOptionalText(formData.get('skipTheLineMode'));
  const skipTheLine = skipTheLineEnabled
    ? {
        tickets: skipTheLineMode === 'tickets',
        separateEntrance: skipTheLineMode === 'separate_entrance',
        expressSecurity: skipTheLineMode === 'express_security',
        expressElevators: skipTheLineMode === 'express_elevators',
      }
    : {
        tickets: false,
        separateEntrance: false,
        expressSecurity: false,
        expressElevators: false,
      };
  const meetingAddresses = buildMeetingAddressPayload(formData.get('meetingAddresses'));
  const meetingPointPhotoUrl = parseOptionalText(formData.get('meetingPointPhotoUrl'));
  const arrivalTimingNote = parseOptionalText(formData.get('arrivalTimingNote'));
  const pickupTimingNote = parseOptionalText(formData.get('pickupTimingNote'));
  const pickupConfirmationNote = parseOptionalText(formData.get('pickupConfirmationNote'));
  const pickupDescription = parseOptionalText(formData.get('pickupDescription'));
  const dropoffAvailable = parseOptionalText(formData.get('dropoffAvailable')) === 'yes';
  const dropoffDetails = parseOptionalText(formData.get('dropoffDetails'));
  const transportationTypes = normalizeMultilineInput(formData.get('transportationTypes'));
  const defaultCutoffLabel = parseOptionalText(formData.get('defaultCutoffLabel'));
  const lastMinuteBookingBehavior = parseOptionalText(formData.get('lastMinuteBookingBehavior'));
  const slotCutoffOverridesEnabled =
    parseOptionalText(formData.get('slotCutoffOverridesEnabled')) === 'yes';
  const slotCutoffOverrideNotes = parseOptionalText(formData.get('slotCutoffOverrideNotes'));
  const detailedAddonRows = parseOptionAddonRows(formData.get('optionAddons'));
  const addonRows = detailedAddonRows.map((addon) => ({
    id: addon.id,
    label: addon.label,
    amount: addon.amount,
    pricingMode: addon.pricingMode,
    description: addon.description,
  }));
  const requiredQuestionsRaw =
    typeof formData.get('requiredQuestions') === 'string'
      ? (formData.get('requiredQuestions') as string).trim()
      : '';
  const requiredQuestionRowsRaw = requiredQuestionsRaw.startsWith('[')
    ? parseJsonRows<{
        question: string;
        hint?: string;
        questionType?: string;
        selectOptions?: string | string[];
      }>(formData.get('requiredQuestions'))
        .filter((row) => row.question)
        .map((row, index) => ({
          id: `required-question-${index + 1}`,
          question: row.question,
          hint: row.hint || null,
          questionType: row.questionType,
          selectOptions: row.selectOptions,
          required: true,
        }))
    : parseDelimitedRows(formData.get('requiredQuestions'), (parts, index) => {
        const [question, hint, questionType, selectOptions] = parts;
        if (!question) {
          return null;
        }

        return {
          id: `required-question-${index + 1}`,
          question,
          hint: hint || null,
          questionType,
          selectOptions,
          required: true,
        };
      });
  const conditionalQuestionsRaw =
    typeof formData.get('conditionalQuestions') === 'string'
      ? (formData.get('conditionalQuestions') as string).trim()
      : '';
  const conditionalQuestionRowsRaw = conditionalQuestionsRaw.startsWith('[')
    ? parseJsonRows<{
        question: string;
        hint?: string;
        questionType?: string;
        selectOptions?: string | string[];
        visibilityRule?: string;
        condition?: string;
      }>(formData.get('conditionalQuestions'))
        .filter((row) => row.question)
        .map((row, index) => ({
          id: `conditional-question-${index + 1}`,
          question: row.question,
          hint: row.hint || null,
          questionType: row.questionType,
          selectOptions: row.selectOptions,
          visibilityRule: row.visibilityRule,
          condition: row.condition || null,
          required: false,
        }))
    : parseDelimitedRows(formData.get('conditionalQuestions'), (parts, index) => {
        const [question, hint, questionType, selectOptions, visibilityRule, condition] = parts;
        if (!question) {
          return null;
        }

        return {
          id: `conditional-question-${index + 1}`,
          question,
          hint: hint || null,
          questionType,
          selectOptions,
          visibilityRule,
          condition: condition || null,
          required: false,
        };
      });
  const normalizedLogisticsMode: 'none' | 'pickup' | 'meeting-point' =
    logisticsMode === 'pickup' || logisticsMode === 'meeting-point' ? logisticsMode : 'none';
  const { requiredQuestions, conditionalQuestions } = sanitizeBookingQuestions({
    requiredRows: requiredQuestionRowsRaw,
    conditionalRows: conditionalQuestionRowsRaw,
    pickupEnabled,
    logisticsMode: normalizedLogisticsMode,
  });
  const derivedTimeSlots = operatingWindows
    .map((window) => window.startTime)
    .filter((value): value is string => Boolean(value));
  const hasRecurrenceDetails =
    recurrenceFrequency !== 'manual' ||
    scheduleDisplayName !== null ||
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
    capacityMode !== null || minGuests !== null || maxGuests !== null || perBookingMax !== null;
  const customPricingTiers = parsePricingTierRows(formData.get('pricingTiers'));
  const groupPricingTierMirror = isGroupPricing
    ? groupPriceTiers
        .filter((tier) => tier.customerPays !== null)
        .map((tier, index) => ({
          label:
            tier.bandType === 'additional'
              ? `Additional participants ${tier.from ?? ''}-${tier.to ?? ''}`.trim()
              : `Group size ${tier.from ?? ''}-${tier.to ?? ''}`.trim(),
          amount: tier.customerPays ?? 0,
          kind: 'group_size',
          appliesTo: null,
          appliesToCategories: [],
          minPartySize: tier.from,
          maxPartySize: tier.to,
          description: tier.payoutAmount !== null ? `Manual payout: ${tier.payoutAmount}` : null,
          metadata: {
            id: tier.id,
            bandId: tier.bandId,
            bandType: tier.bandType,
            payoutAmount: tier.payoutAmount,
            source: 'availability-pricing-group-flow',
            order: index,
          },
        }))
    : [];

  return {
    tourId: formData.get('tourId'),
    title: formData.get('title'),
    description: formData.get('description'),
    status: formData.get('status'),
    price: basePrice,
    childPrice,
    infantPrice,
    originalPrice: parseOptionalNumber(formData.get('originalPrice')),
    discountPct: parseOptionalInteger(formData.get('discountPct')),
    pricingType,
    ageRangeIds: isGroupPricing ? [] : ageRangeIds,
    travelerTypePricing: isGroupPricing ? [] : travelerTypePricing,
    childMustBeWithAdult: isGroupPricing ? false : childMustBeWithAdult,
    isDefault: parseCheckbox(formData.get('isDefault')),
    isPopular: parseCheckbox(formData.get('isPopular')),
    reserveNowPay: undefined,
    sortOrder: parseOptionalInteger(formData.get('sortOrder')),
    meetingPoint: formData.get('meetingPoint'),
    cancellationHrs: undefined,
    languages: normalizeMultilineInput(formData.get('languages')),
    timeSlots:
      derivedTimeSlots.length > 0
        ? derivedTimeSlots
        : normalizeMultilineInput(formData.get('timeSlots')),
    meetingOverride:
      logisticsMode === 'meeting-point' ||
      meetingOverrideAddress ||
      meetingOverrideLabel ||
      meetingOverrideInstructions ||
      pickupEnabled
        ? {
            label: meetingOverrideLabel,
            address: meetingOverrideAddress,
            instructions: meetingOverrideInstructions,
            pickupOverrideEnabled: pickupEnabled,
          }
        : null,
    pricingTiers: isGroupPricing
      ? [...groupPricingTierMirror, ...customPricingTiers]
      : customPricingTiers,
    pricingDateBlocks: parsePricingDateBlockRows(formData.get('pricingDateBlocks')),
    scheduleRules: hasScheduleRules
      ? {
          timezone: scheduleTimezone,
          recurrence: hasRecurrenceDetails
            ? {
                label: scheduleDisplayName,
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
        }
      : null,
    policyOverrides: undefined,
    addons: addonRows,
    optionContent: {
      identity: {
        internalLabel,
        isPrivate: privateFlag,
      },
      merchandising: {
        durationOverride,
        durationValidityMode,
      },
      pricing: {
        pricingBasis: pricingType,
        pricingCategoryMode,
        showPricingCategoryAdvanced,
        pricingCategories: isGroupPricing ? [] : pricingCategories,
        ageRangeIds: isGroupPricing ? [] : ageRangeIds,
        travelerTypePricing: isGroupPricing ? [] : travelerTypePricing,
        childMustBeWithAdult: isGroupPricing ? false : childMustBeWithAdult,
        categoryPriceTiers: isGroupPricing ? [] : categoryPriceTiers,
        groupSizeBands: isGroupPricing ? groupSizeBands : [],
        additionalParticipantBands: isGroupPricing ? additionalParticipantBands : [],
        groupPriceTiers: isGroupPricing ? groupPriceTiers : [],
        maxGroupsPerTimeSlot: isGroupPricing ? maxGroupsPerTimeSlot : null,
        pricingDateBlocks: parsePricingDateBlockRows(formData.get('pricingDateBlocks')),
      },
      operations: {
        availabilityType,
        scheduleDisplayName,
        timezone: scheduleTimezone,
        logisticsMode: logisticsMode ?? undefined,
        ageRangeIds: isGroupPricing ? [] : ageRangeIds,
        logistics:
          logisticsMode ||
          meetingAddresses.length > 0 ||
          pickupAreas.length > 0 ||
          pickupGeofence ||
          meetingPointPhotoUrl ||
          arrivalTimingNote ||
          pickupTimingNote ||
          pickupConfirmationNote ||
          pickupDescription ||
          dropoffAvailable ||
          dropoffDetails ||
          transportationTypes.length > 0 ||
          maxGroupSize !== null
            ? {
                maxGroupSize,
                durationValidityMode,
                meetingAddresses: meetingAddresses.length > 0 ? meetingAddresses : undefined,
                pickupAreas: pickupAreas.length > 0 ? pickupAreas : undefined,
                pickupGeofence: pickupGeofence ?? undefined,
                meetingPointPhotoUrl,
                arrivalTimingNote,
                pickupTimingNote,
                pickupConfirmationNote,
                pickupDescription,
                dropoffAvailable,
                dropoffDetails,
                transportationTypes:
                  transportationTypes.length > 0
                    ? transportationTypes.map((label, index) => ({
                        id: `transport-${index + 1}`,
                        label,
                      }))
                    : undefined,
              }
            : undefined,
        cutoff:
          defaultCutoffLabel ||
          lastMinuteBookingBehavior ||
          slotCutoffOverridesEnabled ||
          slotCutoffOverrideNotes
            ? {
                defaultCutoffLabel,
                lastMinuteBookingBehavior,
                slotCutoffOverridesEnabled,
                slotCutoffOverrideNotes,
              }
            : undefined,
      },
      guestExperience: {
        guideMaterials:
          guideMaterials.length > 0
            ? guideMaterials.map((label, index) => ({
                id: `guide-material-${index + 1}`,
                label,
              }))
            : undefined,
        addons: detailedAddonRows,
        requiredQuestions,
        conditionalQuestions,
        accessibility: wheelchairAccessible ? { wheelchairAccessible: true } : undefined,
        skipTheLine: Object.values(skipTheLine).some(Boolean) ? skipTheLine : undefined,
      },
    },
    requiredQuestions,
    conditionalQuestions,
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
  return isSellableTourOptionStatus(status);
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
    const shouldStartFirstOptionFlow = createRedirectIntent === 'shell';

    const created = await fetchAdminGateway<{ id: string }>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify({
        title: parsed.data.title,
        status: parsed.data.status,
        subtitle: parsed.data.subtitle || null,
        slug: parsed.data.slug || undefined,
        durationText: parsed.data.durationText || null,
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
        categoryId: parsed.data.categoryId || null,
        destinationId: parsed.data.destinationId || null,
        locationId: parsed.data.locationId || null,
        itinerary: parsed.data.itinerary,
        meetingInfo: parsed.data.meetingInfo ?? null,
        tourContent: parsed.data.tourContent,
      }),
    });
    createdTourId = created.id;
    revalidateCatalogPaths(created.id);
    let redirectTo = `/tours/${created.id}`;
    if (shouldStartFirstOptionFlow) {
      redirectTo = `/tours/${created.id}?section=options-overview&createOption=1`;
    }
    if (createRedirectIntent === 'wizard') {
      redirectTo = `/tours/${created.id}?section=main-information`;
    }
    return {
      status: 'success',
      message: 'Product draft created.',
      entityId: created.id,
      redirectTo,
    };
  } catch (error) {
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
  const shouldUpdateMeetingInfo = hasTourMeetingInfoInputs(formData);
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
    const rawSaveIntent =
      typeof formData.get('saveIntent') === 'string'
        ? String(formData.get('saveIntent')).trim().toLowerCase()
        : 'stay';
    const saveIntent = rawSaveIntent.startsWith('continue:') ? 'continue' : rawSaveIntent;
    const continueSection =
      saveIntent === 'continue' ? rawSaveIntent.slice('continue:'.length) : null;
    await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: parsed.data.title,
        slug: parsed.data.slug || null,
        subtitle: parsed.data.subtitle || null,
        status: parsed.data.status,
        durationText: parsed.data.durationText || null,
        mainImage: parsed.data.mainImage || null,
        gallery: parsed.data.gallery,
        badge: parsed.data.badge || null,
        customTag: parsed.data.customTag || null,
        videoUrl: parsed.data.videoUrl || null,
        verticalVideo: parsed.data.verticalVideo || null,
        isFeatured: parsed.data.isFeatured,
        categoryId: parsed.data.categoryId || null,
        destinationId: parsed.data.destinationId || null,
        locationId: parsed.data.locationId || null,
        description: parsed.data.description || null,
        highlights: parsed.data.highlights,
        includes: parsed.data.includes,
        excludes: parsed.data.excludes,
        importantInfo: parsed.data.importantInfo,
        itinerary: parsed.data.itinerary,
        ...(shouldUpdateMeetingInfo ? { meetingInfo: parsed.data.meetingInfo ?? null } : {}),
        tourContent: parsed.data.tourContent,
      }),
    });

    revalidateCatalogPaths(parsed.data.tourId);
    if (saveIntent === 'exit') {
      return {
        status: 'success',
        message: 'Tour studio changes saved.',
        redirectTo: '/tours',
      };
    }
    if (saveIntent === 'continue' && continueSection) {
      return {
        status: 'success',
        message: 'Tour studio changes saved.',
        redirectTo: `/tours/${parsed.data.tourId}?section=${encodeURIComponent(continueSection)}`,
      };
    }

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

export async function deleteTourVerticalVideoAction(
  formData: FormData
): Promise<{ status: 'success' | 'error'; message: string }> {
  await requireToursSurfaceAccess();

  const tourId = parseOptionalText(formData.get('tourId'));

  if (!tourId) {
    return { status: 'error', message: 'Tour id is required to delete the vertical video.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/tours/${tourId}/vertical-video`, {
      method: 'DELETE',
    });
    revalidateCatalogPaths(tourId);
    return { status: 'success', message: 'Vertical video URL deleted.' };
  } catch (error) {
    const message =
      error instanceof AdminGatewayError
        ? error.message
        : 'Vertical video URL could not be deleted right now.';
    return { status: 'error', message };
  }
}

export async function createOptionStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireToursSurfaceAccess();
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
          ageRangeIds: parsed.data.ageRangeIds,
          travelerTypePricing: parsed.data.travelerTypePricing,
          childMustBeWithAdult: parsed.data.childMustBeWithAdult,
          isDefault: effectiveIsDefault,
          isPopular: parsed.data.isPopular,
          reserveNowPay: parsed.data.reserveNowPay,
          sortOrder: parsed.data.sortOrder,
          greetingLang: null,
          meetingPoint: parsed.data.meetingPoint || null,
          cancellationHrs: parsed.data.cancellationHrs,
          languages: parsed.data.languages,
          timeSlots: parsed.data.timeSlots,
          meetingOverride: parsed.data.meetingOverride,
          pricingTiers: parsed.data.pricingTiers,
          pricingDateBlocks: parsed.data.pricingDateBlocks,
          scheduleRules: parsed.data.scheduleRules,
          capacityRules: parsed.data.capacityRules,
          policyOverrides: parsed.data.policyOverrides,
          addons: parsed.data.addons,
          requiredQuestions: parsed.data.requiredQuestions,
          conditionalQuestions: parsed.data.conditionalQuestions,
          optionContent: parsed.data.optionContent,
        }),
      }
    );

    if (effectiveIsDefault) {
      await demoteOtherDefaultOptions(parsed.data.tourId, created.id);
    }

    revalidateCatalogPaths(parsed.data.tourId, created.id);
    return {
      status: 'success',
      message: 'Option created and synced to Tour Studio.',
      entityId: created.id,
      redirectTo: `/tours/${parsed.data.tourId}/options/${created.id}`,
    };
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
    const rawSaveIntent =
      typeof formData.get('saveIntent') === 'string'
        ? String(formData.get('saveIntent')).trim().toLowerCase()
        : 'stay';
    const saveIntent = rawSaveIntent.startsWith('continue:') ? 'continue' : rawSaveIntent;
    const continueSection =
      saveIntent === 'continue' ? rawSaveIntent.slice('continue:'.length) : null;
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
          ageRangeIds: parsed.data.ageRangeIds,
          travelerTypePricing: parsed.data.travelerTypePricing,
          childMustBeWithAdult: parsed.data.childMustBeWithAdult,
          isDefault: effectiveIsDefault,
          isPopular: parsed.data.isPopular,
          reserveNowPay: parsed.data.reserveNowPay,
          sortOrder: parsed.data.sortOrder,
          greetingLang: null,
          meetingPoint: parsed.data.meetingPoint || null,
          cancellationHrs: parsed.data.cancellationHrs,
          languages: parsed.data.languages,
          timeSlots: parsed.data.timeSlots,
          meetingOverride: parsed.data.meetingOverride,
          pricingTiers: parsed.data.pricingTiers,
          pricingDateBlocks: parsed.data.pricingDateBlocks,
          scheduleRules: parsed.data.scheduleRules,
          capacityRules: parsed.data.capacityRules,
          policyOverrides: parsed.data.policyOverrides,
          addons: parsed.data.addons,
          requiredQuestions: parsed.data.requiredQuestions,
          conditionalQuestions: parsed.data.conditionalQuestions,
          optionContent: parsed.data.optionContent,
        }),
      }
    );

    if (effectiveIsDefault) {
      await demoteOtherDefaultOptions(parsed.data.tourId, parsed.data.optionId);
    }

    revalidateCatalogPaths(parsed.data.tourId, parsed.data.optionId);
    if (saveIntent === 'exit') {
      return {
        status: 'success',
        message: 'Option changes saved to the shared admin gateway.',
        redirectTo: `/tours/${parsed.data.tourId}?section=options`,
      };
    }
    if (saveIntent === 'continue' && continueSection) {
      return {
        status: 'success',
        message: 'Option changes saved to the shared admin gateway.',
        redirectTo: `/tours/${parsed.data.tourId}/options/${parsed.data.optionId}?optionSection=${encodeURIComponent(continueSection)}`,
      };
    }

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

type TourQuickStatusAction = 'archive' | 'unarchive' | 'mark-draft' | 'mark-active';
type TourBatchAction = TourQuickStatusAction | 'delete-permanent';

function statusForTourQuickAction(action: TourQuickStatusAction) {
  return action === 'archive'
    ? 'inactive'
    : action === 'unarchive' || action === 'mark-active'
      ? 'active'
      : 'draft';
}

function getTourContentAdmin(content: unknown) {
  const tourContent =
    content && typeof content === 'object' && !Array.isArray(content)
      ? (content as Record<string, unknown>)
      : {};
  const admin =
    tourContent.admin && typeof tourContent.admin === 'object' && !Array.isArray(tourContent.admin)
      ? (tourContent.admin as Record<string, unknown>)
      : {};

  return { tourContent, admin };
}

async function updateTourTrashState(tourId: string, action: 'archive' | 'unarchive') {
  const detail = await fetchAdminGateway<Record<string, unknown>>(`/api/admin/tours/${tourId}`);
  const { tourContent, admin } = getTourContentAdmin(detail.tourContent);
  const nextAdmin: Record<string, unknown> = { ...admin };

  if (action === 'archive') {
    nextAdmin.trashedAt = new Date().toISOString();
    nextAdmin.visibilityOverride = 'hidden';
  } else {
    delete nextAdmin.trashedAt;
  }

  await fetchAdminGateway(`/api/admin/tours/${tourId}`, {
    method: 'PUT',
    body: JSON.stringify({
      status: statusForTourQuickAction(action),
      tourContent: {
        ...tourContent,
        admin: nextAdmin,
      },
    }),
  });
}

export async function updateTourQuickAction(formData: FormData) {
  await requireToursSurfaceAccess();
  const parsed = superAdminTourQuickActionSchema.safeParse({
    tourId: formData.get('tourId'),
    action: formData.get('action'),
  });

  if (!parsed.success) {
    return { success: false as const, message: 'Invalid quick action.' };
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
    return {
      success: true as const,
      message: `Duplicated as "${clonedTitle}".`,
      redirectTo: `/tours/${created.id}`,
    };
  }

  if (parsed.data.action === 'delete-permanent') {
    await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
      method: 'DELETE',
    });

    revalidateCatalogPaths(parsed.data.tourId);
    return {
      success: true as const,
      message: 'Tour permanently deleted.',
    };
  }

  if (parsed.data.action === 'archive' || parsed.data.action === 'unarchive') {
    await updateTourTrashState(parsed.data.tourId, parsed.data.action);
  } else {
    await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: statusForTourQuickAction(parsed.data.action) }),
    });
  }

  revalidateCatalogPaths(parsed.data.tourId);
  return {
    success: true as const,
    message: parsed.data.action === 'archive' ? 'Tour archived.' : 'Tour unarchived.',
  };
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

  const payload: Record<string, unknown> = {};
  const detail = await fetchAdminGateway<Record<string, unknown>>(
    `/api/admin/tours/${tourId.trim()}`
  );
  const { tourContent: currentTourContent, admin: currentAdmin } = getTourContentAdmin(
    detail.tourContent
  );
  const nextAdmin: Record<string, unknown> = { ...currentAdmin };

  if (field === 'status') {
    const statusMap: Record<string, string> = {
      published: 'active',
      validated: 'active',
      draft: 'draft',
      'qa-blocked': 'draft',
      hidden: 'inactive',
    };
    payload.status = typeof value === 'string' ? (statusMap[value] ?? value) : null;
    nextAdmin.lifecycleOverride =
      value === 'published' || value === 'validated' || value === 'draft' ? value : 'draft';
    if (value === 'draft') {
      nextAdmin.visibilityOverride = 'hidden';
    }
  } else if (field === 'visibility') {
    const visToStatus: Record<string, string> = {
      visible: 'active',
      limited: 'active',
      hidden: 'inactive',
    };
    payload.status = typeof value === 'string' ? (visToStatus[value] ?? 'active') : 'inactive';
    nextAdmin.visibilityOverride =
      value === 'visible' || value === 'limited' || value === 'hidden' ? value : 'hidden';
  } else if (field === 'badge') {
    payload.badge = typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  }

  payload.tourContent = {
    ...currentTourContent,
    admin: nextAdmin,
  };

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
    !['archive', 'unarchive', 'mark-draft', 'mark-active', 'delete-permanent'].includes(
      actionValue
    ) ||
    !selectedTourIds.length
  ) {
    return;
  }

  const action = actionValue as TourBatchAction;

  if (action === 'delete-permanent') {
    await Promise.all(
      selectedTourIds.map((tourId) =>
        fetchAdminGateway(`/api/admin/tours/${tourId}`, {
          method: 'DELETE',
        })
      )
    );

    for (const tourId of selectedTourIds) {
      revalidateCatalogPaths(tourId);
    }

    return;
  }

  const nextStatus = statusForTourQuickAction(action);

  if (action === 'archive' || action === 'unarchive') {
    await Promise.all(selectedTourIds.map((tourId) => updateTourTrashState(tourId, action)));
  } else {
    await Promise.all(
      selectedTourIds.map((tourId) =>
        fetchAdminGateway(`/api/admin/tours/${tourId}`, {
          method: 'PUT',
          body: JSON.stringify({ status: nextStatus }),
        })
      )
    );
  }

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

// ─── Option quick actions ────────────────────────────────────────────────────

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
