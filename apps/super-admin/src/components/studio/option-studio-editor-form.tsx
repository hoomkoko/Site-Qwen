'use client';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/tours/actions';
import { MediaPickerField } from '@/components/feature/media/media-picker-field';
import { StatusBadge } from '@/components/shell/status-badge';
import { UnsavedChangesBar } from '@/components/ui/control-plane-primitives';
import { DayOfWeekSelector } from '@/components/forms/day-of-week-selector';
import { GoogleMapsPicker } from '@/components/forms/google-maps-picker';
import {
  InlineRepeaterTable,
  type ColumnDef,
  type RowData,
} from '@/components/data/inline-repeater-table';
import { LANGUAGES } from '@/components/data/language-selector';
import {
  OperatingWindowBuilder,
  type OperatingWindow,
} from '@/components/forms/operating-window-builder';
import { TaxonomyMultiSelect } from '@/components/forms/taxonomy-multi-select';
import { useToast } from '@/components/ui/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { normalizeWeekdayCode } from '@/lib/availability-rule-engine';
import { GYG_GUIDE_MATERIALS } from '@/lib/gyg-taxonomies';
import { resolveOptionContent } from '@/lib/option-content';
import { isPickupEnabledFromMeetingOverride } from '@/lib/operational-master-data';
import {
  normalizeOptionEditorSectionId,
  OPTION_EDITOR_SECTIONS,
  type OptionEditorSectionId,
} from '@/lib/option-editor-sections';
import {
  getOptionTravelerCategory,
  getOptionTravelerCategoryIds,
  type OptionTravelerCategoryId,
  OPTION_TRAVELER_CATEGORIES,
} from '@/lib/option-traveler-categories';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { getOptionEditorSectionCompletion } from '@/lib/option-consistency-checks';
import {
  canContinueFromOptionSection,
  type OptionEditorLiveSnapshot,
} from '@/lib/option-editor-live-validation';
import {
  parseMeetingAddressRows,
  serializeMeetingAddressRows,
} from '@/lib/option-logistics-serialization';

import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { GuardedBackLink } from './guarded-back-link';
import { StudioSubmitButton } from './studio-submit-button';
import {
  asBoolean,
  asRecord,
  asRecordArray,
  asString,
  createRowId,
  joinLines,
} from './studio-data-helpers';

const initialState: StudioMutationState = { status: 'idle', message: '' };

export type OptionStudioSubmitIntent =
  | { type: 'stay' }
  | { type: 'exit' }
  | { type: 'continue'; nextSection: OptionEditorSectionId };

type AvailabilitySubstepId =
  | 'entry'
  | 'schedule'
  | 'pricing-categories'
  | 'capacity'
  | 'price'
  | 'addons';

const AVAILABILITY_SUBSTEPS: Array<{ id: AvailabilitySubstepId; label: string }> = [
  { id: 'entry', label: 'Entry screen' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'pricing-categories', label: 'Pricing Categories' },
  { id: 'capacity', label: 'Capacity' },
  { id: 'price', label: 'Price' },
  { id: 'addons', label: 'Add-ons (optional)' },
];

// â”€â”€â”€ Data helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function toInputValue(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

function normalizeMultilineInput(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return [];
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

// â”€â”€â”€ Serializers for structured table state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function parseOperatingWindows(value: unknown): OperatingWindow[] {
  return asRecordArray(value).map((window) => ({
    label: asString(window.label),
    startTime: asString(window.startTime),
    endTime: asString(window.endTime),
    daysOfWeek: Array.isArray(window.daysOfWeek)
      ? window.daysOfWeek
          .map((item) => normalizeWeekdayCode(item))
          .filter((item): item is OperatingWindow['daysOfWeek'][number] => item !== null)
      : [],
    note: asString(window.note),
  }));
}

function parseRows(value: unknown, fields: string[], prefix: string): RowData[] {
  return asRecordArray(value).map((record, index) => ({
    id: asString(record.id) || createRowId(prefix, index),
    ...Object.fromEntries(fields.map((field) => [field, toInputValue(record[field])])),
  }));
}

function parseJsonRecordArrayFromFormValue(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry)
        )
      : [];
  } catch {
    return [];
  }
}

function parseOptionalNumberFromFormValue(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildLiveSnapshotFromFormData(args: {
  formData: FormData;
  logisticsMode: 'none' | 'pickup' | 'meeting-point';
  availabilityType: 'START_TIME' | 'OPENING_HOURS';
}): OptionEditorLiveSnapshot {
  const { formData, logisticsMode, availabilityType } = args;
  const selectedAgeRangeIds = formData
    .getAll('ageRangeIds')
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
  const pickupAreaRows = parseJsonRecordArrayFromFormValue(formData.get('pickupAreas'));
  const operatingWindowRows = parseJsonRecordArrayFromFormValue(formData.get('operatingWindows'));
  const pricingTierRows = parseJsonRecordArrayFromFormValue(formData.get('pricingTiers'));
  const pricingDateBlockRows = parseJsonRecordArrayFromFormValue(formData.get('pricingDateBlocks'));
  const addonRows = parseJsonRecordArrayFromFormValue(formData.get('optionAddons'));
  const meetingAddressesCount = parseMeetingAddressRows(formData.get('meetingAddresses')).length;
  const languageCount = normalizeMultilineInput(formData.get('languages')).length;
  const hasRecurrence =
    (typeof formData.get('scheduleDisplayName') === 'string' &&
      (formData.get('scheduleDisplayName') as string).trim().length > 0) ||
    (typeof formData.get('recurrenceStartDate') === 'string' &&
      (formData.get('recurrenceStartDate') as string).trim().length > 0) ||
    (typeof formData.get('recurrenceEndDate') === 'string' &&
      (formData.get('recurrenceEndDate') as string).trim().length > 0) ||
    (typeof formData.get('recurrenceFrequency') === 'string' &&
      (formData.get('recurrenceFrequency') as string).trim().length > 0 &&
      (formData.get('recurrenceFrequency') as string).trim().toLowerCase() !== 'manual');

  const travelerPriceFieldByAgeRange: Record<string, string> = {
    adult: 'price',
    child: 'childPrice',
    infant: 'infantPrice',
    senior: 'seniorPrice',
    youth: 'youthPrice',
  };
  const travelerPricingCount = selectedAgeRangeIds.filter((ageRangeId) => {
    const fieldName = travelerPriceFieldByAgeRange[ageRangeId];
    if (!fieldName) return false;
    const value = parseOptionalNumberFromFormValue(formData.get(fieldName));
    return value !== null && value >= 0;
  }).length;
  const hasCutoffSignals =
    (typeof formData.get('defaultCutoffLabel') === 'string' &&
      (formData.get('defaultCutoffLabel') as string).trim().length > 0) ||
    parseOptionalNumberFromFormValue(formData.get('bookingCutoffHours')) !== null ||
    (typeof formData.get('lastMinuteBookingBehavior') === 'string' &&
      (formData.get('lastMinuteBookingBehavior') as string).trim().length > 0) ||
    (typeof formData.get('slotCutoffOverridesEnabled') === 'string' &&
      (formData.get('slotCutoffOverridesEnabled') as string).trim() === 'yes') ||
    (typeof formData.get('slotCutoffOverrideNotes') === 'string' &&
      (formData.get('slotCutoffOverrideNotes') as string).trim().length > 0);

  return {
    title: typeof formData.get('title') === 'string' ? (formData.get('title') as string) : '',
    price: parseOptionalNumberFromFormValue(formData.get('price')),
    pricingType:
      typeof formData.get('pricingType') === 'string'
        ? (formData.get('pricingType') as string)
        : '',
    selectedAgeRangeIds,
    logisticsMode,
    meetingPoint:
      typeof formData.get('meetingPoint') === 'string'
        ? (formData.get('meetingPoint') as string)
        : '',
    meetingOverrideAddress:
      typeof formData.get('meetingOverrideAddress') === 'string'
        ? (formData.get('meetingOverrideAddress') as string)
        : '',
    meetingAddressesCount,
    pickupAreasCount: pickupAreaRows.filter((row) => asString(row.label) || asString(row.address))
      .length,
    availabilityType,
    scheduleTimeSlotCount: operatingWindowRows.filter((row) => asString(row.startTime)).length,
    operatingWindowCount: operatingWindowRows.filter(
      (row) => asString(row.label) || asString(row.startTime) || asString(row.endTime)
    ).length,
    hasRecurrence,
    travelerPricingCount,
    pricingTierCount: pricingTierRows.length,
    pricingDateBlockCount: pricingDateBlockRows.length,
    addonCount: addonRows.length,
    languageCount,
    hasCutoffSignals,
  };
}

type OptionAddonPricingMode = 'per_person' | 'per_booking' | 'quantity_based';
type TravelerPricingDefaults = Partial<Record<OptionTravelerCategoryId, number | null>>;

function normalizeOptionAddonPricingMode(value: unknown): OptionAddonPricingMode {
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

function parseOptionAddons(value: unknown): RowData[] {
  return asRecordArray(value).map((record, index) => ({
    id: asString(record.id) || createRowId('addon', index),
    label: asString(record.label),
    amount: toInputValue(record.amount ?? record.price),
    pricingMode: normalizeOptionAddonPricingMode(record.pricingMode ?? record.perPerson),
    description: asString(record.description),
  }));
}

function asTravelerCategory(value: unknown): OptionTravelerCategoryId | null {
  const normalized = asString(value)?.toLowerCase();
  return normalized && getOptionTravelerCategory(normalized)
    ? (normalized as OptionTravelerCategoryId)
    : null;
}

function parseTravelerPricingDefaults(
  pricingContent: Record<string, unknown> | null,
  option: Pick<TourStudioOptionCard, 'price' | 'childPrice' | 'infantPrice'>
): TravelerPricingDefaults {
  const defaults: TravelerPricingDefaults = {
    adult: option.price,
    child: option.childPrice,
    infant: option.infantPrice,
    senior: null,
    youth: null,
  };

  for (const row of asRecordArray(pricingContent?.travelerTypePricing)) {
    const travelerType = asTravelerCategory(row.travelerType ?? row.ageRangeId);
    if (!travelerType) continue;

    const price =
      typeof row.price === 'number' && Number.isFinite(row.price) ? Number(row.price) : null;
    if (price !== null) {
      defaults[travelerType] = price;
    }
  }

  return defaults;
}

function getInitialTravelerCategoryIds({
  option,
  pricingContent,
}: {
  option: TourStudioOptionCard;
  pricingContent: Record<string, unknown> | null;
}) {
  const initialIds = new Set<OptionTravelerCategoryId>();
  const activeIds = new Set(OPTION_TRAVELER_CATEGORIES.map((ageRange) => ageRange.id));
  const existingAgeRangeIds = getOptionTravelerCategoryIds(pricingContent?.ageRangeIds)
    .map((ageRangeId) => asTravelerCategory(ageRangeId))
    .filter((ageRangeId): ageRangeId is OptionTravelerCategoryId => Boolean(ageRangeId));

  for (const ageRangeId of existingAgeRangeIds) {
    if (activeIds.has(ageRangeId)) {
      initialIds.add(ageRangeId);
    }
  }

  for (const row of asRecordArray(pricingContent?.travelerTypePricing)) {
    const travelerType = asTravelerCategory(row.travelerType ?? row.ageRangeId);
    if (travelerType && activeIds.has(travelerType)) {
      initialIds.add(travelerType);
    }
  }

  if (initialIds.size === 0) {
    if (option.price > 0 && activeIds.has('adult')) initialIds.add('adult');
    if (option.childPrice !== null && activeIds.has('child')) initialIds.add('child');
    if (option.infantPrice !== null && activeIds.has('infant')) initialIds.add('infant');

    const defaults = parseTravelerPricingDefaults(pricingContent, option);
    if (defaults.senior !== null && activeIds.has('senior')) initialIds.add('senior');
    if (defaults.youth !== null && activeIds.has('youth')) initialIds.add('youth');
  }

  return OPTION_TRAVELER_CATEGORIES.map((ageRange) => ageRange.id).filter((ageRangeId) =>
    initialIds.has(ageRangeId)
  );
}

function getTravelerPriceFieldName(ageRangeId: OptionTravelerCategoryId) {
  switch (ageRangeId) {
    case 'adult':
      return 'price';
    case 'child':
      return 'childPrice';
    case 'infant':
      return 'infantPrice';
    case 'senior':
      return 'seniorPrice';
    case 'youth':
      return 'youthPrice';
  }
}

function parsePricingTiersToRows(tiers: unknown): RowData[] {
  const records = asRecordArray(tiers);

  return records.map((record, index) => ({
    id: asString(record.id) || createRowId('pricing-tier', index),
    label: asString(record.label),
    amount: toInputValue(record.amount),
    kind: asString(record.kind),
    appliesTo: asString(record.appliesTo),
    minPartySize: toInputValue(record.minPartySize),
    maxPartySize: toInputValue(record.maxPartySize),
    description: asString(record.description),
  }));
}

function parsePricingDateBlocksToRows(blocks: unknown): RowData[] {
  return asRecordArray(blocks).map((record, index) => ({
    id: asString(record.id) || createRowId('pricing-date-block', index),
    label: asString(record.label),
    startDate: asString(record.startDate),
    endDate: asString(record.endDate),
    adjustmentMode: asString(record.adjustmentMode) || 'flat_override',
    adjustmentValue: toInputValue(record.adjustmentValue),
    appliesTo: asString(record.appliesTo),
    note: asString(record.note),
  }));
}

function parsePickupAreas(operationsContent: Record<string, unknown> | null): RowData[] {
  return asRecordArray(asRecord(operationsContent?.logistics)?.pickupAreas).map((area, index) => ({
    id: asString(area.id) || createRowId('pickup-area', index),
    label: asString(area.label),
    address: asString(area.address),
    note: asString(area.note),
  }));
}

function parseMeetingAddresses(operationsContent: Record<string, unknown> | null): RowData[] {
  return asRecordArray(asRecord(operationsContent?.logistics)?.meetingAddresses).map(
    (address, index) => ({
      id: asString(address.id) || createRowId('meeting-address', index),
      address: asString(address.address),
      note: asString(address.note),
    })
  );
}

type PickupGeofenceDraft = {
  type: 'circle';
  center: { lat: number; lng: number };
  radiusMeters: number;
  address: string | null;
} | null;

function toFiniteNumber(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parsePickupGeofenceDraft(value: unknown): PickupGeofenceDraft {
  const record = asRecord(value);
  if (!record || record.type !== 'circle') return null;

  const center = asRecord(record.center);
  const lat = toFiniteNumber(center?.lat);
  const lng = toFiniteNumber(center?.lng);
  const radiusMeters = toFiniteNumber(record.radiusMeters);
  if (lat === null || lng === null || radiusMeters === null || radiusMeters <= 0) return null;

  return {
    type: 'circle',
    center: { lat, lng },
    radiusMeters,
    address: asString(record.address),
  };
}

// â”€â”€â”€ Column definitions for InlineRepeaterTable â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const pricingTierColumns: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Adult' },
  { key: 'amount', label: 'Amount', type: 'number', min: 0, step: 0.01, width: '110px' },
  {
    key: 'kind',
    label: 'Kind',
    type: 'select',
    options: [
      { value: 'adult', label: 'Adult' },
      { value: 'child', label: 'Child' },
      { value: 'infant', label: 'Infant' },
      { value: 'senior', label: 'Senior' },
      { value: 'youth', label: 'Youth' },
      { value: 'group_size', label: 'Group size' },
      { value: 'group', label: 'Group' },
      { value: 'private', label: 'Private' },
    ],
    width: '120px',
  },
  {
    key: 'appliesTo',
    label: 'Applies to',
    type: 'text',
    placeholder: 'e.g. adult,child',
    width: '140px',
  },
  { key: 'minPartySize', label: 'Min pax', type: 'number', min: 1, step: 1, width: '90px' },
  { key: 'maxPartySize', label: 'Max pax', type: 'number', min: 1, step: 1, width: '90px' },
  { key: 'description', label: 'Note', type: 'text', placeholder: 'Optional' },
];

const pricingDateBlockColumns: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Peak season' },
  { key: 'startDate', label: 'Start', type: 'text', width: '130px', placeholder: 'YYYY-MM-DD' },
  { key: 'endDate', label: 'End', type: 'text', width: '130px', placeholder: 'YYYY-MM-DD' },
  {
    key: 'adjustmentMode',
    label: 'Mode',
    type: 'select',
    options: [
      { value: 'flat_override', label: 'Flat price' },
      { value: 'percent_discount', label: 'Discount %' },
      { value: 'percent_surcharge', label: 'Surcharge %' },
    ],
    width: '130px',
  },
  { key: 'adjustmentValue', label: 'Value', type: 'number', min: 0, step: 0.01, width: '90px' },
  {
    key: 'appliesTo',
    label: 'Applies to',
    type: 'text',
    placeholder: 'e.g. adult,child',
    width: '140px',
  },
  { key: 'note', label: 'Note', type: 'text', placeholder: 'Optional' },
];

const blackoutColumns: ColumnDef[] = [
  { key: 'startDate', label: 'Start date', type: 'text', width: '148px' },
  { key: 'endDate', label: 'End date', type: 'text', width: '148px' },
  {
    key: 'reason',
    label: 'Reason',
    type: 'select',
    options: [
      { value: 'Holiday', label: 'Holiday' },
      { value: 'Maintenance', label: 'Maintenance' },
      { value: 'Weather', label: 'Weather' },
      { value: 'Special Event', label: 'Special Event' },
      { value: 'Other', label: 'Other' },
    ],
    width: '140px',
  },
  {
    key: 'scope',
    label: 'Scope',
    type: 'select',
    options: [
      { value: 'this_option', label: 'This option' },
      { value: 'all_options', label: 'All options' },
    ],
    width: '120px',
  },
];

const optionAddonColumns: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Audio guide' },
  { key: 'amount', label: 'Price', type: 'number', width: '100px' },
  {
    key: 'pricingMode',
    label: 'Mode',
    type: 'select',
    options: [
      { value: 'per_person', label: 'Per person' },
      { value: 'per_booking', label: 'Per booking' },
      { value: 'quantity_based', label: 'Quantity-based' },
    ],
    width: '140px',
  },
  { key: 'description', label: 'Description', type: 'text', placeholder: 'Optional' },
];

const pickupAreaColumns: ColumnDef[] = [
  { key: 'label', label: 'Pickup location', type: 'text', placeholder: 'e.g. Sultanahmet hotels' },
  { key: 'address', label: 'Address / area', type: 'text', placeholder: 'Main area served' },
  { key: 'note', label: 'Pickup note', type: 'text', placeholder: 'Optional instruction' },
];

const meetingAddressColumns: ColumnDef[] = [
  { key: 'address', label: 'Address', type: 'text', placeholder: 'Full meeting address' },
  { key: 'note', label: 'Note', type: 'text', placeholder: 'Landmark or cue (optional)' },
];

const MEETING_ARRIVAL_OPTIONS = [
  { value: 'not_relevant', label: 'Not relevant for this activity' },
  { value: '5_minutes', label: '5 minutes before the activity' },
  { value: '10_minutes', label: '10 minutes before the activity' },
  { value: '15_minutes', label: '15 minutes before the activity' },
  { value: '20_minutes', label: '20 minutes before the activity' },
  { value: '25_minutes', label: '25 minutes before the activity' },
  { value: '30_minutes', label: '30 minutes before the activity' },
] as const;

const PICKUP_WINDOW_OPTIONS = [
  { value: '0_15_minutes', label: '0 - 15 min before the activity starts' },
  { value: '0_30_minutes', label: '0 - 30 min before the activity starts' },
  { value: '0_45_minutes', label: '0 - 45 min before the activity starts' },
  { value: '0_1_hour', label: '0 - 1 hour before the activity starts' },
  { value: '0_1_5_hours', label: '0 - 1.5 hours before the activity starts' },
  { value: '0_2_hours', label: '0 - 2 hours before the activity starts' },
] as const;

const MEETING_PICKUP_TRANSPORT_OPTIONS = [
  '2 wheels',
  'Bike',
  'Segway',
  'Electric bike',
  'Mountain bike',
  'Motorcycle',
  'Scooter',
  'Car',
  'Limousine',
  'Jeep / SUV',
  'Van',
  'Bus / coach',
  'Electric car',
  'Vintage car',
  'Black cab',
  'Gondola',
  'Water taxi',
  'Other water transport',
  'Quad ATV',
  'Pedicab / rickshaw',
  'Trike',
  'Tuk tuk/auto',
  'Motorized tuk tuk/auto',
  'Golf cart',
  'On foot',
] as const;

const SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES = [
  { id: 'student', label: 'Student (with ID)' },
  { id: 'student_eu', label: 'Student EU Citizens (with ID)' },
  { id: 'military', label: 'Military (with ID)' },
  { id: 'eu_citizens', label: 'EU Citizens (with ID)' },
] as const;

const STANDARD_TRAVELER_CATEGORIES: Array<(typeof OPTION_TRAVELER_CATEGORIES)[number]> =
  OPTION_TRAVELER_CATEGORIES.filter((ageRange) => ageRange.id !== 'adult');

function normalizeLooseLabel(value: string | null | undefined) {
  return (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findSpecialPricingCategoryId(label: string | null | undefined) {
  const normalized = normalizeLooseLabel(label);
  const match = SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES.find(
    (category) => normalizeLooseLabel(category.label) === normalized
  );
  return match?.id ?? null;
}

function getPrimaryPriceLabel(pricingType: string) {
  switch (pricingType) {
    case 'PER_GROUP':
    case 'PER_VEHICLE':
    case 'PER_BOAT':
    case 'PER_TABLE':
    case 'PER_PACKAGE':
      return 'Base package price';
    case 'PER_HOUR':
      return 'Base hourly price';
    default:
      return 'Adult / base price';
  }
}

function getCompletionPercent(
  sectionStatus: Record<OptionEditorSectionId, 'ready' | 'watch' | 'blocked'>
) {
  const readyCount = OPTION_EDITOR_SECTIONS.filter(
    (section) => sectionStatus[section.id] === 'ready'
  ).length;
  return Math.round((readyCount / OPTION_EDITOR_SECTIONS.length) * 100);
}

// â”€â”€â”€ Main component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function OptionStudioEditorForm({
  tourId,
  option,
  optionCount,
  initialSection,
  onSaveSuccess,
  onDirtyChange,
}: {
  tourId: string;
  option: TourStudioOptionCard;
  optionCount?: number;
  initialSection?: OptionEditorSectionId;
  onSaveSuccess?: (result: StudioMutationState, intent: OptionStudioSubmitIntent) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const submitIntentRef = useRef<OptionStudioSubmitIntent>({ type: 'stay' });
  const isCreate = !option.id;
  const [state, formAction] = useActionState(
    isCreate ? createOptionStudioAction : updateOptionStudioAction,
    initialState
  );
  const [currentSection, setCurrentSection] = useState<OptionEditorSectionId>(
    normalizeOptionEditorSectionId(initialSection)
  );
  const [availabilitySubstep, setAvailabilitySubstep] = useState<AvailabilitySubstepId>('entry');

  const { isDirty, isSubmitting, markDirty, markClean, markSubmitting, markSubmitComplete } =
    useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty && !isSubmitting);
  const toast = useToast();

  const meetingOverride = asRecord(option.meetingOverride);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const capacityRules = asRecord(option.capacityRules);
  const optionContent = resolveOptionContent(option.optionContent);
  const identityContent = optionContent.identity;
  const merchandisingContent = optionContent.merchandising;
  const pricingContent = optionContent.pricing;
  const operationsContent = optionContent.operations;
  const guestExperienceContent = optionContent.guestExperience;
  const pickupEnabledDefault = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const travelerPricingDefaults = parseTravelerPricingDefaults(pricingContent, option);
  const initialTravelerCategoryIds = getInitialTravelerCategoryIds({
    option,
    pricingContent,
  });
  const derivedAvailabilityType =
    asString(operationsContent?.availabilityType) ??
    (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const [availabilityTypeState, setAvailabilityTypeState] = useState(derivedAvailabilityType);
  const [pricingTypeState, setPricingTypeState] = useState(option.pricingType);
  const [scheduleHasEndDate, setScheduleHasEndDate] = useState(
    Boolean(asString(recurrence?.endDate))
  );
  const [selectedAgeRangeIds, setSelectedAgeRangeIds] = useState<OptionTravelerCategoryId[]>(
    initialTravelerCategoryIds
  );
  const selectedAgeRangeIdSet = useMemo(() => new Set(selectedAgeRangeIds), [selectedAgeRangeIds]);
  const shouldAutoDefault = isCreate && (optionCount ?? 0) === 0;
  const travelerSpecificPricingDeemphasized = [
    'PER_GROUP',
    'PER_VEHICLE',
    'PER_BOAT',
    'PER_TABLE',
    'PER_PACKAGE',
  ].includes(pricingTypeState);
  const derivedLogisticsMode: 'none' | 'pickup' | 'meeting-point' = pickupEnabledDefault
    ? 'pickup'
    : 'meeting-point';
  const [logisticsMode, setLogisticsMode] = useState<'none' | 'pickup' | 'meeting-point'>(
    derivedLogisticsMode
  );
  const logisticsContent = asRecord(operationsContent?.logistics);
  const [pickupAreaRows, setPickupAreaRows] = useState<RowData[]>(() =>
    parsePickupAreas(operationsContent)
  );
  const [meetingAddressRows, setMeetingAddressRows] = useState<RowData[]>(() =>
    parseMeetingAddresses(operationsContent)
  );
  const [pickupCoverageMode, setPickupCoverageMode] = useState<
    'service_area' | 'defined_locations'
  >(() =>
    asString(logisticsContent?.pickupCoverageMode) === 'defined_locations'
      ? 'defined_locations'
      : 'service_area'
  );
  const initialPickupGeofence = parsePickupGeofenceDraft(logisticsContent?.pickupGeofence);
  const [pickupZoneLocation, setPickupZoneLocation] = useState(() => ({
    lat: initialPickupGeofence ? String(initialPickupGeofence.center.lat) : '',
    lng: initialPickupGeofence ? String(initialPickupGeofence.center.lng) : '',
    address:
      initialPickupGeofence?.address ??
      asString(pickupAreaRows[0]?.address) ??
      asString(pickupAreaRows[0]?.label) ??
      '',
  }));
  const [pickupZoneRadiusMeters, setPickupZoneRadiusMeters] = useState(() =>
    String(initialPickupGeofence?.radiusMeters ?? 750)
  );
  const pickupGeofenceValue = useMemo(() => {
    const lat = Number(pickupZoneLocation.lat);
    const lng = Number(pickupZoneLocation.lng);
    const radiusMeters = Number(pickupZoneRadiusMeters);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radiusMeters)) {
      return '';
    }
    if (radiusMeters <= 0) return '';

    return JSON.stringify({
      type: 'circle',
      center: { lat, lng },
      radiusMeters,
      address: pickupZoneLocation.address || null,
    });
  }, [pickupZoneLocation, pickupZoneRadiusMeters]);
  const [pickupLeadTimeMode, setPickupLeadTimeMode] = useState<'at_start' | 'before_start'>(() => {
    const savedMode = asString(logisticsContent?.pickupLeadTimeMode);
    if (savedMode === 'at_start') return 'at_start';
    return (asString(logisticsContent?.pickupTimingNote) ?? '').startsWith('0_')
      ? 'before_start'
      : 'at_start';
  });
  const [dropoffMode, setDropoffMode] = useState<
    'same_place' | 'different_place' | 'no_dropoff_service'
  >(() => {
    const savedMode = asString(logisticsContent?.dropoffMode);
    if (
      savedMode === 'same_place' ||
      savedMode === 'different_place' ||
      savedMode === 'no_dropoff_service'
    ) {
      return savedMode;
    }

    if (asBoolean(logisticsContent?.dropoffAvailable) === true) {
      return 'different_place';
    }
    return 'no_dropoff_service';
  });
  const [lastMinuteBookingEnabled, setLastMinuteBookingEnabled] = useState(() => {
    const savedBehavior = asString(asRecord(operationsContent?.cutoff)?.lastMinuteBookingBehavior);
    return savedBehavior === 'after_first_booking';
  });
  const [slotCutoffOverridesEnabled, setSlotCutoffOverridesEnabled] = useState(() =>
    asBoolean(asRecord(operationsContent?.cutoff)?.slotCutoffOverridesEnabled)
  );
  const [skipTheLineEnabled, setSkipTheLineEnabled] = useState(
    Object.values(asRecord(guestExperienceContent?.skipTheLine) ?? {}).some(Boolean)
  );
  const [skipTheLineMode, setSkipTheLineMode] = useState(() => {
    const skipTheLine = asRecord(guestExperienceContent?.skipTheLine);
    if (asBoolean(skipTheLine?.tickets)) return 'tickets';
    if (asBoolean(skipTheLine?.separateEntrance)) return 'separate_entrance';
    if (asBoolean(skipTheLine?.expressSecurity)) return 'express_security';
    if (asBoolean(skipTheLine?.expressElevators)) return 'express_elevators';
    return 'tickets';
  });
  const currentGuideMaterials = joinLines(
    asRecordArray(guestExperienceContent?.guideMaterials).map((row) => asString(row.label) ?? '')
  );
  const fallbackOptionTitle = option.title || `Option ${Math.max(1, (optionCount ?? 0) + 1)}`;
  const currentLanguages = joinLines(option.languages);
  const [guideMaterialsEnabled, setGuideMaterialsEnabled] = useState(
    currentGuideMaterials.trim().length > 0
  );
  const savedDurationValidityMode =
    asString(asRecord(operationsContent?.logistics)?.durationValidityMode) ??
    asString(merchandisingContent?.durationValidityMode) ??
    'specific_duration';
  const [durationValidityKind, setDurationValidityKind] = useState<'duration' | 'validity'>(
    savedDurationValidityMode === 'valid_from_date_booked' ||
      savedDurationValidityMode === 'valid_from_first_activation' ||
      savedDurationValidityMode === 'valid_on_date_booked'
      ? 'validity'
      : 'duration'
  );

  const [pricingTierRows, setPricingTierRows] = useState<RowData[]>(() =>
    parsePricingTiersToRows(option.pricingTiers)
  );
  const [pricingDateBlockRows, setPricingDateBlockRows] = useState<RowData[]>(() =>
    parsePricingDateBlocksToRows(pricingContent?.pricingDateBlocks)
  );
  const [operatingWindows, setOperatingWindows] = useState<OperatingWindow[]>(() =>
    parseOperatingWindows(scheduleRules?.operatingWindows)
  );
  const [blackoutRows, setBlackoutRows] = useState<RowData[]>(() =>
    parseRows(scheduleRules?.blackoutDates, ['startDate', 'endDate', 'reason', 'scope'], 'blackout')
  );
  const [addonRows, setAddonRows] = useState<RowData[]>(() =>
    parseOptionAddons(guestExperienceContent?.addons)
  );
  const specialPricingCategoryRows = useMemo(() => {
    const mapped = new Map<string, RowData>();
    for (const row of pricingTierRows) {
      const specialCategoryId = findSpecialPricingCategoryId(asString(row.label));
      if (specialCategoryId) {
        mapped.set(specialCategoryId, row);
      }
    }
    return mapped;
  }, [pricingTierRows]);

  const updateSpecialPricingCategory = (
    categoryId: (typeof SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES)[number]['id'],
    next: { enabled?: boolean; amount?: string }
  ) => {
    const category = SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES.find((item) => item.id === categoryId);
    if (!category) return;

    setPricingTierRows((currentRows) => {
      const nextRows = [...currentRows];
      const existingIndex = nextRows.findIndex(
        (row) => findSpecialPricingCategoryId(asString(row.label)) === categoryId
      );

      if (next.enabled === false) {
        if (existingIndex >= 0) nextRows.splice(existingIndex, 1);
        return nextRows;
      }

      const existingRow = existingIndex >= 0 ? nextRows[existingIndex] : null;
      const updatedRow: RowData = {
        id:
          asString(existingRow?.id) ||
          createRowId(`pricing-category-${categoryId}`, currentRows.length),
        label: category.label,
        amount: next.amount ?? toInputValue(existingRow?.amount),
        kind: asString(existingRow?.kind) || 'base',
        appliesTo: asString(existingRow?.appliesTo),
        minPartySize: toInputValue(existingRow?.minPartySize),
        maxPartySize: toInputValue(existingRow?.maxPartySize),
        description: asString(existingRow?.description),
      };

      if (existingIndex >= 0) {
        nextRows[existingIndex] = updatedRow;
      } else {
        nextRows.push(updatedRow);
      }

      return nextRows;
    });
    markDirty();
  };
  useEffect(() => {
    if (state.status === 'success') {
      const submitIntent = submitIntentRef.current;
      toast.success(state.message);
      markClean();
      if (state.redirectTo) {
        window.location.assign(state.redirectTo);
        return;
      }
      if (submitIntent.type === 'continue') {
        setCurrentSection(submitIntent.nextSection);
      }
      onSaveSuccess?.(state, submitIntent);
      return;
    }

    if (state.status === 'error') {
      markSubmitComplete();
      toast.error(state.message);
    }
  }, [markClean, markSubmitComplete, onSaveSuccess, state, toast]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const sectionStatus = useMemo(() => {
    return getOptionEditorSectionCompletion(option);
  }, [option]);
  const completionPct = getCompletionPercent(sectionStatus);
  const currentSectionIndex = OPTION_EDITOR_SECTIONS.findIndex(
    (section) => section.id === currentSection
  );
  const nextSection =
    currentSectionIndex >= 0 && currentSectionIndex < OPTION_EDITOR_SECTIONS.length - 1
      ? OPTION_EDITOR_SECTIONS[currentSectionIndex + 1]?.id
      : null;

  const setSubmitIntent = (intent: OptionStudioSubmitIntent) => {
    submitIntentRef.current = intent;
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      className="studio-form studio-guided-form"
      onChange={markDirty}
      onSubmitCapture={markSubmitting}
    >
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}
      {shouldAutoDefault ? <input type="hidden" name="isDefault" value="on" /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Option Studio</span>
          <h2>{isCreate ? 'Create booking option' : 'Option workflow'}</h2>
          <p className="field-hint">
            Use the approved 4-step flow to define setup, logistics, availability, pricing, and
            cut-off details.
          </p>
          <GuardedBackLink
            href={`/tours/${tourId}?section=options`}
            confirmDiscard={confirmDiscard}
          >
            Back to product
          </GuardedBackLink>
        </div>
        <StatusBadge tone={option.state}>{option.state}</StatusBadge>
      </header>
      {state.status === 'error' ? (
        <p className="form-alert form-alert-error" role="alert">
          {state.message || 'Save failed. Please review the form and try again.'}
        </p>
      ) : null}
      <div className="ts-option-wizard-shell">
        <aside className="ts-option-progress-card" aria-label="Option progress">
          <div className="ts-option-progress-card-top">
            <span className="ts-option-progress-kicker">
              {isCreate ? 'New option' : 'Current option'}
            </span>
            <strong>{option.title?.trim() || 'Untitled option'}</strong>
            <p>{completionPct}% complete</p>
          </div>
          <div className="ts-option-progress-meter" aria-hidden="true">
            <span style={{ width: `${completionPct}%` }} />
          </div>
          <div className="ts-option-progress-list">
            {OPTION_EDITOR_SECTIONS.map(({ id, label }, index) => (
              <button
                key={id}
                type="button"
                className="ts-option-progress-step"
                data-active={currentSection === id ? 'true' : undefined}
                data-state={sectionStatus[id]}
                onClick={() => setCurrentSection(id)}
              >
                <span className="ts-option-progress-step-num">{index + 1}</span>
                <span className="ts-option-progress-step-copy">
                  <strong>{label}</strong>
                  <span>
                    {sectionStatus[id] === 'ready'
                      ? 'Ready'
                      : sectionStatus[id] === 'blocked'
                        ? 'Needs attention'
                        : 'In progress'}
                  </span>
                </span>
              </button>
            ))}
          </div>
          <GuardedBackLink
            href={`/tours/${tourId}?section=options`}
            confirmDiscard={confirmDiscard}
          >
            Back to product
          </GuardedBackLink>
        </aside>

        <div className="ts-option-wizard-main">
          <section
            id="option-identity"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'option-setup' ? 'true' : undefined}
            aria-hidden={currentSection !== 'option-setup'}
          >
            <div className="studio-guided-section-head">
              <h3>Option setup</h3>
              <StatusBadge tone={sectionStatus['option-setup']}>
                {sectionStatus['option-setup']}
              </StatusBadge>
            </div>
            <p>Keep only the approved GYG option-setup fields in this step.</p>
            <input type="hidden" name="status" value={option.status} />
            <input
              type="hidden"
              name="sortOrder"
              value={option.sortOrder !== null ? String(option.sortOrder) : ''}
            />
            <input
              type="hidden"
              name="isDefault"
              value={shouldAutoDefault || option.isDefault ? 'on' : ''}
            />
            <input type="hidden" name="durationValidityKind" value={durationValidityKind} />
            <div className="studio-form-grid">
              <label className="field field-span-full">
                <span>Option title</span>
                <input
                  type="text"
                  name="title"
                  maxLength={200}
                  defaultValue={option.title || fallbackOptionTitle}
                  placeholder="Please insert your text in English"
                />
              </label>
              <label className="field">
                <span>Option reference code</span>
                <input
                  type="text"
                  name="internalLabel"
                  maxLength={80}
                  defaultValue={asString(identityContent?.internalLabel) ?? 'default'}
                />
              </label>
              <div className="field" />
              <label className="field field-span-full">
                <span>Option description</span>
                <textarea
                  name="description"
                  rows={4}
                  maxLength={255}
                  defaultValue={option.description ?? ''}
                  placeholder="Please insert your text in English"
                />
              </label>
              <label className="field">
                <span>Maximum group size</span>
                <select
                  name="maxGroupSize"
                  defaultValue={toInputValue(asRecord(operationsContent?.logistics)?.maxGroupSize)}
                >
                  <option value="">Choose one...</option>
                  {Array.from({ length: 100 }, (_, index) => index + 1).map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field" />
              <TaxonomyMultiSelect
                name="languages"
                label="What languages is the activity offered in?"
                options={LANGUAGES.map((language) => language.name)}
                defaultValue={currentLanguages}
                hint="List all available languages to attract more customers."
                maxItems={12}
                onChange={markDirty}
              />
              <div className="field field-span-full">
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    checked={guideMaterialsEnabled}
                    onChange={(event) => {
                      setGuideMaterialsEnabled(event.target.checked);
                      markDirty();
                    }}
                  />
                  <span>Add guide materials (optional)</span>
                </label>
              </div>
              {guideMaterialsEnabled ? (
                <TaxonomyMultiSelect
                  name="guideMaterials"
                  label="Guide materials"
                  options={GYG_GUIDE_MATERIALS}
                  defaultValue={currentGuideMaterials}
                  hint="Choose the materials offered with this option."
                  maxItems={6}
                  onChange={markDirty}
                />
              ) : (
                <input type="hidden" name="guideMaterials" value="" />
              )}
              <div className="field field-span-full">
                <span>Is this a private activity?</span>
                <p className="field-hint">
                  This means that only one group or person can participate. There won&apos;t be
                  other customers in the same activity.
                </p>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="privateActivity"
                      value="no"
                      defaultChecked={
                        !asBoolean(identityContent?.isPrivate ?? identityContent?.privateFlag)
                      }
                    />
                    <span>No</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="privateActivity"
                      value="yes"
                      defaultChecked={asBoolean(
                        identityContent?.isPrivate ?? identityContent?.privateFlag
                      )}
                    />
                    <span>Yes</span>
                  </label>
                </div>
              </div>
              <div className="field field-span-full">
                <span>Will the customer skip the line to get in? If so, which line?</span>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="skipTheLineEnabled"
                      value="no"
                      checked={!skipTheLineEnabled}
                      onChange={() => {
                        setSkipTheLineEnabled(false);
                        markDirty();
                      }}
                    />
                    <span>No</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="skipTheLineEnabled"
                      value="yes"
                      checked={skipTheLineEnabled}
                      onChange={() => {
                        setSkipTheLineEnabled(true);
                        markDirty();
                      }}
                    />
                    <span>Yes</span>
                  </label>
                </div>
                {skipTheLineEnabled ? (
                  <label className="field" style={{ marginTop: 12 }}>
                    <span>Which line?</span>
                    <select
                      name="skipTheLineMode"
                      value={skipTheLineMode}
                      onChange={(event) => {
                        setSkipTheLineMode(event.target.value);
                        markDirty();
                      }}
                    >
                      <option value="tickets">Skip the line to get tickets</option>
                      <option value="separate_entrance">
                        Skip the line through a separate entrance
                      </option>
                      <option value="express_security">
                        Skip the line through express security check
                      </option>
                      <option value="express_elevators">
                        Skip the line through express elevators
                      </option>
                    </select>
                  </label>
                ) : (
                  <input type="hidden" name="skipTheLineMode" value="" />
                )}
              </div>
              <div className="field field-span-full">
                <span>Is the activity wheelchair accessible?</span>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="wheelchairAccess"
                      value="no"
                      defaultChecked={
                        !asBoolean(
                          asRecord(guestExperienceContent?.accessibility)?.wheelchairAccessible
                        )
                      }
                    />
                    <span>No</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="wheelchairAccess"
                      value="yes"
                      defaultChecked={asBoolean(
                        asRecord(guestExperienceContent?.accessibility)?.wheelchairAccessible
                      )}
                    />
                    <span>Yes</span>
                  </label>
                </div>
              </div>
              <div className="field field-span-full">
                <span>Duration or validity</span>
                <p className="field-hint">
                  Some activities start and stop at specific times, like a tour. Others allow
                  customers to use their ticket anytime within a certain amount of time.
                </p>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="_durationValidityKind"
                      value="duration"
                      checked={durationValidityKind === 'duration'}
                      onChange={() => {
                        setDurationValidityKind('duration');
                        markDirty();
                      }}
                    />
                    <span>
                      It lasts for a specific amount of time (duration). Includes transfer time.
                    </span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="_durationValidityKind"
                      value="validity"
                      checked={durationValidityKind === 'validity'}
                      onChange={() => {
                        setDurationValidityKind('validity');
                        markDirty();
                      }}
                    />
                    <span>
                      Customers can use their ticket anytime during a certain period (validity)
                    </span>
                  </label>
                </div>
                {durationValidityKind === 'duration' ? (
                  <div className="studio-form-grid" style={{ marginTop: 12 }}>
                    <label className="field">
                      <span>Duration</span>
                      <input
                        type="text"
                        name="durationOverride"
                        defaultValue={asString(merchandisingContent?.durationOverride) ?? ''}
                        placeholder="Example: 3-hour guided tour"
                      />
                    </label>
                    <input type="hidden" name="durationValidityMode" value="specific_duration" />
                  </div>
                ) : (
                  <label className="field" style={{ marginTop: 12 }}>
                    <span>Validity</span>
                    <select name="durationValidityMode" defaultValue={savedDurationValidityMode}>
                      <option value="valid_from_date_booked">
                        Valid for a period of time from date booked
                      </option>
                      <option value="valid_from_first_activation">
                        Valid for a period of time from first activation
                      </option>
                      <option value="valid_on_date_booked">Valid on the date booked</option>
                    </select>
                    <input type="hidden" name="durationOverride" value="" />
                  </label>
                )}
              </div>
            </div>
          </section>

          <div
            className="ts-availability-subnav"
            data-collapsed={currentSection !== 'availability-pricing' ? 'true' : undefined}
            aria-label="Availability and pricing substeps"
          >
            {AVAILABILITY_SUBSTEPS.map((substep, index) => (
              <button
                key={substep.id}
                type="button"
                data-active={availabilitySubstep === substep.id ? 'true' : undefined}
                onClick={() => setAvailabilitySubstep(substep.id)}
              >
                <span>{index + 1}</span>
                {substep.label}
              </button>
            ))}
          </div>

          <section
            id="option-pricing-basis"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'entry'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'entry'
            }
          >
            <div className="studio-guided-section-head">
              <h3>Availability &amp; Pricing</h3>
              <StatusBadge tone={sectionStatus['availability-pricing']}>
                {sectionStatus['availability-pricing']}
              </StatusBadge>
            </div>
            <div className="ts-option-step-cluster-head">
              <h4>Entry screen</h4>
              <p>This will apply to all the schedules added to this option.</p>
            </div>
            <div className="studio-form-grid">
              <div className="field field-span-full">
                <span>How do you set your availability?</span>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="availabilityType"
                      value="START_TIME"
                      checked={availabilityTypeState === 'START_TIME'}
                      onChange={(event) => {
                        setAvailabilityTypeState(
                          event.target.value as 'START_TIME' | 'OPENING_HOURS'
                        );
                        markDirty();
                      }}
                    />
                    <span>
                      Time slots
                      <small className="field-hint">
                        Example: walking tour starting at 9:00 AM, 11:00 AM, and 2:00 PM
                      </small>
                    </span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="availabilityType"
                      value="OPENING_HOURS"
                      checked={availabilityTypeState === 'OPENING_HOURS'}
                      onChange={(event) => {
                        setAvailabilityTypeState(
                          event.target.value as 'START_TIME' | 'OPENING_HOURS'
                        );
                        markDirty();
                      }}
                    />
                    <span>
                      Opening hours
                      <small className="field-hint">
                        Example: museum open from Mon to Sat, between 9:00 AM and 7:00 PM
                      </small>
                    </span>
                  </label>
                </div>
              </div>
              <div className="field field-span-full">
                <span>How do you set your prices?</span>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="pricingType"
                      value="PER_PERSON"
                      checked={pricingTypeState === 'PER_PERSON'}
                      onChange={(event) => {
                        setPricingTypeState(event.target.value);
                        markDirty();
                      }}
                    />
                    <span>
                      Price per person
                      <small className="field-hint">
                        Set different prices for adults, youth, child, etc.
                      </small>
                    </span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="pricingType"
                      value="PER_GROUP"
                      checked={
                        pricingTypeState === 'PER_GROUP' || pricingTypeState === 'PER_VEHICLE'
                      }
                      onChange={() => {
                        setPricingTypeState('PER_GROUP');
                        markDirty();
                      }}
                    />
                    <span>
                      Price per group/vehicle
                      <small className="field-hint">
                        Set different prices based on group size, vehicle type, etc.
                      </small>
                    </span>
                  </label>
                </div>
              </div>
              <div className="field field-span-full">
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={() => setAvailabilitySubstep('schedule')}
                >
                  Add new schedule
                </button>
              </div>
            </div>
          </section>

          <section
            id="option-pricing-categories"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' ||
              availabilitySubstep !== 'pricing-categories'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' ||
              availabilitySubstep !== 'pricing-categories'
            }
          >
            <div className="studio-guided-section-head">
              <h3>Availability &amp; Pricing</h3>
              <StatusBadge tone={sectionStatus['availability-pricing']}>
                {sectionStatus['availability-pricing']}
              </StatusBadge>
            </div>
            <div className="ts-option-step-cluster-head">
              <h4>Pricing Categories</h4>
              <p>
                Choose the pricing categories this option offers. The availability source uses one
                base category plus optional traveler and restricted-access categories.
              </p>
            </div>
            <div className="field field-span-full">
              <span>Base category</span>
              <p className="field-hint">
                Every option keeps one default base category. Its actual amount is set in the
                <strong> Price</strong> step.
              </p>
              <div className="studio-checkbox-grid">
                <label className="studio-checkbox" data-active="true">
                  <input type="checkbox" checked readOnly />
                  <span>{getPrimaryPriceLabel(pricingTypeState)}</span>
                </label>
              </div>
              <input type="hidden" name="ageRangeIds" value="adult" />
            </div>

            <div className="field field-span-full">
              <span>Standard traveler categories</span>
              <p className="field-hint">Keep traveler age ranges only inside Pricing Categories.</p>
              <div className="studio-checkbox-grid">
                {STANDARD_TRAVELER_CATEGORIES.map((ageRange) => {
                  const ageRangeMeta = ageRange as {
                    id: OptionTravelerCategoryId;
                    label: string;
                    minAge: number | null;
                    maxAge: number | null;
                  };
                  const isSelected = selectedAgeRangeIds.includes(ageRange.id);

                  return (
                    <label key={ageRangeMeta.id} className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="ageRangeIds"
                        value={ageRangeMeta.id}
                        checked={isSelected}
                        onChange={(event) => {
                          setSelectedAgeRangeIds((currentIds) => {
                            if (event.target.checked) {
                              return [...currentIds, ageRangeMeta.id].filter(
                                (value, index, values) => values.indexOf(value) === index
                              );
                            }

                            return currentIds.filter((value) => value !== ageRangeMeta.id);
                          });
                        }}
                      />
                      <span>
                        {ageRangeMeta.label}
                        {ageRangeMeta.minAge !== null || ageRangeMeta.maxAge !== null ? (
                          <small className="field-hint">
                            {ageRangeMeta.minAge ?? 0}
                            {ageRangeMeta.maxAge !== null ? ` to ${ageRangeMeta.maxAge}` : '+'}{' '}
                            years
                          </small>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="field field-span-full">
              <span>Restricted-access categories from source</span>
              <p className="field-hint">
                The supplied availability document includes the additional categories below.
              </p>
              <div className="studio-form-grid">
                {SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES.map((category) => {
                  const row = specialPricingCategoryRows.get(category.id);

                  return (
                    <div key={category.id} className="field field-span-full">
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={Boolean(row)}
                          onChange={(event) =>
                            updateSpecialPricingCategory(category.id, {
                              enabled: event.target.checked,
                            })
                          }
                        />
                        <span>{category.label}</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section
            id="option-scheduling"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'schedule'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'schedule'
            }
          >
            <div className="studio-guided-section-head">
              <h3>Availability &amp; Pricing</h3>
              <StatusBadge tone={sectionStatus['availability-pricing']}>
                {sectionStatus['availability-pricing']}
              </StatusBadge>
            </div>
            <div className="ts-option-step-cluster-head">
              <h4>Schedule</h4>
              <p>Build the operating schedule for this option.</p>
            </div>
            <div className="studio-form-grid">
              <input type="hidden" name="availabilityType" value={availabilityTypeState} />
              <input
                type="hidden"
                name="scheduleTimezone"
                value={asString(scheduleRules?.timezone) ?? 'Europe/Istanbul'}
              />
              <label className="field field-span-full">
                <span>Name your schedule</span>
                <input
                  type="text"
                  name="scheduleDisplayName"
                  defaultValue={asString(recurrence?.label)}
                  placeholder="E.g. Summer, Weekends price..."
                  onChange={markDirty}
                />
              </label>
              <label className="field">
                <span>What&apos;s the starting date of your activity?</span>
                <input
                  type="date"
                  name="recurrenceStartDate"
                  defaultValue={asString(recurrence?.startDate)}
                />
              </label>
              <div className="field field-span-full">
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    checked={scheduleHasEndDate}
                    onChange={(event) => {
                      setScheduleHasEndDate(event.target.checked);
                      markDirty();
                    }}
                  />
                  <span>My activity has an end date</span>
                </label>
              </div>
              {scheduleHasEndDate ? (
                <label className="field">
                  <span>End date</span>
                  <input
                    type="date"
                    name="recurrenceEndDate"
                    defaultValue={asString(recurrence?.endDate)}
                  />
                </label>
              ) : (
                <input type="hidden" name="recurrenceEndDate" value="" />
              )}
              <input
                type="hidden"
                name="recurrenceFrequency"
                value={asString(recurrence?.frequency) || 'weekly'}
              />
              <input
                type="hidden"
                name="recurrenceInterval"
                value={toInputValue(recurrence?.interval || 1)}
              />
              <input
                type="hidden"
                name="bookingCutoffHours"
                value={toInputValue(recurrence?.bookingCutoffHours)}
              />
            </div>

            <div className="field field-span-full">
              <span>Standard weekly schedule</span>
              <p className="field-hint">
                Add recurring opening windows or time slots by weekday. Use the builder below to
                define the weekly operating pattern.
              </p>
            </div>

            <DayOfWeekSelector
              name="recurrenceDaysOfWeek"
              label="Operating days"
              defaultValue={
                Array.isArray(recurrence?.daysOfWeek)
                  ? recurrence.daysOfWeek.join(', ')
                  : asString(recurrence?.daysOfWeek)
              }
              hint="Choose which weekdays this schedule runs."
              onChange={markDirty}
            />

            <div className="field field-span-full">
              <span>Regular schedule builder</span>
              <p className="field-hint">
                {availabilityTypeState === 'START_TIME'
                  ? 'Create regular time slots for the selected operating days.'
                  : 'Set the standard opening-hour windows for the selected operating days.'}
              </p>
              <OperatingWindowBuilder
                name="operatingWindows"
                value={operatingWindows}
                onChange={(next) => {
                  setOperatingWindows(next);
                  markDirty();
                }}
              />
            </div>

            <div className="field field-span-full">
              <span>Exceptions</span>
              <p className="field-hint">
                Use this if you want different operating hours on a special day, like Easter or
                Christmas.
              </p>
              <InlineRepeaterTable
                name="blackoutDates"
                value={blackoutRows}
                onChange={(next) => {
                  setBlackoutRows(next);
                  markDirty();
                }}
                columns={blackoutColumns}
                addLabel="Add date"
                emptyMessage="No schedule exceptions configured."
              />
            </div>
          </section>

          <section
            id="option-capacity"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'capacity'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'capacity'
            }
          >
            <div className="studio-guided-section-head">
              <h3>Availability &amp; Pricing</h3>
              <StatusBadge tone={sectionStatus['availability-pricing']}>
                {sectionStatus['availability-pricing']}
              </StatusBadge>
            </div>
            <div className="ts-option-step-cluster-head">
              <h4>Capacity</h4>
              <p>Set how many customers can be sold into this option.</p>
            </div>
            <div className="studio-form-grid">
              <input
                type="hidden"
                name="capacityMode"
                value={availabilityTypeState === 'START_TIME' ? 'per_time_slot' : 'fixed_total'}
              />
              <label className="field">
                <span>Minimum travelers to run</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="minGuests"
                  defaultValue={toInputValue(capacityRules?.minGuests)}
                />
              </label>
              <label className="field">
                <span>
                  {pricingTypeState === 'PER_GROUP' || pricingTypeState === 'PER_VEHICLE'
                    ? 'Maximum group / vehicle capacity'
                    : 'Maximum capacity'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="maxGuests"
                  defaultValue={toInputValue(capacityRules?.maxGuests)}
                />
              </label>
              <label className="field">
                <span>Maximum customers per booking</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="perBookingMax"
                  defaultValue={toInputValue(capacityRules?.perBookingMax)}
                />
              </label>
            </div>
          </section>

          <section
            id="option-pricing-tiers"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'price'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'price'
            }
          >
            <div className="ts-option-step-cluster-head">
              <h4>Price</h4>
              <p>
                Set the actual selling prices for the categories selected earlier, then add any
                custom rules or date-based overrides.
              </p>
            </div>
            <div className="studio-form-grid">
              <label className="field">
                <span>{getPrimaryPriceLabel(pricingTypeState)}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="price"
                  defaultValue={option.price ?? ''}
                />
              </label>
              <input
                type="hidden"
                name="originalPrice"
                value={toInputValue(option.originalPrice)}
              />
              <input type="hidden" name="discountPct" value={toInputValue(option.discountPct)} />
            </div>

            {pricingTypeState === 'PER_PERSON' ? (
              <div className="field field-span-full">
                <span>Traveler category prices</span>
                <p className="field-hint">
                  Only the categories selected in <strong>Pricing Categories</strong> are shown
                  here.
                </p>
                <div className="studio-form-grid">
                  {STANDARD_TRAVELER_CATEGORIES.filter((ageRange) =>
                    selectedAgeRangeIdSet.has(ageRange.id)
                  ).map((ageRange) => (
                    <label key={`${ageRange.id}-price`} className="field">
                      <span>{ageRange.label} price</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        name={getTravelerPriceFieldName(ageRange.id)}
                        defaultValue={travelerPricingDefaults[ageRange.id] ?? ''}
                        data-emphasis={travelerSpecificPricingDeemphasized ? 'low' : 'normal'}
                      />
                    </label>
                  ))}
                  {selectedAgeRangeIdSet.has('child') ? (
                    <div className="field field-span-full">
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          name="childMustBeWithAdult"
                          defaultChecked={asBoolean(pricingContent?.childMustBeWithAdult)}
                        />
                        <span>Children must be accompanied by an adult</span>
                      </label>
                    </div>
                  ) : (
                    <input type="hidden" name="childMustBeWithAdult" value="" />
                  )}
                  {SOURCE_TRUTH_SPECIAL_PRICING_CATEGORIES.filter((category) =>
                    specialPricingCategoryRows.has(category.id)
                  ).map((category) => {
                    const row = specialPricingCategoryRows.get(category.id);
                    return (
                      <label key={`${category.id}-price`} className="field">
                        <span>{category.label} price</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={toInputValue(row?.amount)}
                          onChange={(event) =>
                            updateSpecialPricingCategory(category.id, {
                              enabled: true,
                              amount: event.target.value,
                            })
                          }
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <input type="hidden" name="childPrice" value="" />
                <input type="hidden" name="infantPrice" value="" />
                <input type="hidden" name="seniorPrice" value="" />
                <input type="hidden" name="youthPrice" value="" />
                <input type="hidden" name="childMustBeWithAdult" value="" />
              </>
            )}

            {!selectedAgeRangeIdSet.has('child') ? (
              <input type="hidden" name="childPrice" value="" />
            ) : null}
            {!selectedAgeRangeIdSet.has('infant') ? (
              <input type="hidden" name="infantPrice" value="" />
            ) : null}
            {!selectedAgeRangeIdSet.has('senior') ? (
              <input type="hidden" name="seniorPrice" value="" />
            ) : null}
            {!selectedAgeRangeIdSet.has('youth') ? (
              <input type="hidden" name="youthPrice" value="" />
            ) : null}

            <div className="field field-span-full">
              <span>Custom pricing rules</span>
              <p className="field-hint">
                Use this for party-size pricing, private upgrades, or any extra categories that do
                not fit the base traveler fields above.
              </p>
              <InlineRepeaterTable
                name="pricingTiers"
                value={pricingTierRows}
                onChange={(next) => {
                  setPricingTierRows(next);
                  markDirty();
                }}
                columns={pricingTierColumns}
                addLabel="Add pricing rule"
                emptyMessage="No custom pricing rules configured."
              />
            </div>

            <div className="field field-span-full">
              <span>Date-based pricing</span>
              <p className="field-hint">
                Override prices for specific date ranges. When a date block matches, it takes
                precedence over the standard category price.
              </p>
              <input
                type="hidden"
                name="pricingDateBlocks"
                value={JSON.stringify(pricingDateBlockRows)}
              />
              <InlineRepeaterTable
                name="_pricingDateBlocksTable"
                value={pricingDateBlockRows}
                onChange={(next) => {
                  setPricingDateBlockRows(next);
                  markDirty();
                }}
                columns={pricingDateBlockColumns}
                addLabel="Add date block"
                emptyMessage="No date-block pricing configured."
              />
            </div>
          </section>

          <section
            id="option-meeting-pickup"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'meeting-point-pickup' ? 'true' : undefined}
            aria-hidden={currentSection !== 'meeting-point-pickup'}
          >
            <div className="studio-guided-section-head">
              <h3>Meeting point or pickup</h3>
              <StatusBadge tone={sectionStatus['meeting-point-pickup']}>
                {sectionStatus['meeting-point-pickup']}
              </StatusBadge>
            </div>
            <p>
              Choose how guests start the activity and capture the exact logistics details for that
              mode.
            </p>
            <div className="studio-form-grid">
              <div className="field field-span-full">
                <span>How do customers get to the activity?</span>
                <div className="studio-radio-group">
                  {(['meeting-point', 'pickup'] as const).map((mode) => (
                    <label key={mode} className="studio-checkbox">
                      <input
                        type="radio"
                        name="logisticsMode"
                        value={mode}
                        checked={logisticsMode === mode}
                        onChange={() => {
                          setLogisticsMode(mode);
                          markDirty();
                        }}
                      />
                      <span>
                        {mode === 'meeting-point'
                          ? 'They go to the starting point of the activity by themselves (e.g. meeting point, entrance)'
                          : 'They get picked up (by bus, car, etc.)'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {logisticsMode === 'meeting-point' ? (
                <>
                  <div className="field field-span-full">
                    <span>Meeting point</span>
                    <p className="field-hint">
                      Add meeting point addresses, explain how customers recognize the spot, and
                      upload a meeting point picture.
                    </p>
                  </div>
                  <div className="field field-span-full">
                    <span>Add meeting point address</span>
                    <input
                      type="hidden"
                      name="meetingAddresses"
                      value={serializeMeetingAddressRows(meetingAddressRows)}
                    />
                    <InlineRepeaterTable
                      name="_meetingAddressesTable"
                      columns={meetingAddressColumns}
                      value={meetingAddressRows}
                      onChange={(next) => {
                        setMeetingAddressRows(next);
                        markDirty();
                      }}
                      addLabel="Add address"
                      emptyMessage="No meeting point addresses configured yet."
                      maxRows={24}
                    />
                  </div>
                  <label className="field field-span-full">
                    <span>Describe the meeting point (optional)</span>
                    <p className="field-hint">
                      Is there a specific landmark to look out for? How will customers recognize the
                      guide?
                    </p>
                    <textarea
                      name="meetingOverrideInstructions"
                      rows={4}
                      defaultValue={asString(meetingOverride?.instructions)}
                      placeholder="Please insert your text in English"
                    />
                  </label>
                  <MediaPickerField
                    name="meetingPointPhotoUrl"
                    label="Meeting point picture (optional)"
                    defaultValue={asString(logisticsContent?.meetingPointPhotoUrl) ?? ''}
                    hint="Make sure you show a recognizable landmark or place to meet in your image."
                    uploadCategory="meeting-point"
                    onChange={markDirty}
                  />
                  <div className="field field-span-full">
                    <span>When do customers need to arrive?</span>
                    <p className="field-hint">
                      Do customers need to arrive early to be ready for their activity - for
                      example, to pick up tickets, paperwork, or equipment?
                    </p>
                    <select
                      name="arrivalTimingNote"
                      defaultValue={asString(logisticsContent?.arrivalTimingNote) ?? '15_minutes'}
                    >
                      {MEETING_ARRIVAL_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="hidden"
                    name="meetingPoint"
                    value={asString(meetingAddressRows[0]?.address) ?? option.meetingPoint ?? ''}
                  />
                  <input
                    type="hidden"
                    name="meetingOverrideLabel"
                    value={asString(meetingOverride?.label) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="meetingOverrideAddress"
                    value={
                      asString(meetingAddressRows[0]?.address) ??
                      asString(meetingOverride?.address) ??
                      ''
                    }
                  />
                  <input type="hidden" name="pickupAreas" value={JSON.stringify(pickupAreaRows)} />
                  <input
                    type="hidden"
                    name="pickupTimingNote"
                    value={asString(logisticsContent?.pickupTimingNote) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="pickupConfirmationNote"
                    value={asString(logisticsContent?.pickupConfirmationNote) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="pickupDescription"
                    value={asString(logisticsContent?.pickupDescription) ?? ''}
                  />
                </>
              ) : null}

              {logisticsMode === 'pickup' ? (
                <>
                  <div className="field field-span-full">
                    <span>Pickup service</span>
                  </div>
                  <div className="field field-span-full">
                    <span>Where will you pick up your customers?</span>
                    <div className="studio-checkbox-grid">
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupCoverageMode"
                          value="service_area"
                          checked={pickupCoverageMode === 'service_area'}
                          onChange={() => {
                            setPickupCoverageMode('service_area');
                            markDirty();
                          }}
                        />
                        <span>From any address within a specific area</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupCoverageMode"
                          value="defined_locations"
                          checked={pickupCoverageMode === 'defined_locations'}
                          onChange={() => {
                            setPickupCoverageMode('defined_locations');
                            markDirty();
                          }}
                        />
                        <span>
                          From a defined list of pickup locations (hotels, airports, etc.)
                        </span>
                      </label>
                    </div>
                  </div>
                  <div className="field field-span-full">
                    <span>
                      {pickupCoverageMode === 'service_area'
                        ? 'Add the area you offer your pickup service'
                        : 'Add the pickup locations'}
                    </span>
                    <p className="field-hint">
                      {pickupCoverageMode === 'service_area'
                        ? 'Describe the service area or neighborhood coverage offered for pickup.'
                        : 'Add the concrete pickup points available for this option.'}
                    </p>
                    <input
                      type="hidden"
                      name="pickupAreas"
                      value={JSON.stringify(pickupAreaRows)}
                    />
                    <InlineRepeaterTable
                      name="_pickupAreasTable"
                      columns={pickupAreaColumns}
                      value={pickupAreaRows}
                      onChange={(next) => {
                        setPickupAreaRows(next);
                        markDirty();
                      }}
                      addLabel={
                        pickupCoverageMode === 'service_area' ? 'Add area' : 'Add pickup location'
                      }
                      emptyMessage={
                        pickupCoverageMode === 'service_area'
                          ? 'No pickup service areas configured yet.'
                          : 'No pickup locations configured yet.'
                      }
                      maxRows={24}
                    />
                  </div>
                  {pickupCoverageMode === 'service_area' ? (
                    <div className="field field-span-full">
                      <span>Pickup service region</span>
                      <p className="field-hint">
                        Define the center and radius for hotel/address pickup. Customers will select
                        their hotel location during checkout and payment is blocked when the
                        coordinate is outside this region.
                      </p>
                      <input type="hidden" name="pickupGeofence" value={pickupGeofenceValue} />
                      <GoogleMapsPicker
                        lat={pickupZoneLocation.lat}
                        lng={pickupZoneLocation.lng}
                        address={pickupZoneLocation.address}
                        onLocationChange={(location) => {
                          setPickupZoneLocation(location);
                          markDirty();
                        }}
                      />
                      <label className="field" style={{ marginTop: 12 }}>
                        <span>Pickup radius in meters</span>
                        <input
                          name="_pickupRadiusMeters"
                          type="number"
                          min={50}
                          max={50000}
                          step={50}
                          value={pickupZoneRadiusMeters}
                          onChange={(event) => {
                            setPickupZoneRadiusMeters(event.target.value);
                            markDirty();
                          }}
                        />
                      </label>
                      {pickupGeofenceValue ? (
                        <p className="field-hint">
                          Region ready: {pickupZoneRadiusMeters}m around{' '}
                          {pickupZoneLocation.address || 'selected map point'}.
                        </p>
                      ) : (
                        <p className="form-alert form-alert-error">
                          Select a map point and radius to enable checkout geofence validation.
                        </p>
                      )}
                    </div>
                  ) : (
                    <input type="hidden" name="pickupGeofence" value="" />
                  )}
                  <div className="field field-span-full">
                    <span>When do you pick up your customers?</span>
                    <div className="studio-checkbox-grid">
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupLeadTimeMode"
                          value="at_start"
                          checked={pickupLeadTimeMode === 'at_start'}
                          onChange={() => {
                            setPickupLeadTimeMode('at_start');
                            markDirty();
                          }}
                        />
                        <span>At the activity start time</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupLeadTimeMode"
                          value="before_start"
                          checked={pickupLeadTimeMode === 'before_start'}
                          onChange={() => {
                            setPickupLeadTimeMode('before_start');
                            markDirty();
                          }}
                        />
                        <span>Before the activity starts</span>
                      </label>
                    </div>
                    {pickupLeadTimeMode === 'before_start' ? (
                      <label className="field" style={{ marginTop: 12 }}>
                        <span>When do you usually pick up your customers?</span>
                        <p className="field-hint">
                          Note that you&apos;ll still need to communicate the exact pickup time for
                          every booking.
                        </p>
                        <select
                          name="pickupTimingNote"
                          defaultValue={
                            asString(logisticsContent?.pickupTimingNote) ?? '0_30_minutes'
                          }
                        >
                          {PICKUP_WINDOW_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <input type="hidden" name="pickupTimingNote" value="at_activity_start_time" />
                    )}
                  </div>
                  <div className="field field-span-full">
                    <span>When can the customer expect your final pickup confirmation?</span>
                    <p className="field-hint">
                      We&apos;ll inform the customer about your suggested pickup details but
                      you&apos;re responsible to confirm the exact pickup details to each customer
                      individually.
                    </p>
                    <div className="studio-checkbox-grid">
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupConfirmationNote"
                          value="day_before"
                          defaultChecked={
                            (asString(logisticsContent?.pickupConfirmationNote) ?? 'day_before') ===
                            'day_before'
                          }
                        />
                        <span>The day before the activity takes place</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="pickupConfirmationNote"
                          value="after_location_selected"
                          defaultChecked={
                            asString(logisticsContent?.pickupConfirmationNote) ===
                            'after_location_selected'
                          }
                        />
                        <span>Directly after customer selects pickup location</span>
                      </label>
                    </div>
                  </div>
                  <label className="field field-span-full">
                    <span>Describe your pickup</span>
                    <p className="field-hint">
                      What should customers look for when waiting for their vehicle? Where should
                      they wait? If your pickup areas/places are very specific, describe them in
                      more detail.
                    </p>
                    <textarea
                      name="pickupDescription"
                      rows={3}
                      defaultValue={asString(logisticsContent?.pickupDescription)}
                    />
                  </label>
                  <input type="hidden" name="meetingPoint" value={option.meetingPoint ?? ''} />
                  <input
                    type="hidden"
                    name="meetingOverrideLabel"
                    value={asString(meetingOverride?.label) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="meetingOverrideAddress"
                    value={asString(meetingOverride?.address) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="meetingOverrideInstructions"
                    value={asString(meetingOverride?.instructions) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="meetingAddresses"
                    value={serializeMeetingAddressRows(meetingAddressRows)}
                  />
                  <input
                    type="hidden"
                    name="meetingPointPhotoUrl"
                    value={asString(logisticsContent?.meetingPointPhotoUrl) ?? ''}
                  />
                  <input
                    type="hidden"
                    name="arrivalTimingNote"
                    value={asString(logisticsContent?.arrivalTimingNote) ?? ''}
                  />
                </>
              ) : null}

              {logisticsMode === 'meeting-point' || logisticsMode === 'pickup' ? (
                <>
                  <div className="field field-span-full">
                    <span>Drop-off</span>
                    <p className="field-hint">
                      Where will you drop off the customer at the end of the activity?
                    </p>
                    <div className="studio-checkbox-grid">
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="dropoffMode"
                          value="same_place"
                          checked={dropoffMode === 'same_place'}
                          onChange={() => {
                            setDropoffMode('same_place');
                            markDirty();
                          }}
                        />
                        <span>
                          {logisticsMode === 'meeting-point'
                            ? 'At the same place you met them'
                            : 'At the same place you picked them up'}
                        </span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="dropoffMode"
                          value="different_place"
                          checked={dropoffMode === 'different_place'}
                          onChange={() => {
                            setDropoffMode('different_place');
                            markDirty();
                          }}
                        />
                        <span>At a different place</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="radio"
                          name="dropoffMode"
                          value="no_dropoff_service"
                          checked={dropoffMode === 'no_dropoff_service'}
                          onChange={() => {
                            setDropoffMode('no_dropoff_service');
                            markDirty();
                          }}
                        />
                        <span>
                          No drop-off service, the customer stays at the site or destination
                        </span>
                      </label>
                    </div>
                    <input
                      type="hidden"
                      name="dropoffAvailable"
                      value={dropoffMode === 'no_dropoff_service' ? 'no' : 'yes'}
                    />
                    <input type="hidden" name="dropoffDetails" value={dropoffMode} />
                  </div>
                  {logisticsMode === 'pickup' ? (
                    <label className="field field-span-full">
                      <span>Transportation</span>
                      <p className="field-hint">
                        What&apos;s the transportation used for pickup and drop-off?
                      </p>
                      <select
                        name="transportationTypes"
                        defaultValue={
                          asString(
                            asRecordArray(logisticsContent?.transportationTypes)[0]?.label
                          ) ?? ''
                        }
                      >
                        <option value="">Select a transportation type</option>
                        {MEETING_PICKUP_TRANSPORT_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <input type="hidden" name="transportationTypes" value="" />
                  )}
                </>
              ) : null}
            </div>
          </section>

          <section
            id="option-addons"
            className="studio-guided-section"
            data-collapsed={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'addons'
                ? 'true'
                : undefined
            }
            aria-hidden={
              currentSection !== 'availability-pricing' || availabilitySubstep !== 'addons'
            }
          >
            <div className="ts-option-step-cluster-head">
              <h4>Add-ons</h4>
              <p>
                Keep sellable extras attached to availability and pricing rather than as a separate
                editor flow.
              </p>
            </div>
            <div className="field field-span-full">
              <span>Add-on catalog</span>
              <p className="field-hint">
                Optional extras sold per person, per booking, or by quantity. Keep marketing copy in
                merchandising fields, not here.
              </p>
              <InlineRepeaterTable
                name="optionAddons"
                value={addonRows}
                onChange={(next) => {
                  setAddonRows(next);
                  markDirty();
                }}
                columns={optionAddonColumns}
                addLabel="Add add-on"
                emptyMessage="No add-ons configured."
              />
            </div>
          </section>

          <section
            id="option-policy"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'cutoff' ? 'true' : undefined}
            aria-hidden={currentSection !== 'cutoff'}
          >
            <div className="studio-guided-section-head">
              <h3>Cut-off</h3>
              <StatusBadge tone={sectionStatus.cutoff}>{sectionStatus.cutoff}</StatusBadge>
            </div>
            <div className="ts-option-step-cluster-head">
              <h4>Set your cut-off time</h4>
              <p>
                The cut-off time is the very latest you accept new bookings before the start time or
                end of opening hours.
              </p>
            </div>
            <div className="studio-form-grid">
              <label className="field field-span-full">
                <span>
                  How far in advance do you stop accepting new bookings? This is your default
                  cut-off time.
                </span>
                <select
                  name="defaultCutoffLabel"
                  defaultValue={
                    asString(asRecord(operationsContent?.cutoff)?.defaultCutoffLabel) || ''
                  }
                >
                  <option value="">Select a cut-off time</option>
                  <option value="15m">15 minutes before start</option>
                  <option value="30m">30 minutes before start</option>
                  <option value="1h">1 hour before start</option>
                  <option value="2h">2 hours before start</option>
                  <option value="4h">4 hours before start</option>
                  <option value="12h">12 hours before start</option>
                  <option value="24h">24 hours before start</option>
                </select>
              </label>

              <div className="field field-span-full">
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    checked={lastMinuteBookingEnabled}
                    onChange={(event) => {
                      setLastMinuteBookingEnabled(event.target.checked);
                      markDirty();
                    }}
                  />
                  <span>Enable last-minute bookings after the first booking (optional)</span>
                </label>
                <p className="field-hint">
                  After the first booking is made for a time slot, the cut-off time is removed,
                  allowing more bookings until the start time or end of opening hours for that time
                  slot.
                </p>
                <input
                  type="hidden"
                  name="lastMinuteBookingBehavior"
                  value={lastMinuteBookingEnabled ? 'after_first_booking' : ''}
                />
              </div>

              <div className="field field-span-full">
                <span>Do you want your time slots to have different cut-off times?</span>
                <p className="field-hint">
                  You can override the default cut-off time with a different value for each time
                  slot.
                </p>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="_slotCutoffOverridesEnabledUi"
                      value="no"
                      checked={!slotCutoffOverridesEnabled}
                      onChange={() => {
                        setSlotCutoffOverridesEnabled(false);
                        markDirty();
                      }}
                    />
                    <span>No</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="radio"
                      name="_slotCutoffOverridesEnabledUi"
                      value="yes"
                      checked={slotCutoffOverridesEnabled}
                      onChange={() => {
                        setSlotCutoffOverridesEnabled(true);
                        markDirty();
                      }}
                    />
                    <span>Yes</span>
                  </label>
                </div>
                <input
                  type="hidden"
                  name="slotCutoffOverridesEnabled"
                  value={slotCutoffOverridesEnabled ? 'yes' : 'no'}
                />
              </div>

              <input
                type="hidden"
                name="slotCutoffOverrideNotes"
                value={asString(asRecord(operationsContent?.cutoff)?.slotCutoffOverrideNotes) ?? ''}
              />
            </div>
          </section>
        </div>
      </div>
      {isDirty ? (
        <UnsavedChangesBar message="You have unsaved option changes. Save before leaving this editor." />
      ) : null}
      <div className="sticky-action-bar sticky-action-bar-save-only">
        <div>
          <strong>
            {nextSection ? 'Save this step' : isCreate ? 'Create option' : 'Finish option setup'}
          </strong>
          <span>Current step: {currentSection.replaceAll('-', ' ')}</span>
        </div>
        <div className="sticky-action-bar-actions">
          {!isCreate ? (
            <StudioSubmitButton
              idleLabel="Save and exit"
              pendingLabel="Saving..."
              name="saveIntent"
              value="exit"
              className="control-secondary-link"
              onClick={() => setSubmitIntent({ type: 'exit' })}
            />
          ) : null}
          {nextSection ? (
            <StudioSubmitButton
              idleLabel="Save and continue"
              pendingLabel="Saving..."
              name="saveIntent"
              value={`continue:${nextSection}`}
              onClick={(event) => {
                const formEl = formRef.current;
                if (formEl) {
                  const snapshot = buildLiveSnapshotFromFormData({
                    formData: new FormData(formEl),
                    logisticsMode,
                    availabilityType: availabilityTypeState as 'START_TIME' | 'OPENING_HOURS',
                  });
                  if (!canContinueFromOptionSection(snapshot, currentSection)) {
                    event.preventDefault();
                    toast.error('Complete required fields in this step before continuing.');
                    return;
                  }
                } else if (sectionStatus[currentSection] === 'blocked') {
                  event.preventDefault();
                  toast.error('Complete required fields in this step before continuing.');
                  return;
                }

                setSubmitIntent({ type: 'continue', nextSection });
              }}
            />
          ) : (
            <StudioSubmitButton
              idleLabel={isCreate ? 'Create option' : 'Save option'}
              pendingLabel={isCreate ? 'Creating option...' : 'Saving option...'}
              name="saveIntent"
              value="stay"
              onClick={() => setSubmitIntent({ type: 'stay' })}
            />
          )}
        </div>
      </div>
    </form>
  );
}
