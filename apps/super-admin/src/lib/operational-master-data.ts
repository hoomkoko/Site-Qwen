import {
  superAdminAgeRangesSchema,
  superAdminPickupZonesSchema,
  superAdminReusableDatePlansSchema,
  superAdminSeasonPresetsSchema,
  type SuperAdminAgeRange,
  type SuperAdminPickupZone,
  type SuperAdminReusableDatePlan,
  type SuperAdminSeasonPreset,
} from '@sealand/validation';

export const PICKUP_ZONES_SETTING_KEY = 'pickup_zones_json';
export const REUSABLE_DATE_PLANS_SETTING_KEY = 'reusable_date_plans_json';
export const AGE_RANGES_SETTING_KEY = 'age_ranges_json';
export const SEASON_PRESETS_SETTING_KEY = 'season_presets_json';
export const SYSTEM_PICKUP_ZONE_QUESTION = 'Pickup zone';
export const SYSTEM_HOTEL_NAME_QUESTION = 'Hotel name';
export const SYSTEM_HOTEL_ADDRESS_QUESTION = 'Hotel address';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];
}

function parseJsonValue(value: unknown) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return [];
  }

  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function sortByOrder<T extends { sortOrder: number; label: string }>(values: T[]) {
  return [...values].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }

    return left.label.localeCompare(right.label);
  });
}

function getOperationsContent(optionContent: unknown) {
  return asRecord(asRecord(optionContent)?.operations);
}

function getPricingContent(optionContent: unknown) {
  return asRecord(asRecord(optionContent)?.pricing);
}

export function parsePickupZonesSetting(value: unknown): SuperAdminPickupZone[] {
  const parsed = superAdminPickupZonesSchema.safeParse(
    typeof value === 'string' ? parseJsonValue(value) : value
  );

  return parsed.success ? sortByOrder(parsed.data) : [];
}

export function parseReusableDatePlansSetting(value: unknown): SuperAdminReusableDatePlan[] {
  const parsed = superAdminReusableDatePlansSchema.safeParse(
    typeof value === 'string' ? parseJsonValue(value) : value
  );

  return parsed.success ? sortByOrder(parsed.data) : [];
}

export function parseAgeRangesSetting(value: unknown): SuperAdminAgeRange[] {
  const parsed = superAdminAgeRangesSchema.safeParse(
    typeof value === 'string' ? parseJsonValue(value) : value
  );

  return parsed.success ? sortByOrder(parsed.data) : [];
}

export function parseSeasonPresetsSetting(value: unknown): SuperAdminSeasonPreset[] {
  const parsed = superAdminSeasonPresetsSchema.safeParse(
    typeof value === 'string' ? parseJsonValue(value) : value
  );

  return parsed.success ? sortByOrder(parsed.data) : [];
}

export function serializePickupZonesSetting(value: unknown) {
  return JSON.stringify(sortByOrder(superAdminPickupZonesSchema.parse(value)));
}

export function serializeReusableDatePlansSetting(value: unknown) {
  return JSON.stringify(sortByOrder(superAdminReusableDatePlansSchema.parse(value)));
}

export function serializeAgeRangesSetting(value: unknown) {
  return JSON.stringify(sortByOrder(superAdminAgeRangesSchema.parse(value)));
}

export function serializeSeasonPresetsSetting(value: unknown) {
  return JSON.stringify(sortByOrder(superAdminSeasonPresetsSchema.parse(value)));
}

export function getOptionPickupZoneIds(optionContent: unknown) {
  const ops = getOperationsContent(optionContent);
  const fromSelections = Array.isArray(ops?.pickupZoneSelections)
    ? (ops.pickupZoneSelections as unknown[])
        .map((s) => {
          const rec = s && typeof s === 'object' ? (s as Record<string, unknown>) : null;
          return typeof rec?.zoneId === 'string' && rec.zoneId.trim() ? rec.zoneId.trim() : null;
        })
        .filter((id): id is string => id !== null)
    : [];
  const fromIds = asStringList(ops?.pickupZoneIds);
  return [...new Set([...fromSelections, ...fromIds])];
}

export function getOptionPickupAreas(optionContent: unknown) {
  const logistics = asRecord(getOperationsContent(optionContent)?.logistics);
  if (!Array.isArray(logistics?.pickupAreas)) return [];

  return logistics.pickupAreas
    .map((entry) => asRecord(entry))
    .filter((entry): entry is Record<string, unknown> => Boolean(entry))
    .filter((entry) => asString(entry.label) || asString(entry.address));
}

export function getOptionPickupCoverageCount(optionContent: unknown) {
  const pickupZoneCount = getOptionPickupZoneIds(optionContent).length;
  const pickupAreaCount = getOptionPickupAreas(optionContent).length;
  return pickupZoneCount + pickupAreaCount;
}

export function hasOptionPickupCoverage(optionContent: unknown) {
  return getOptionPickupCoverageCount(optionContent) > 0;
}

export function getOptionReusableDatePlanIds(optionContent: unknown) {
  return [...new Set(asStringList(getOperationsContent(optionContent)?.datePlanIds))];
}

export function getOptionAgeRangeIds(optionContent: unknown) {
  const pricing = getPricingContent(optionContent);
  const operations = getOperationsContent(optionContent);
  const travelerTypePricing = Array.isArray(pricing?.travelerTypePricing)
    ? pricing.travelerTypePricing
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];

  return [
    ...new Set([
      ...asStringList(pricing?.ageRangeIds),
      ...asStringList(operations?.ageRangeIds),
      ...travelerTypePricing
        .map((item) => asString(item.ageRangeId) ?? asString(item.travelerType))
        .filter((item): item is string => Boolean(item)),
    ]),
  ];
}

export function getOptionSeasonPresetIds(optionContent: unknown) {
  return [...new Set(asStringList(getOperationsContent(optionContent)?.seasonPresetIds))];
}

export function getResolvedOptionPickupZones(optionContent: unknown) {
  return parsePickupZonesSetting(getOperationsContent(optionContent)?.pickupZones);
}

export function getResolvedOptionReusableDatePlans(optionContent: unknown) {
  return parseReusableDatePlansSetting(getOperationsContent(optionContent)?.datePlans);
}

export function getResolvedOptionAgeRanges(optionContent: unknown) {
  const pricing = getPricingContent(optionContent);
  const operations = getOperationsContent(optionContent);
  return parseAgeRangesSetting(pricing?.ageRanges ?? operations?.ageRanges);
}

export function getResolvedOptionSeasonPresets(optionContent: unknown) {
  return parseSeasonPresetsSetting(getOperationsContent(optionContent)?.seasonPresets);
}

export function isPickupEnabledFromMeetingOverride(
  meetingOverride: unknown,
  meetingPoint?: unknown
) {
  const override = asRecord(meetingOverride);
  if (override?.pickupOverrideEnabled === true) {
    return true;
  }

  const summary = asString(meetingPoint) ?? asString(override?.label);
  return Boolean(summary && /pickup/i.test(summary));
}

export function buildOptionSystemQuestions(optionContent: unknown, pickupEnabled: boolean) {
  if (!pickupEnabled) {
    return [];
  }

  const pickupZoneIds = getOptionPickupZoneIds(optionContent);

  return [
    {
      question: SYSTEM_PICKUP_ZONE_QUESTION,
      required: true,
      system: true,
      detail:
        pickupZoneIds.length > 0
          ? `${pickupZoneIds.length} pickup zone option(s) available`
          : 'Pickup zone options still need assignment',
    },
    {
      question: SYSTEM_HOTEL_NAME_QUESTION,
      required: true,
      system: true,
      detail: 'Collected automatically whenever pickup is enabled',
    },
    {
      question: SYSTEM_HOTEL_ADDRESS_QUESTION,
      required: true,
      system: true,
      detail: 'Collected automatically whenever pickup is enabled',
    },
  ];
}
