import { tourStudioStepDefinitions } from '@sealand/catalog-types';
import type { AdminGatewayCatalogVersionRecord } from '@sealand/admin-sdk';
import type {
  SuperAdminAgeRange,
  SuperAdminPickupZone,
  SuperAdminReusableDatePlan,
  SuperAdminSeasonPreset,
} from '@sealand/validation';

import { fetchAdminGateway } from './admin-gateway';
import {
  summarizeAvailabilityRules,
  type DerivedAvailabilitySummary,
} from './availability-rule-engine';
import {
  evaluateTourPublishReadiness,
  type TourPublishReadinessReport,
} from './tour-publish-readiness';
import {
  buildOptionSystemQuestions,
  getOptionAgeRangeIds,
  getOptionPickupZoneIds,
  getOptionReusableDatePlanIds,
  getOptionSeasonPresetIds,
  isPickupEnabledFromMeetingOverride,
} from './operational-master-data';
import {
  buildAuthoringFieldMappingReport,
  normalizeTourStudioPayloadForAuthoring,
  type FieldMappingReport,
  type NormalizedTourAuthoringModel,
} from './tour-authoring-normalizers';
import { resolveOptionContent } from './option-content';
import { getOperationalMasterData } from './super-admin-control-data';
import {
  type ReadinessState,
  type SuperAdminTourRecord,
  listSuperAdminTours,
} from './super-admin-data';

interface PublicTourDetailRecord {
  id: string;
  title: string;
  slug?: string | null;
  description?: string | null;
  subtitle?: string | null;
  status?: string | null;
  price?: number | null;
  adultPrice?: number | null;
  childPrice?: number | null;
  infantPrice?: number | null;
  adultDiscount?: number | null;
  childDiscount?: number | null;
  infantDiscount?: number | null;
  basePriceDiscount?: number | null;
  otaPrice?: number | null;
  currency?: string | null;
  capacity?: number | null;
  durationText?: string | null;
  durationHours?: number | null;
  pricingType?: string | null;
  isFeatured?: boolean | null;
  isGroupPackage?: boolean | null;
  comboDiscount?: number | null;
  badge?: string | null;
  customTag?: string | null;
  mainImage?: string | null;
  gallery?: string[] | null;
  highlights?: string[] | null;
  includes?: string[] | null;
  excludes?: string[] | null;
  importantInfo?: string[] | null;
  itinerary?: unknown;
  meetingInfo?: unknown;
  guideInfo?: unknown;
  bookingQuestions?: unknown;
  addons?: unknown;
  tourContent?: unknown;
  categoryId?: string | null;
  locationId?: string | null;
  category?: { id?: string | null; name?: string | null } | null;
  location?: { id?: string | null; name?: string | null } | null;
  videoUrl?: string | null;
  verticalVideo?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  updatedAt?: string | null;
  versions?: AdminGatewayCatalogVersionRecord[] | null;
}

interface AdminGatewayTourOptionRecord {
  id: string;
  tourId: string;
  title: string;
  description?: string | null;
  price?: number | null;
  childPrice?: number | null;
  infantPrice?: number | null;
  originalPrice?: number | null;
  discountPct?: number | null;
  pricingType?: string | null;
  isPopular?: boolean | null;
  isDefault?: boolean | null;
  greetingLang?: string | null;
  meetingPoint?: string | null;
  cancellationHrs?: number | null;
  reserveNowPay?: boolean | null;
  sortOrder?: number | null;
  status?: string | null;
  languages?: string[] | null;
  timeSlots?: string[] | null;
  summaryBullets?: string[] | null;
  availabilityNote?: string | null;
  meetingOverride?: unknown;
  pricingTiers?: unknown;
  scheduleRules?: unknown;
  capacityRules?: unknown;
  policyOverrides?: unknown;
  optionContent?: unknown;
  updatedAt?: string | null;
}

interface CategoryRecord {
  id: string;
  name: string;
}

interface LocationRecord {
  id: string;
  name: string;
  country?: string | null;
}

interface DestinationRecord {
  id: string;
  name: string;
}

interface DestinationsResponse {
  destinations: DestinationRecord[];
}

export interface TourEditorCategoryOption {
  id: string;
  name: string;
}

export interface TourEditorLocationOption {
  id: string;
  name: string;
  country: string | null;
}

export interface TourEditorDestinationOption {
  id: string;
  name: string;
}

export interface TourEditorQuestion {
  question: string;
  required: boolean;
}

export type TourEditorAddonPricingMode = 'per_person' | 'per_booking' | 'quantity_based';
type TourEditorLateArrivalPolicy = 'allow_join_if_possible' | 'contact_support' | 'no_show';

export interface TourEditorAddon {
  id?: string;
  label: string;
  price: number;
  pricingMode: TourEditorAddonPricingMode;
}

export interface TourEditorReferenceData {
  categories: TourEditorCategoryOption[];
  locations: TourEditorLocationOption[];
  destinations: TourEditorDestinationOption[];
}

export interface StudioStep {
  id: string;
  label: string;
  summary: string;
  state: ReadinessState;
}

export interface TourStudioAlert {
  tone: ReadinessState;
  message: string;
}

export interface TourStudioOptionCard {
  id: string;
  title: string;
  variantLabel: string | null;
  optionType: string | null;
  description: string | null;
  status: string;
  price: number;
  childPrice: number | null;
  infantPrice: number | null;
  originalPrice: number | null;
  discountPct: number | null;
  pricingType: string;
  priceLabel: string;
  readinessScore: number;
  state: ReadinessState;
  isDefault: boolean;
  isPopular: boolean;
  reserveNowPay: boolean;
  sortOrder: number | null;
  greetingLang: string | null;
  availabilityNote: string | null;
  scheduleSummary: string;
  recurrenceSummary: string;
  blackoutSummary: string;
  capacitySummary: string;
  policySummary: string;
  languageSummary: string;
  meetingSummary: string;
  cancellationSummary: string;
  merchandisingBadges: string[];
  languages: string[];
  timeSlots: string[];
  summaryBullets: string[];
  meetingPoint: string | null;
  meetingOverride: Record<string, unknown> | null;
  pricingTiers: Array<Record<string, unknown>>;
  scheduleRules: Record<string, unknown> | null;
  capacityRules: Record<string, unknown> | null;
  policyOverrides: Record<string, unknown> | null;
  optionContent: Record<string, unknown> | null;
  cancellationHrs: number | null;
  differenceSummary: string[];
  updatedLabel: string;
  nextAction: string;
}

export interface SuperAdminTourStudio {
  tour: SuperAdminTourRecord;
  slug: string | null;
  subtitle: string | null;
  status: string;
  price: number;
  adultPrice: number | null;
  childPrice: number | null;
  infantPrice: number | null;
  adultDiscount: number | null;
  childDiscount: number | null;
  infantDiscount: number | null;
  basePriceDiscount: number | null;
  otaPrice: number | null;
  currency: string;
  capacity: number | null;
  durationText: string | null;
  durationHours: number | null;
  pricingType: string | null;
  isFeatured: boolean;
  isGroupPackage: boolean;
  comboDiscount: number | null;
  categoryId: string | null;
  locationId: string | null;
  destinationId: string | null;
  description: string | null;
  heroImage: string | null;
  gallery: string[];
  badge: string | null;
  customTag: string | null;
  videoUrl: string | null;
  verticalVideo: string | null;
  startDate: string | null;
  endDate: string | null;
  highlights: string[];
  includes: string[];
  excludes: string[];
  importantInfo: string[];
  activeOptionsCount: number;
  fromPriceSummary: string;
  aggregatedLanguageSummary: string;
  aggregatedLogisticsSummary: string;
  aggregatedCancellationSummary: string;
  guideLanguages: string[];
  itineraryStops: string[];
  itineraryDraft: Array<Record<string, unknown>>;
  meetingMode: string;
  meetingPointsCount: number;
  pickupSummary: string | null;
  bookingQuestionsCount: number;
  bookingQuestions: TourEditorQuestion[];
  addonsCount: number;
  addons: TourEditorAddon[];
  badges: string[];
  blockers: string[];
  warnings: string[];
  steps: StudioStep[];
  options: TourStudioOptionCard[];
  previewSurfaces: string[];
  releaseFacts: { label: string; value: string }[];
  versions: AdminGatewayCatalogVersionRecord[];
  tourContent: Record<string, unknown> | null;
  guideInfo: Record<string, unknown> | null;
  meetingInfo: Record<string, unknown> | null;
  normalizedAuthoring: NormalizedTourAuthoringModel;
  publishReadiness: TourPublishReadinessReport;
  fieldMappingReport: FieldMappingReport;
  categories: TourEditorCategoryOption[];
  locations: TourEditorLocationOption[];
  destinations: TourEditorDestinationOption[];
  pickupZones: SuperAdminPickupZone[];
  datePlans: SuperAdminReusableDatePlan[];
  ageRanges: SuperAdminAgeRange[];
  seasonPresets: SuperAdminSeasonPreset[];
}

export interface OptionsStudioWorkspace {
  tours: SuperAdminTourRecord[];
  selectedTour: SuperAdminTourRecord;
  options: TourStudioOptionCard[];
  selectedOption: TourStudioOptionCard;
  alerts: TourStudioAlert[];
  summary: {
    total: number;
    defaultCount: number;
    popularCount: number;
    readyCount: number;
    averageReadiness: number;
  };
}

export interface ReleaseConsoleData {
  ready: SuperAdminTourRecord[];
  review: SuperAdminTourRecord[];
  blocked: SuperAdminTourRecord[];
}

export async function getTourEditorReferenceData(): Promise<TourEditorReferenceData> {
  const [categories, locations, destinationsResponse] = await Promise.all([
    fetchAdminGateway<CategoryRecord[]>('/api/categories').catch(() => []),
    fetchAdminGateway<LocationRecord[]>('/api/locations').catch(() => []),
    fetchAdminGateway<DestinationsResponse>('/api/destinations?page=1&limit=200').catch(() => ({
      destinations: [],
    })),
  ]);

  return {
    categories: categories.map((category) => ({ id: category.id, name: category.name })),
    locations: locations.map((location) => ({
      id: location.id,
      name: location.name,
      country: location.country ?? null,
    })),
    destinations: destinationsResponse.destinations.map((destination) => ({
      id: destination.id,
      name: destination.name,
    })),
  };
}

export function createEmptyOptionCard(
  partial?: Partial<TourStudioOptionCard>
): TourStudioOptionCard {
  return {
    id: partial?.id ?? '',
    title: partial?.title ?? '',
    variantLabel: partial?.variantLabel ?? null,
    optionType: partial?.optionType ?? null,
    description: partial?.description ?? null,
    status: partial?.status ?? 'draft',
    price: partial?.price ?? 0,
    childPrice: partial?.childPrice ?? null,
    infantPrice: partial?.infantPrice ?? null,
    originalPrice: partial?.originalPrice ?? null,
    discountPct: partial?.discountPct ?? null,
    pricingType: partial?.pricingType ?? 'PER_PERSON',
    priceLabel: partial?.priceLabel ?? 'Pricing needs review',
    readinessScore: partial?.readinessScore ?? 18,
    state: partial?.state ?? 'blocked',
    isDefault: partial?.isDefault ?? false,
    isPopular: partial?.isPopular ?? false,
    reserveNowPay: partial?.reserveNowPay ?? true,
    sortOrder: partial?.sortOrder ?? null,
    greetingLang: partial?.greetingLang ?? null,
    availabilityNote: partial?.availabilityNote ?? null,
    scheduleSummary: partial?.scheduleSummary ?? 'Schedule needed',
    recurrenceSummary: partial?.recurrenceSummary ?? 'No recurrence model',
    blackoutSummary: partial?.blackoutSummary ?? 'No blackout rules',
    capacitySummary: partial?.capacitySummary ?? 'Capacity model needed',
    policySummary: partial?.policySummary ?? 'Policy setup needed',
    languageSummary: partial?.languageSummary ?? 'Language setup needed',
    meetingSummary: partial?.meetingSummary ?? 'Meeting setup needed',
    cancellationSummary: partial?.cancellationSummary ?? 'Cancellation summary needed',
    merchandisingBadges: partial?.merchandisingBadges ?? [],
    languages: partial?.languages ?? [],
    timeSlots: partial?.timeSlots ?? [],
    summaryBullets: partial?.summaryBullets ?? [],
    meetingPoint: partial?.meetingPoint ?? null,
    meetingOverride: partial?.meetingOverride ?? null,
    pricingTiers: partial?.pricingTiers ?? [],
    scheduleRules: partial?.scheduleRules ?? null,
    capacityRules: partial?.capacityRules ?? null,
    policyOverrides: partial?.policyOverrides ?? null,
    optionContent: partial?.optionContent ?? null,
    cancellationHrs: partial?.cancellationHrs ?? null,
    differenceSummary: partial?.differenceSummary ?? [],
    updatedLabel: partial?.updatedLabel ?? 'Not saved yet',
    nextAction:
      partial?.nextAction ?? 'Complete identity, pricing, and schedule details before publish.',
  };
}

function formatCurrency(amount: number, currency = 'TRY') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPriceLabel(
  amount?: number | null,
  childPrice?: number | null,
  infantPrice?: number | null,
  originalPrice?: number | null,
  currency?: string | null,
  pricingContent?: Record<string, unknown> | null
) {
  if (!amount || amount <= 0) {
    return 'Pricing needs review';
  }

  const effectiveCurrency = currency ?? 'TRY';
  const travelerPricingRows = asRecordArray(pricingContent?.travelerTypePricing);
  const travelerPricing = new Map<string, { label: string; price: number | null }>();

  for (const row of travelerPricingRows) {
    const travelerType = asString(row.travelerType ?? row.ageRangeId);
    if (!travelerType) continue;

    travelerPricing.set(travelerType, {
      label: asString(row.label) ?? humanizeLabel(travelerType),
      price: asNumber(row.price),
    });
  }

  const formatTravelerPrice = (travelerType: string, fallbackPrice?: number | null) => {
    const configured = travelerPricing.get(travelerType);
    const effectivePrice = configured?.price ?? fallbackPrice ?? null;
    if (effectivePrice === null) return null;

    const label = (configured?.label ?? humanizeLabel(travelerType)).toLowerCase();
    return effectivePrice === 0
      ? `${label} free`
      : `${label} ${formatCurrency(effectivePrice, effectiveCurrency)}`;
  };

  const base = formatCurrency(amount, effectiveCurrency);
  const extras = [
    formatTravelerPrice('child', childPrice),
    formatTravelerPrice('infant', infantPrice),
    formatTravelerPrice('senior'),
    formatTravelerPrice('youth'),
    originalPrice && originalPrice > amount
      ? `was ${formatCurrency(originalPrice, effectiveCurrency)}`
      : null,
  ].filter(Boolean);

  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function humanizeLabel(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractItineraryRows(itinerary: unknown) {
  return asRecordArray(itinerary);
}

function extractItineraryStops(itinerary: unknown) {
  return extractItineraryRows(itinerary)
    .map((record, index) => {
      return (
        asString(record.title) ??
        asString(record.label) ??
        asString(record.description) ??
        `Stop ${index + 1}`
      );
    })
    .slice(0, 8);
}

function extractTourContent(detail: PublicTourDetailRecord) {
  return asRecord(detail.tourContent);
}

function extractTaxonomyContent(detail: PublicTourDetailRecord) {
  return asRecord(extractTourContent(detail)?.taxonomy);
}

function extractDestinationId(detail: PublicTourDetailRecord) {
  return asString(extractTaxonomyContent(detail)?.destinationId);
}

export interface DerivedTourOperationalSummary {
  activeOptionsCount: number;
  lowestActivePrice: number;
  fromPriceSummary: string;
  lowestActiveAdultPrice: number | null;
  lowestActiveChildPrice: number | null;
  lowestActiveInfantPrice: number | null;
  lowestActivePricingType: string | null;
  aggregatedLanguageSummary: string;
  aggregatedLogisticsSummary: string;
  aggregatedCancellationSummary: string;
  defaultCapacity: number | null;
  guideLanguages: string[];
  meetingMode: string;
  meetingPointsCount: number;
  pickupSummary: string | null;
  bookingQuestionsCount: number;
  bookingQuestions: TourEditorQuestion[];
  addonsCount: number;
  addons: TourEditorAddon[];
  guideInfo: Record<string, unknown> | null;
  meetingInfo: Record<string, unknown> | null;
}

function dedupeByKey<T>(values: T[], getKey: (value: T) => string | null) {
  const seen = new Set<string>();
  const deduped: T[] = [];

  for (const value of values) {
    const key = getKey(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(value);
  }

  return deduped;
}

type LanguageModeSummary = {
  language: string;
  inPerson: boolean;
  audio: boolean;
  written: boolean;
};

function getOptionLanguageModes(optionContent: unknown): LanguageModeSummary[] {
  const guestExperience = resolveOptionContent(asRecord(optionContent)).guestExperience;
  return asRecordArray(guestExperience?.languageModes)
    .map((row) => {
      const language = asString(row.language);
      if (!language) return null;
      return {
        language,
        inPerson: row.inPerson === true || row.inPerson === 'true',
        audio: row.audio === true || row.audio === 'true',
        written: row.written === true || row.written === 'true',
      };
    })
    .filter((row): row is LanguageModeSummary => Boolean(row));
}

function hasLanguageCoverage(
  option: Pick<AdminGatewayTourOptionRecord, 'languages' | 'optionContent'>
) {
  return (
    asStringList(option.languages).length > 0 ||
    getOptionLanguageModes(option.optionContent).length > 0
  );
}

function formatLanguageSummary(
  option: Pick<AdminGatewayTourOptionRecord, 'languages' | 'optionContent'>
) {
  const languageModes = getOptionLanguageModes(option.optionContent);
  if (languageModes.length > 0) {
    return languageModes
      .map((mode) => {
        const channels = [
          mode.inPerson ? 'in-person' : null,
          mode.audio ? 'audio' : null,
          mode.written ? 'written' : null,
        ].filter((value): value is string => Boolean(value));
        return channels.length > 0
          ? `${mode.language} (${channels.join(', ')})`
          : `${mode.language} (informational)`;
      })
      .join(', ');
  }

  const languages = asStringList(option.languages);
  return languages.length > 0 ? languages.join(', ') : 'Language setup needed';
}

function getOptionQuestionRows(
  option: Pick<TourStudioOptionCard, 'meetingOverride' | 'meetingPoint' | 'optionContent'>
): TourEditorQuestion[] {
  const guestExperience = resolveOptionContent(option.optionContent).guestExperience;
  const requiredQuestions = asRecordArray(guestExperience?.requiredQuestions).map((row) => ({
    question: asString(row.question) ?? '',
    required: true,
  }));
  const conditionalQuestions = asRecordArray(guestExperience?.conditionalQuestions).map((row) => ({
    question: asString(row.question) ?? '',
    required: false,
  }));
  const systemQuestions = buildOptionSystemQuestions(
    option.optionContent,
    isPickupEnabledFromMeetingOverride(option.meetingOverride, option.meetingPoint)
  ).map((row) => ({
    question: row.question,
    required: row.required,
  }));

  return dedupeByKey(
    [...requiredQuestions, ...conditionalQuestions, ...systemQuestions].filter(
      (row) => row.question.length > 0
    ),
    (row) => row.question.trim().toLowerCase()
  );
}

function getOptionAddonRows(
  option: Pick<TourStudioOptionCard, 'optionContent'>
): TourEditorAddon[] {
  const guestExperience = resolveOptionContent(option.optionContent).guestExperience;
  const addonRows = asRecordArray(guestExperience?.addons)
    .map((row): TourEditorAddon | null => {
      const label = asString(row.label);
      if (!label) return null;

      const addon: TourEditorAddon = {
        label,
        price: asNumber(row.amount ?? row.price) ?? 0,
        pricingMode: normalizeOptionAddonPricingMode(row.pricingMode ?? row.perPerson),
      };
      const id = asString(row.id);

      if (id) {
        addon.id = id;
      }

      return addon;
    })
    .filter((row): row is TourEditorAddon => Boolean(row));

  return dedupeByKey(
    addonRows,
    (row) => `${row.label.trim().toLowerCase()}::${row.price}::${row.pricingMode}`
  );
}

function normalizeOptionAddonPricingMode(value: unknown): TourEditorAddonPricingMode {
  if (typeof value === 'boolean') {
    return value ? 'per_person' : 'per_booking';
  }

  const normalized = asString(value)?.toLowerCase() ?? '';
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

function getOptionMeetingAddress(
  option: Pick<TourStudioOptionCard, 'meetingPoint' | 'meetingOverride'>
) {
  return asString(option.meetingPoint) ?? asString(asRecord(option.meetingOverride)?.address);
}

function isPickupEnabled(option: Pick<TourStudioOptionCard, 'meetingOverride' | 'meetingPoint'>) {
  return isPickupEnabledFromMeetingOverride(option.meetingOverride, option.meetingPoint);
}

function getOptionPickupZoneCount(option: Pick<TourStudioOptionCard, 'optionContent'>) {
  return getOptionPickupZoneIds(option.optionContent).length;
}

function getOptionCapacityMax(option: Pick<TourStudioOptionCard, 'capacityRules'>) {
  return asNumber(asRecord(option.capacityRules)?.maxGuests);
}

export function deriveTourOperationalSummary(
  options: TourStudioOptionCard[],
  currency = 'TRY'
): DerivedTourOperationalSummary {
  const activeOptions = options.filter((option) => option.status.toLowerCase() !== 'inactive');
  const pricedActiveOptions = activeOptions
    .filter((option) => option.price > 0)
    .sort((left, right) => left.price - right.price);
  const sourceOption =
    pricedActiveOptions[0] ??
    activeOptions.find((option) => option.isDefault) ??
    activeOptions[0] ??
    options.find((option) => option.isDefault) ??
    options[0] ??
    null;

  const meetingAddresses = dedupeByKey(
    activeOptions
      .map((option) => getOptionMeetingAddress(option))
      .filter((value): value is string => Boolean(value)),
    (value) => value.trim().toLowerCase()
  );
  const pickupEnabledCount = activeOptions.filter((option) => isPickupEnabled(option)).length;
  const pickupZoneCount = activeOptions.reduce(
    (sum, option) => sum + getOptionPickupZoneCount(option),
    0
  );
  const guideLanguages = dedupeByKey(
    activeOptions.flatMap((option) => option.languages).filter((value) => value.trim().length > 0),
    (value) => value.trim().toLowerCase()
  );
  const bookingQuestions = dedupeByKey(
    activeOptions.flatMap((option) => getOptionQuestionRows(option)),
    (question) => question.question.trim().toLowerCase()
  );
  const addons = dedupeByKey(
    activeOptions.flatMap((option) => getOptionAddonRows(option)),
    (addon) => `${addon.label.trim().toLowerCase()}::${addon.price}::${addon.pricingMode}`
  );
  const meetingMode =
    pickupEnabledCount > 0 && meetingAddresses.length > 0
      ? 'Meeting and pickup vary by option'
      : pickupEnabledCount > 0
        ? 'Pickup managed per option'
        : meetingAddresses.length > 1
          ? 'Meeting points vary by option'
          : meetingAddresses.length === 1
            ? 'Meeting point'
            : 'Option logistics pending';
  const pickupSummary =
    pickupEnabledCount === 0
      ? null
      : pickupEnabledCount === activeOptions.length && activeOptions.length > 0
        ? pickupZoneCount > 0
          ? `Pickup available on every active option · ${pickupZoneCount} shared zone assignment(s)`
          : 'Pickup available on every active option'
        : pickupZoneCount > 0
          ? `Pickup available on ${pickupEnabledCount} active option(s) · ${pickupZoneCount} shared zone assignment(s)`
          : `Pickup available on ${pickupEnabledCount} active option(s)`;
  const meetingInfo =
    meetingAddresses.length > 0 || pickupSummary
      ? {
          meetingType:
            pickupEnabledCount > 0 && meetingAddresses.length === 0
              ? 'PICKUP_ONLY'
              : pickupEnabledCount > 0
                ? 'MEET_OR_PICKUP'
                : 'MEETING_POINT',
          pickupDetails: pickupSummary,
          meetingPoints: meetingAddresses.map((address) => ({ address })),
        }
      : null;
  const guideInfo =
    guideLanguages.length > 0
      ? {
          supportedLangs: guideLanguages.map((language) => ({
            language,
            inPerson: true,
            audio: false,
            written: false,
          })),
        }
      : null;
  const fromPriceSummary =
    sourceOption && sourceOption.price > 0
      ? `From ${formatCurrency(sourceOption.price, currency)}`
      : 'Price pending from options';
  const aggregatedLanguageSummary =
    activeOptions.length === 0
      ? 'No active options'
      : guideLanguages.length > 0
        ? guideLanguages.join(', ')
        : 'No operational languages configured';
  const aggregatedLogisticsSummary =
    activeOptions.length === 0
      ? 'No active options'
      : [meetingMode, pickupSummary].filter((part): part is string => Boolean(part)).join(' · ');
  const normalizedCancellationRules = dedupeByKey(
    activeOptions
      .map((option) => {
        const cancellationHours = getEffectiveCancellationHours(option);
        if (cancellationHours !== null) {
          return `Free cancellation until ${cancellationHours}h before start`;
        }

        return null;
      })
      .filter((value): value is string => Boolean(value)),
    (value) => value.toLowerCase()
  );
  const aggregatedCancellationSummary =
    activeOptions.length === 0
      ? 'No active options'
      : normalizedCancellationRules.length === 0
        ? 'Cancellation policy pending by option'
        : normalizedCancellationRules.length === 1
          ? normalizedCancellationRules[0]
          : 'Cancellation policy varies by option';

  return {
    activeOptionsCount: activeOptions.length,
    lowestActivePrice: sourceOption?.price ?? 0,
    fromPriceSummary,
    lowestActiveAdultPrice: sourceOption?.price ?? null,
    lowestActiveChildPrice: sourceOption?.childPrice ?? null,
    lowestActiveInfantPrice: sourceOption?.infantPrice ?? null,
    lowestActivePricingType: asString(sourceOption?.pricingType),
    aggregatedLanguageSummary,
    aggregatedLogisticsSummary,
    aggregatedCancellationSummary,
    defaultCapacity:
      getOptionCapacityMax(sourceOption ?? { capacityRules: null }) ??
      activeOptions.map((option) => getOptionCapacityMax(option)).find((value) => value !== null) ??
      null,
    guideLanguages,
    meetingMode,
    meetingPointsCount: meetingAddresses.length,
    pickupSummary,
    bookingQuestionsCount: bookingQuestions.length,
    bookingQuestions,
    addonsCount: addons.length,
    addons,
    guideInfo,
    meetingInfo,
  };
}

function getScheduleRules(option: AdminGatewayTourOptionRecord | TourStudioOptionCard) {
  return asRecord(option.scheduleRules);
}

function getCapacityRules(option: AdminGatewayTourOptionRecord | TourStudioOptionCard) {
  return asRecord(option.capacityRules);
}

function getPolicyOverrides(option: AdminGatewayTourOptionRecord | TourStudioOptionCard) {
  return asRecord(option.policyOverrides);
}

function normalizeLateArrivalPolicy(value: unknown): TourEditorLateArrivalPolicy | null {
  const normalized = asString(value)?.toLowerCase() ?? '';
  if (!normalized) return null;

  if (
    normalized === 'allow_join_if_possible' ||
    normalized === 'allow-join-if-possible' ||
    normalized === 'allow_join' ||
    normalized.includes('join if possible') ||
    normalized.includes('grace')
  ) {
    return 'allow_join_if_possible';
  }

  if (
    normalized === 'contact_support' ||
    normalized === 'contact-support' ||
    normalized === 'contact_required' ||
    normalized.includes('contact')
  ) {
    return 'contact_support';
  }

  if (
    normalized === 'no_show' ||
    normalized === 'no-show' ||
    normalized.includes('missed') ||
    normalized.includes('boarding closes') ||
    normalized.includes('no refund') ||
    normalized.includes('closed')
  ) {
    return 'no_show';
  }

  return null;
}

function getEffectiveCancellationHours(
  option: AdminGatewayTourOptionRecord | TourStudioOptionCard
) {
  if (typeof option.cancellationHrs === 'number') {
    return option.cancellationHrs;
  }

  return asNumber(asRecord(option.policyOverrides)?.freeCancelHours);
}

function getAvailabilitySummary(option: AdminGatewayTourOptionRecord, days = 42) {
  return summarizeAvailabilityRules(option, { days });
}

function hasStructuredSchedule(option: AdminGatewayTourOptionRecord) {
  return getAvailabilitySummary(option).hasRuleCoverage;
}

function hasCapacityCoverage(option: AdminGatewayTourOptionRecord) {
  const rules = getCapacityRules(option);
  if (!rules) return false;

  return Boolean(
    asNumber(rules.maxGuests) !== null ||
    asNumber(rules.minGuests) !== null ||
    asNumber(rules.perBookingMax) !== null ||
    asNumber(rules.releaseWindowHours) !== null ||
    asRecordArray(rules.slotOverrides).length > 0
  );
}

function hasPolicyCoverage(option: AdminGatewayTourOptionRecord) {
  return Boolean(getPolicyOverrides(option) || typeof option.cancellationHrs === 'number');
}

function buildRecurrenceSummary(option: AdminGatewayTourOptionRecord) {
  return getAvailabilitySummary(option).recurrenceSummary;
}

function buildBlackoutSummary(option: AdminGatewayTourOptionRecord) {
  return getAvailabilitySummary(option).blackoutSummary;
}

function buildCapacitySummary(option: AdminGatewayTourOptionRecord) {
  return getAvailabilitySummary(option).capacitySummary;
}

function buildPolicySummary(option: AdminGatewayTourOptionRecord) {
  const rules = getPolicyOverrides(option);
  const cancellationHours = getEffectiveCancellationHours(option);
  if (!rules && cancellationHours === null) return 'Policy setup needed';

  const noteCount = [
    rules?.weatherPolicy,
    rules?.childPolicy,
    rules?.accessibilityPolicy,
    normalizeLateArrivalPolicy(rules?.lateArrivalPolicy) ?? asString(rules?.lateArrivalPolicy),
    rules?.reschedulePolicy,
    rules?.privateBookingPolicy,
  ].filter((value) => asString(value)).length;

  if (cancellationHours !== null) {
    return `Free cancellation until ${cancellationHours}h before start`;
  }

  if (noteCount > 0) {
    return `${noteCount} policy rule${noteCount === 1 ? '' : 's'} configured`;
  }

  return 'Policy details drafted';
}

function enrichOptionContentWithOperationalMasterData(
  optionContent: unknown,
  masterData: {
    pickupZones: SuperAdminPickupZone[];
    datePlans: SuperAdminReusableDatePlan[];
    ageRanges: SuperAdminAgeRange[];
    seasonPresets: SuperAdminSeasonPreset[];
  }
) {
  const raw = asRecord(optionContent);
  const pricing = asRecord(raw?.pricing);
  const operations = asRecord(raw?.operations);
  const pickupZoneIds = getOptionPickupZoneIds(optionContent);
  const datePlanIds = getOptionReusableDatePlanIds(optionContent);
  const ageRangeIds = getOptionAgeRangeIds(optionContent);
  const seasonPresetIds = getOptionSeasonPresetIds(optionContent);

  return {
    ...(raw ?? {}),
    pricing: {
      ...(pricing ?? {}),
      ageRangeIds,
      ageRanges: masterData.ageRanges.filter((ageRange) => ageRangeIds.includes(ageRange.id)),
    },
    operations: {
      ...(operations ?? {}),
      pickupZoneIds,
      datePlanIds,
      ageRangeIds,
      seasonPresetIds,
      pickupZones: masterData.pickupZones.filter((zone) => pickupZoneIds.includes(zone.id)),
      datePlans: masterData.datePlans.filter((plan) => datePlanIds.includes(plan.id)),
      ageRanges: masterData.ageRanges.filter((ageRange) => ageRangeIds.includes(ageRange.id)),
      seasonPresets: masterData.seasonPresets.filter((preset) =>
        seasonPresetIds.includes(preset.id)
      ),
    },
  };
}

function hasMeetingCoverage(option: AdminGatewayTourOptionRecord) {
  const meetingOverride = asRecord(option.meetingOverride);
  const pickupEnabled = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const pickupZoneIds = getOptionPickupZoneIds(option.optionContent);

  if (pickupEnabled) {
    return pickupZoneIds.length > 0;
  }

  return Boolean(asString(option.meetingPoint) || asString(meetingOverride?.address));
}

function getOptionReadiness(
  option: AdminGatewayTourOptionRecord,
  availabilitySummary: DerivedAvailabilitySummary = getAvailabilitySummary(option)
) {
  const checks = [
    { label: 'Identity', pass: Boolean(asString(option.title)) },
    { label: 'Price', pass: typeof option.price === 'number' && option.price > 0 },
    { label: 'Summary', pass: asStringList(option.summaryBullets).length > 0 },
    {
      label: 'Schedule',
      pass: availabilitySummary.hasRuleCoverage,
    },
    {
      label: 'Language',
      pass: hasLanguageCoverage(option),
    },
    {
      label: 'Capacity',
      pass: hasCapacityCoverage(option),
    },
    {
      label: 'Policies',
      pass: hasPolicyCoverage(option),
    },
    {
      label: 'Meeting',
      pass: hasMeetingCoverage(option),
    },
  ];

  const passed = checks.filter((check) => check.pass).length;
  const firstFailure = checks.find((check) => !check.pass)?.label ?? null;
  const score = Math.round((passed / checks.length) * 100);

  return {
    score,
    state: (score >= 84 ? 'ready' : score >= 55 ? 'watch' : 'blocked') as ReadinessState,
    nextAction: firstFailure
      ? `Finish ${firstFailure.toLowerCase()} setup before the option goes to publish review.`
      : 'Option is ready for preview and controlled publish.',
  };
}

function buildOptionDifferenceSummary(
  option: TourStudioOptionCard,
  defaultOption: TourStudioOptionCard | null
) {
  if (!defaultOption || option.id === defaultOption.id) {
    return [];
  }

  const differences: string[] = [];

  if (option.price !== defaultOption.price) {
    differences.push(
      `Price differs from default (${option.priceLabel} vs ${defaultOption.priceLabel})`
    );
  }

  if (option.languageSummary !== defaultOption.languageSummary) {
    differences.push('Language coverage differs from the default option.');
  }

  if (option.scheduleSummary !== defaultOption.scheduleSummary) {
    differences.push('Schedule setup differs from the default option.');
  }

  if (option.meetingSummary !== defaultOption.meetingSummary) {
    differences.push('Meeting setup differs from the default option.');
  }

  if (option.capacitySummary !== defaultOption.capacitySummary) {
    differences.push('Capacity controls differ from the default option.');
  }

  if (option.policySummary !== defaultOption.policySummary) {
    differences.push('Policy overrides differ from the default option.');
  }

  return differences;
}

function mapOptionCard(
  option: AdminGatewayTourOptionRecord,
  currency: string | null | undefined,
  masterData: {
    pickupZones: SuperAdminPickupZone[];
    datePlans: SuperAdminReusableDatePlan[];
    ageRanges: SuperAdminAgeRange[];
    seasonPresets: SuperAdminSeasonPreset[];
  }
): TourStudioOptionCard {
  const enrichedOptionContent = enrichOptionContentWithOperationalMasterData(
    option.optionContent,
    masterData
  );
  const resolvedOptionContent = resolveOptionContent(enrichedOptionContent);
  const identityContent = resolvedOptionContent.identity;
  const merchandisingContent = resolvedOptionContent.merchandising;
  const availabilitySummary = summarizeAvailabilityRules(
    { ...option, optionContent: enrichedOptionContent },
    { days: 42 }
  );
  const readiness = getOptionReadiness(option, availabilitySummary);
  const languageModes = getOptionLanguageModes(option.optionContent);
  const languageSet = new Set(asStringList(option.languages));
  for (const mode of languageModes) {
    languageSet.add(mode.language);
  }
  const languages = [...languageSet];
  const slots = asStringList(option.timeSlots);
  const bullets = asStringList(option.summaryBullets);
  const scheduleRules = getScheduleRules(option);
  const capacityRules = getCapacityRules(option);
  const policyOverrides = getPolicyOverrides(option);
  const pickupEnabled = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const pickupZoneCount = getOptionPickupZoneIds(enrichedOptionContent).length;
  const recurrenceSummary = availabilitySummary.recurrenceSummary;
  const blackoutSummary = availabilitySummary.blackoutSummary;
  const capacitySummary = availabilitySummary.capacitySummary;
  const policySummary = buildPolicySummary(option);
  const merchandisingBadges = [
    option.isDefault ? 'Default' : null,
    option.isPopular ? 'Popular' : null,
    option.reserveNowPay ? 'Reserve now pay later' : null,
  ].filter((item): item is string => Boolean(item));

  return {
    id: option.id,
    title: option.title,
    variantLabel:
      asString(identityContent?.variantLabel) ?? asString(merchandisingContent?.variantLabel),
    optionType: asString(identityContent?.optionType),
    description: asString(option.description),
    status: option.status ?? 'active',
    price: option.price ?? 0,
    childPrice: option.childPrice ?? null,
    infantPrice: option.infantPrice ?? null,
    originalPrice: option.originalPrice ?? null,
    discountPct: option.discountPct ?? null,
    pricingType: option.pricingType ?? 'PER_PERSON',
    priceLabel: formatPriceLabel(
      option.price,
      option.childPrice,
      option.infantPrice,
      option.originalPrice,
      currency,
      resolvedOptionContent.pricing
    ),
    readinessScore: readiness.score,
    state: readiness.state,
    isDefault: Boolean(option.isDefault),
    isPopular: Boolean(option.isPopular),
    reserveNowPay: Boolean(option.reserveNowPay),
    sortOrder: option.sortOrder ?? null,
    greetingLang: null,
    availabilityNote: asString(option.availabilityNote),
    scheduleSummary: availabilitySummary.scheduleSummary,
    recurrenceSummary,
    blackoutSummary,
    capacitySummary,
    policySummary,
    languageSummary: formatLanguageSummary(option),
    meetingSummary:
      pickupEnabled && pickupZoneCount > 0
        ? `Pickup across ${pickupZoneCount} shared zone(s)`
        : pickupEnabled
          ? 'Pickup enabled · zones missing'
          : (asString(option.meetingPoint) ??
            asString(asRecord(option.meetingOverride)?.address) ??
            'Meeting setup needed'),
    cancellationSummary:
      getEffectiveCancellationHours(option) !== null
        ? `Free cancellation until ${getEffectiveCancellationHours(option)}h before start`
        : 'Cancellation summary needed',
    merchandisingBadges,
    languages,
    timeSlots: slots,
    summaryBullets: bullets,
    meetingPoint: asString(option.meetingPoint),
    meetingOverride: asRecord(option.meetingOverride),
    pricingTiers: asRecordArray(option.pricingTiers),
    scheduleRules,
    capacityRules,
    policyOverrides,
    optionContent: asRecord(enrichedOptionContent),
    cancellationHrs: option.cancellationHrs ?? null,
    differenceSummary: [],
    updatedLabel: option.updatedAt
      ? new Date(option.updatedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Not saved yet',
    nextAction: readiness.nextAction,
  };
}

function applyOptionComparisons(options: TourStudioOptionCard[]) {
  const defaultOption = options.find((option) => option.isDefault) ?? null;

  return options.map((option) => ({
    ...option,
    differenceSummary: buildOptionDifferenceSummary(option, defaultOption),
  }));
}

function buildOptionAlerts(
  options: readonly TourStudioOptionCard[],
  config?: { requireDefaultOption?: boolean }
) {
  const alerts: TourStudioAlert[] = [];
  const activeOptions = options.filter((option) => option.status !== 'inactive');
  const defaultCount = options.filter((option) => option.isDefault).length;
  const requireDefaultOption = config?.requireDefaultOption ?? true;

  if (defaultCount === 0) {
    alerts.push({
      tone: requireDefaultOption ? 'blocked' : 'watch',
      message: requireDefaultOption
        ? 'No default option is assigned. Every sellable tour needs exactly one default option.'
        : 'No default option is assigned yet. Set one before publish.',
    });
  } else if (defaultCount > 1) {
    alerts.push({
      tone: 'blocked',
      message: 'Multiple default options detected. Reduce this to one before publish.',
    });
  }

  const missingPrice = activeOptions.filter((option) => option.price <= 0);
  if (missingPrice.length) {
    alerts.push({
      tone: 'blocked',
      message: `${missingPrice.length} active option(s) are missing valid pricing.`,
    });
  }

  const missingSchedule = activeOptions.filter(
    (option) =>
      option.scheduleSummary === 'Schedule needed' ||
      option.scheduleSummary === 'Availability note only'
  );
  if (missingSchedule.length) {
    alerts.push({
      tone: 'blocked',
      message: `${missingSchedule.length} active option(s) have no schedule or availability note.`,
    });
  }

  const missingMeeting = activeOptions.filter(
    (option) => !option.meetingPoint && !asString(option.meetingOverride?.address)
  );
  if (missingMeeting.length) {
    alerts.push({
      tone: 'watch',
      message: `${missingMeeting.length} active option(s) still need option-level meeting or pickup setup.`,
    });
  }

  const missingCapacity = activeOptions.filter((option) => !option.capacityRules);
  if (missingCapacity.length) {
    alerts.push({
      tone: 'watch',
      message: `${missingCapacity.length} active option(s) still need explicit capacity modelling.`,
    });
  }

  const missingPolicyOverrides = activeOptions.filter(
    (option) => !option.policyOverrides && option.cancellationHrs === null
  );
  if (missingPolicyOverrides.length) {
    alerts.push({
      tone: 'watch',
      message: `${missingPolicyOverrides.length} active option(s) still need explicit policy setup.`,
    });
  }

  const duplicateGroups = new Map<string, TourStudioOptionCard[]>();
  for (const option of options) {
    const key = option.title.trim().toLowerCase();
    if (!key) {
      continue;
    }

    const existing = duplicateGroups.get(key) ?? [];
    existing.push(option);
    duplicateGroups.set(key, existing);
  }

  const duplicates = [...duplicateGroups.values()].filter((group) => group.length > 1);
  if (duplicates.length) {
    alerts.push({
      tone: 'watch',
      message: `Possible duplicate options detected: ${duplicates
        .map((group) => group.map((option) => option.title).join(' / '))
        .join(', ')}.`,
    });
  }

  return alerts;
}

function getTourBlockers(detail: PublicTourDetailRecord) {
  return [] as string[];
}

function getTourWarnings(
  detail: PublicTourDetailRecord,
  options: readonly TourStudioOptionCard[],
  operationalSummary: DerivedTourOperationalSummary
) {
  const warnings = new Set<string>();

  if (!asString(detail.mainImage)) warnings.add('Hero media is still missing.');
  if (!asString(detail.subtitle)) warnings.add('Subtitle is still empty.');
  if ((detail.description?.trim().length ?? 0) < 180) warnings.add('Description needs more depth.');
  if (asStringList(detail.includes).length < 2) warnings.add('Inclusions should be tightened.');
  if (operationalSummary.bookingQuestionsCount === 0) {
    warnings.add('Option-level booking questions are not configured.');
  }
  if (operationalSummary.addonsCount === 0)
    warnings.add('Option-level add-ons are not mapped yet.');
  if (options.some((option) => option.state !== 'ready')) {
    warnings.add('One or more options still need validation before publish.');
  }

  return [...warnings];
}

function buildStudioSteps(input: {
  detail: PublicTourDetailRecord;
  options: readonly TourStudioOptionCard[];
  operationalSummary: DerivedTourOperationalSummary;
  blockers: readonly string[];
  warnings: readonly string[];
}) {
  const highlights = asStringList(input.detail.highlights);
  const includes = asStringList(input.detail.includes);
  const excludes = asStringList(input.detail.excludes);
  const itinerary = extractItineraryStops(input.detail.itinerary);
  const meetingPoints = input.operationalSummary.meetingPointsCount;
  const gallery = asStringList(input.detail.gallery);
  const guideLanguages = input.operationalSummary.guideLanguages;
  const importantInfo = asStringList(input.detail.importantInfo);
  const tourContent = asRecord(input.detail.tourContent);
  const important = asRecord(tourContent?.important);
  const hasTypedImportantInfo =
    (Array.isArray(important?.whatToBring) && important.whatToBring.length > 0) ||
    (Array.isArray(important?.notAllowed) && important.notAllowed.length > 0) ||
    (Array.isArray(important?.notSuitableFor) && important.notSuitableFor.length > 0) ||
    (Array.isArray(important?.knowBeforeYouGo) && important.knowBeforeYouGo.length > 0);
  const typedImportantInfoCount =
    (Array.isArray(important?.whatToBring) ? important.whatToBring.length : 0) +
    (Array.isArray(important?.notAllowed) ? important.notAllowed.length : 0) +
    (Array.isArray(important?.notSuitableFor) ? important.notSuitableFor.length : 0) +
    (Array.isArray(important?.knowBeforeYouGo) ? important.knowBeforeYouGo.length : 0);
  const hasDefaultOption = input.options.some((option) => option.isDefault);

  return [
    {
      id: 'basics',
      label: tourStudioStepDefinitions[0],
      summary: asString(input.detail.slug)
        ? 'Identity and slug are established.'
        : 'Slug still needed.',
      state: asString(input.detail.slug) ? 'ready' : 'blocked',
    },
    {
      id: 'taxonomy',
      label: tourStudioStepDefinitions[1],
      summary:
        asString(input.detail.category?.name) && asString(input.detail.location?.name)
          ? 'Category and location are mapped.'
          : 'Category or location still needs attention.',
      state:
        asString(input.detail.category?.name) && asString(input.detail.location?.name)
          ? 'ready'
          : 'watch',
    },
    {
      id: 'media',
      label: tourStudioStepDefinitions[2],
      summary: asString(input.detail.mainImage)
        ? `${gallery.length || 1} gallery assets are wired.`
        : 'Hero media is still missing.',
      state: asString(input.detail.mainImage) ? (gallery.length >= 5 ? 'ready' : 'watch') : 'watch',
    },
    {
      id: 'summary',
      label: tourStudioStepDefinitions[3],
      summary: highlights.length
        ? `${highlights.length} highlights are ready for the PDP.`
        : 'Marketing summary is still thin.',
      state: highlights.length >= 3 ? 'ready' : highlights.length > 0 ? 'watch' : 'blocked',
    },
    {
      id: 'booking',
      label: tourStudioStepDefinitions[4],
      summary: input.operationalSummary.lowestActivePricingType
        ? `${humanizeLabel(input.operationalSummary.lowestActivePricingType)} pricing is configured from options.`
        : 'Pricing mode needs review.',
      state: input.operationalSummary.lowestActivePricingType ? 'ready' : 'blocked',
    },
    {
      id: 'options',
      label: tourStudioStepDefinitions[5],
      summary: input.options.length
        ? `${input.options.length} sellable options in the package.`
        : 'Options have not been created yet.',
      state:
        input.options.length && hasDefaultOption
          ? 'ready'
          : input.options.length
            ? 'watch'
            : 'blocked',
    },
    {
      id: 'itinerary',
      label: tourStudioStepDefinitions[6],
      summary: itinerary.length
        ? `${itinerary.length} itinerary stops mapped.`
        : 'Tour flow is not set up.',
      state: itinerary.length ? 'ready' : 'blocked',
    },
    {
      id: 'meeting',
      label: tourStudioStepDefinitions[7],
      summary:
        meetingPoints || input.operationalSummary.pickupSummary
          ? (input.operationalSummary.pickupSummary ??
            `${meetingPoints} meeting setup${meetingPoints === 1 ? '' : 's'} configured.`)
          : 'Meeting logistics still need a publish-safe setup.',
      state: meetingPoints || input.operationalSummary.pickupSummary ? 'ready' : 'blocked',
    },
    {
      id: 'inclusions',
      label: tourStudioStepDefinitions[8],
      summary:
        includes.length || excludes.length
          ? `${includes.length} inclusions and ${excludes.length} exclusions tracked.`
          : 'Public scope needs inclusion and exclusion content.',
      state:
        includes.length >= 2 ? 'ready' : includes.length || excludes.length ? 'watch' : 'blocked',
    },
    {
      id: 'important',
      label: tourStudioStepDefinitions[9],
      summary: hasTypedImportantInfo
        ? `${typedImportantInfoCount} typed important-info entries are captured.`
        : 'Important information is still missing.',
      state: hasTypedImportantInfo ? 'ready' : 'watch',
    },
    {
      id: 'policies',
      label: tourStudioStepDefinitions[10],
      summary:
        includes.length && hasTypedImportantInfo
          ? 'Policy and FAQ foundations are partially covered.'
          : 'Policies and FAQs still need structured editorial review.',
      state: includes.length && hasTypedImportantInfo ? 'watch' : 'blocked',
    },
    {
      id: 'seo',
      label: tourStudioStepDefinitions[11],
      summary: asString(input.detail.slug)
        ? 'Slug exists and metadata can now be refined.'
        : 'SEO setup is blocked until slug and summary are stable.',
      state: asString(input.detail.slug) ? 'watch' : 'blocked',
    },
    {
      id: 'channel',
      label: tourStudioStepDefinitions[12],
      summary: guideLanguages.length
        ? `Guide support in ${guideLanguages.join(', ')} can feed channel mapping.`
        : 'Channel mapping needs language and supplier metadata.',
      state: guideLanguages.length ? 'watch' : 'blocked',
    },
    {
      id: 'preview',
      label: tourStudioStepDefinitions[13],
      summary: input.blockers.length
        ? `${input.blockers.length} blocker(s) still prevent publishing.`
        : input.warnings.length
          ? `${input.warnings.length} warning(s) need a final pass.`
          : 'Preview package is clean.',
      state: input.blockers.length ? 'blocked' : input.warnings.length ? 'watch' : 'ready',
    },
    {
      id: 'release',
      label: tourStudioStepDefinitions[14],
      summary: input.blockers.length
        ? 'Do not publish until blockers are cleared.'
        : 'Ready for publish review and approval notes.',
      state: input.blockers.length ? 'blocked' : 'ready',
    },
  ] satisfies StudioStep[];
}

export function createEmptyTourStudio(
  references?: Partial<TourEditorReferenceData>
): SuperAdminTourStudio {
  const studio: SuperAdminTourStudio = {
    tour: {
      id: '',
      title: 'New draft tour',
      city: 'Location pending',
      category: 'Category pending',
      updatedAt: null,
      updatedLabel: 'Not saved yet',
      optionsCount: 0,
      lifecycle: 'draft' as const,
      readinessScore: 12,
      priceBand: 'Pricing needs review',
      priceBandMode: 'incomplete' as const,
      priceBandStale: false,
      statusLabel: 'Draft',
      publishStatus: 'Draft',
      channelMappingStatus: 'Not mapped',
      ownerLabel: 'Unassigned',
      bookingsCount: 0,
      wishlistCount: 0,
      nextAction: 'Add identity, media, and at least one sellable option to begin validation.',
      highlights: ['Add a public title', 'Choose a hero image', 'Define the first option'],
      readiness: [
        { label: 'Copy', state: 'blocked' as const },
        { label: 'Pricing', state: 'blocked' as const },
        { label: 'Media', state: 'blocked' as const },
        { label: 'QA', state: 'watch' as const },
      ],
      missingIndicators: [
        'Missing hero media',
        'Missing itinerary',
        'Missing highlights',
        'No default option',
      ],
      hasScheduledRelease: false,
      hasUnpublishedChanges: true,
      visibility: 'hidden' as const,
      mediaHealth: 'issue' as const,
      mediaHealthHint: 'No hero image set',
      badges: [],
      netRevenue: '—',
      lastPublishedDate: null,
      lastPublishedLabel: null,
    },
    slug: null,
    subtitle: null,
    status: 'draft',
    price: 0,
    adultPrice: null,
    childPrice: null,
    infantPrice: null,
    adultDiscount: null,
    childDiscount: null,
    infantDiscount: null,
    basePriceDiscount: null,
    otaPrice: null,
    currency: 'TRY',
    capacity: 20,
    durationText: null,
    durationHours: null,
    pricingType: 'PER_PERSON',
    isFeatured: false,
    isGroupPackage: false,
    comboDiscount: null,
    categoryId: null,
    locationId: null,
    destinationId: null,
    description: null,
    heroImage: null,
    gallery: [],
    badge: null,
    customTag: null,
    videoUrl: null,
    verticalVideo: null,
    startDate: null,
    endDate: null,
    highlights: [],
    includes: [],
    excludes: [],
    importantInfo: [],
    activeOptionsCount: 0,
    fromPriceSummary: 'Price pending from options',
    aggregatedLanguageSummary: 'No active options',
    aggregatedLogisticsSummary: 'No active options',
    aggregatedCancellationSummary: 'No active options',
    guideLanguages: [],
    itineraryStops: [],
    itineraryDraft: [],
    meetingMode: 'Not configured',
    meetingPointsCount: 0,
    pickupSummary: null,
    bookingQuestionsCount: 0,
    bookingQuestions: [],
    addonsCount: 0,
    addons: [],
    badges: [],
    blockers: [],
    warnings: [
      'Hero media is still missing.',
      'Policies, SEO, and channel mapping will need follow-up after the first save.',
    ],
    steps: tourStudioStepDefinitions.map((label, index) => ({
      id: `step-${index + 1}`,
      label,
      summary:
        index === 0
          ? 'Start with the basics and save the first draft.'
          : 'This section will activate once the draft has core tour data.',
      state: index === 0 ? 'watch' : 'blocked',
    })),
    options: [],
    previewSurfaces: [
      'Discovery card',
      'PDP desktop',
      'PDP mobile',
      'Cart line item',
      'Checkout summary',
      'Homepage featured module',
    ],
    releaseFacts: [
      { label: 'Lifecycle', value: 'Draft' },
      { label: 'Readiness score', value: '12%' },
      { label: 'Catalog status', value: 'Draft' },
      { label: 'Updated', value: 'Not saved yet' },
      { label: 'Options', value: '0' },
      { label: 'Demand pulse', value: '0 bookings' },
    ],
    versions: [],
    tourContent: null,
    guideInfo: null,
    meetingInfo: null,
    normalizedAuthoring: {} as NormalizedTourAuthoringModel,
    publishReadiness: {
      ready: false,
      score: 0,
      blockers: [],
      warnings: [],
      checks: [],
    },
    fieldMappingReport: buildAuthoringFieldMappingReport(),
    categories: references?.categories ?? [],
    locations: references?.locations ?? [],
    destinations: references?.destinations ?? [],
    pickupZones: [],
    datePlans: [],
    ageRanges: [],
    seasonPresets: [],
  };

  studio.normalizedAuthoring = normalizeTourStudioPayloadForAuthoring(studio);
  studio.publishReadiness = evaluateTourPublishReadiness(studio, studio.normalizedAuthoring);
  studio.blockers = [...new Set([...studio.blockers, ...studio.publishReadiness.blockers])];
  studio.warnings = [...new Set([...studio.warnings, ...studio.publishReadiness.warnings])];

  return studio;
}

export async function getSuperAdminTourStudio(
  tourId: string
): Promise<SuperAdminTourStudio | null> {
  const tours = await listSuperAdminTours();
  const selectedTour = tours.find((tour) => tour.id === tourId);

  if (!selectedTour) {
    return null;
  }

  const [detail, rawOptions, references, masterData] = await Promise.all([
    fetchAdminGateway<PublicTourDetailRecord>(`/api/admin/tours/${tourId}`),
    fetchAdminGateway<AdminGatewayTourOptionRecord[]>(`/api/admin/tours/${tourId}/options`),
    getTourEditorReferenceData(),
    getOperationalMasterData().catch(() => ({
      pickupZones: [],
      datePlans: [],
      ageRanges: [],
      seasonPresets: [],
    })),
  ]);

  const options = applyOptionComparisons(
    rawOptions.map((option) => mapOptionCard(option, detail.currency, masterData))
  );
  const operationalSummary = deriveTourOperationalSummary(options, detail.currency ?? 'TRY');
  const legacyBlockers = getTourBlockers(detail);
  const legacyWarnings = getTourWarnings(detail, options, operationalSummary);
  const badges = [detail.badge, detail.customTag]
    .map((item) => asString(item))
    .filter((item): item is string => Boolean(item));
  const versions = detail.versions ?? [];
  const latestVersion = versions[0] ?? null;

  const studio: SuperAdminTourStudio = {
    tour: selectedTour,
    slug: asString(detail.slug),
    subtitle: asString(detail.subtitle),
    status: detail.status ?? 'draft',
    price:
      operationalSummary.lowestActivePrice > 0
        ? operationalSummary.lowestActivePrice
        : (detail.price ?? 0),
    adultPrice: operationalSummary.lowestActiveAdultPrice ?? detail.adultPrice ?? null,
    childPrice: operationalSummary.lowestActiveChildPrice ?? detail.childPrice ?? null,
    infantPrice: operationalSummary.lowestActiveInfantPrice ?? detail.infantPrice ?? null,
    adultDiscount: detail.adultDiscount ?? null,
    childDiscount: detail.childDiscount ?? null,
    infantDiscount: detail.infantDiscount ?? null,
    basePriceDiscount: detail.basePriceDiscount ?? null,
    otaPrice: detail.otaPrice ?? null,
    currency: detail.currency ?? 'TRY',
    capacity: operationalSummary.defaultCapacity ?? detail.capacity ?? null,
    durationText: asString(detail.durationText),
    durationHours: detail.durationHours ?? null,
    pricingType: operationalSummary.lowestActivePricingType ?? asString(detail.pricingType),
    isFeatured: Boolean(detail.isFeatured),
    isGroupPackage: Boolean(detail.isGroupPackage),
    comboDiscount: detail.comboDiscount ?? null,
    categoryId: asString(detail.categoryId ?? detail.category?.id),
    locationId: asString(detail.locationId ?? detail.location?.id),
    destinationId: extractDestinationId(detail),
    description: asString(detail.description),
    heroImage: asString(detail.mainImage),
    gallery: asStringList(detail.gallery),
    badge: asString(detail.badge),
    customTag: asString(detail.customTag),
    videoUrl: asString(detail.videoUrl),
    verticalVideo: asString(detail.verticalVideo),
    startDate: asString(detail.startDate),
    endDate: asString(detail.endDate),
    highlights: asStringList(detail.highlights),
    includes: asStringList(detail.includes),
    excludes: asStringList(detail.excludes),
    importantInfo: asStringList(detail.importantInfo),
    activeOptionsCount: operationalSummary.activeOptionsCount,
    fromPriceSummary: operationalSummary.fromPriceSummary,
    aggregatedLanguageSummary: operationalSummary.aggregatedLanguageSummary,
    aggregatedLogisticsSummary: operationalSummary.aggregatedLogisticsSummary,
    aggregatedCancellationSummary: operationalSummary.aggregatedCancellationSummary,
    guideLanguages: operationalSummary.guideLanguages,
    itineraryStops: extractItineraryStops(detail.itinerary),
    itineraryDraft: extractItineraryRows(detail.itinerary),
    meetingMode: operationalSummary.meetingMode,
    meetingPointsCount: operationalSummary.meetingPointsCount,
    pickupSummary: operationalSummary.pickupSummary,
    bookingQuestionsCount: operationalSummary.bookingQuestionsCount,
    bookingQuestions: operationalSummary.bookingQuestions,
    addonsCount: operationalSummary.addonsCount,
    addons: operationalSummary.addons,
    badges,
    blockers: legacyBlockers,
    warnings: legacyWarnings,
    steps: [],
    options,
    previewSurfaces: [
      'Discovery card',
      'PDP desktop',
      'PDP mobile',
      'Cart line item',
      'Checkout summary',
      'Homepage featured module',
    ],
    releaseFacts: [
      { label: 'Lifecycle', value: humanizeLabel(selectedTour.lifecycle) },
      { label: 'Readiness score', value: `${selectedTour.readinessScore}%` },
      { label: 'Catalog status', value: selectedTour.statusLabel },
      { label: 'Updated', value: selectedTour.updatedLabel },
      { label: 'Options', value: `${selectedTour.optionsCount}` },
      { label: 'Demand pulse', value: `${selectedTour.bookingsCount} bookings` },
      {
        label: 'Latest version',
        value: latestVersion ? `v${latestVersion.versionNumber}` : 'None yet',
      },
      {
        label: 'Release state',
        value: latestVersion
          ? humanizeLabel(latestVersion.status)
          : humanizeLabel(selectedTour.lifecycle),
      },
    ],
    versions,
    tourContent: extractTourContent(detail),
    guideInfo: operationalSummary.guideInfo,
    meetingInfo: operationalSummary.meetingInfo,
    normalizedAuthoring: {} as NormalizedTourAuthoringModel,
    publishReadiness: {
      ready: false,
      score: 0,
      blockers: [],
      warnings: [],
      checks: [],
    },
    fieldMappingReport: buildAuthoringFieldMappingReport(),
    categories: references.categories,
    locations: references.locations,
    destinations: references.destinations,
    pickupZones: masterData.pickupZones,
    datePlans: masterData.datePlans,
    ageRanges: masterData.ageRanges,
    seasonPresets: masterData.seasonPresets,
  };

  studio.normalizedAuthoring = normalizeTourStudioPayloadForAuthoring(studio);
  studio.publishReadiness = evaluateTourPublishReadiness(studio, studio.normalizedAuthoring);
  studio.blockers = [...new Set([...legacyBlockers, ...studio.publishReadiness.blockers])];
  studio.warnings = [...new Set([...legacyWarnings, ...studio.publishReadiness.warnings])];
  studio.steps = buildStudioSteps({
    detail,
    options,
    operationalSummary,
    blockers: studio.blockers,
    warnings: studio.warnings,
  });

  return studio;
}

export async function getOptionsStudioWorkspace(params?: {
  tourId?: string;
  optionId?: string;
  query?: string;
}): Promise<OptionsStudioWorkspace | null> {
  const tours = await listSuperAdminTours();
  const normalizedQuery = params?.query?.trim().toLowerCase() ?? '';

  const visibleTours = normalizedQuery
    ? tours.filter((tour) =>
        [tour.title, tour.city, tour.category].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        )
      )
    : tours;

  const selectedTour = visibleTours.find((tour) => tour.id === params?.tourId) ?? visibleTours[0];

  if (!selectedTour) {
    return null;
  }

  const detail = await fetchAdminGateway<PublicTourDetailRecord>(
    `/api/admin/tours/${selectedTour.id}`
  );
  const masterData = await getOperationalMasterData().catch(() => ({
    pickupZones: [],
    datePlans: [],
    ageRanges: [],
    seasonPresets: [],
  }));
  const rawOptions = await fetchAdminGateway<AdminGatewayTourOptionRecord[]>(
    `/api/admin/tours/${selectedTour.id}/options`
  );
  const options = applyOptionComparisons(
    rawOptions.map((option) => mapOptionCard(option, detail.currency, masterData))
  );
  const selectedOption = options.find((option) => option.id === params?.optionId) ?? options[0];

  if (!selectedOption) {
    return null;
  }

  const defaultCount = options.filter((option) => option.isDefault).length;
  const popularCount = options.filter((option) => option.isPopular).length;
  const readyCount = options.filter((option) => option.state === 'ready').length;
  const averageReadiness = Math.round(
    options.reduce((sum, option) => sum + option.readinessScore, 0) / options.length
  );

  return {
    tours: visibleTours,
    selectedTour,
    options,
    selectedOption,
    alerts: buildOptionAlerts(options, {
      requireDefaultOption: selectedTour.lifecycle !== 'draft',
    }),
    summary: {
      total: options.length,
      defaultCount,
      popularCount,
      readyCount,
      averageReadiness,
    },
  };
}

export async function getOptionStudioDetail(optionId: string) {
  const tours = await listSuperAdminTours();
  const masterData = await getOperationalMasterData().catch(() => ({
    pickupZones: [],
    datePlans: [],
    ageRanges: [],
    seasonPresets: [],
  }));

  for (const tour of tours) {
    const detail = await fetchAdminGateway<PublicTourDetailRecord>(`/api/admin/tours/${tour.id}`);
    const rawOptions = await fetchAdminGateway<AdminGatewayTourOptionRecord[]>(
      `/api/admin/tours/${tour.id}/options`
    );
    const options = applyOptionComparisons(
      rawOptions.map((option) => mapOptionCard(option, detail.currency, masterData))
    );
    const selectedOption = options.find((option) => option.id === optionId);

    if (selectedOption) {
      return {
        selectedTour: tour,
        options,
        selectedOption,
      };
    }
  }

  return null;
}

export async function getReleaseConsoleData(): Promise<ReleaseConsoleData> {
  const tours = await listSuperAdminTours();

  return {
    ready: tours
      .filter((tour) => tour.lifecycle === 'published' || tour.lifecycle === 'validated')
      .sort((left, right) => right.readinessScore - left.readinessScore)
      .slice(0, 6),
    review: tours
      .filter((tour) => tour.lifecycle === 'draft')
      .sort((left, right) => right.readinessScore - left.readinessScore)
      .slice(0, 6),
    blocked: tours
      .filter(
        (tour) =>
          tour.readinessScore < 60 ||
          tour.mediaHealth === 'issue' ||
          tour.missingIndicators.length > 1
      )
      .sort((left, right) => left.readinessScore - right.readinessScore)
      .slice(0, 6),
  };
}
