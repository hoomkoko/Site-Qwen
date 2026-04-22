'use client';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { UnsavedChangesBar } from '@/components/ui/control-plane-primitives';
import { DayOfWeekSelector } from '@/components/forms/day-of-week-selector';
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
import { TimezoneSelect } from '@/components/forms/timezone-select';
import { useToast } from '@/components/ui/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { normalizeWeekdayCode } from '@/lib/availability-rule-engine';
import { GYG_GUIDE_MATERIALS, GYG_TRANSPORTATION_TYPES } from '@/lib/gyg-taxonomies';
import { resolveOptionContent } from '@/lib/option-content';
import {
  getOptionAgeRangeIds,
  getOptionPickupZoneIds,
  getOptionReusableDatePlanIds,
  getOptionSeasonPresetIds,
  isPickupEnabledFromMeetingOverride,
} from '@/lib/operational-master-data';
import {
  normalizeOptionEditorSectionId,
  OPTION_EDITOR_SECTIONS,
  type OptionEditorSectionId,
} from '@/lib/option-editor-sections';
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
import type {
  SuperAdminAgeRange,
  SuperAdminPickupZone,
  SuperAdminReusableDatePlan,
  SuperAdminSeasonPreset,
} from '@sealand/validation';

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

// ─── Data helpers ─────────────────────────────────────────────────────────────

function toInputValue(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

// ─── Serializers for structured table state ───────────────────────────────────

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
  const pickupZoneRows = parseJsonRecordArrayFromFormValue(formData.get('pickupZoneSelections'));
  const slotDefinitionRows = parseJsonRecordArrayFromFormValue(formData.get('slotDefinitions'));
  const operatingWindowRows = parseJsonRecordArrayFromFormValue(formData.get('operatingWindows'));
  const pricingTierRows = parseJsonRecordArrayFromFormValue(formData.get('pricingTiers'));
  const pricingDateBlockRows = parseJsonRecordArrayFromFormValue(formData.get('pricingDateBlocks'));
  const addonRows = parseJsonRecordArrayFromFormValue(formData.get('optionAddons'));
  const requiredQuestionRows = parseJsonRecordArrayFromFormValue(formData.get('requiredQuestions'));
  const conditionalQuestionRows = parseJsonRecordArrayFromFormValue(
    formData.get('conditionalQuestions')
  );
  const meetingAddressesCount = parseMeetingAddressRows(formData.get('meetingAddresses')).length;
  const hasRecurrence =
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
  const hasConnectivitySignals =
    requiredQuestionRows.length > 0 ||
    conditionalQuestionRows.length > 0 ||
    (typeof formData.get('acceptancePosture') === 'string' &&
      (formData.get('acceptancePosture') as string).trim().length > 0) ||
    (typeof formData.get('engineBehavior') === 'string' &&
      (formData.get('engineBehavior') as string).trim().length > 0) ||
    (typeof formData.get('internalOperationalSetup') === 'string' &&
      (formData.get('internalOperationalSetup') as string).trim().length > 0);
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
    pickupZoneSelectionCount: pickupZoneRows.filter((row) => asString(row.zoneId)).length,
    availabilityType,
    slotDefinitionCount: slotDefinitionRows.filter((row) => asString(row.startTime)).length,
    operatingWindowCount: operatingWindowRows.filter(
      (row) => asString(row.label) || asString(row.startTime) || asString(row.endTime)
    ).length,
    datePlanCount: formData
      .getAll('datePlanIds')
      .map((value) => (typeof value === 'string' ? value.trim() : ''))
      .filter((value) => value.length > 0).length,
    hasRecurrence,
    travelerPricingCount,
    pricingTierCount: pricingTierRows.length,
    pricingDateBlockCount: pricingDateBlockRows.length,
    addonCount: addonRows.length,
    hasConnectivitySignals,
    hasCutoffSignals,
  };
}

type OptionAddonPricingMode = 'per_person' | 'per_booking' | 'quantity_based';
type OptionLateArrivalPolicy = 'allow_join_if_possible' | 'contact_support' | 'no_show';
type LanguageMode = { language: string; inPerson: boolean; audio: boolean; written: boolean };
type TravelerCategoryId = SuperAdminAgeRange['id'];
type TravelerPricingDefaults = Partial<Record<TravelerCategoryId, number | null>>;

const OPTION_LATE_ARRIVAL_POLICY_OPTIONS: Array<{
  value: OptionLateArrivalPolicy;
  label: string;
}> = [
  { value: 'allow_join_if_possible', label: 'Allow late join if operationally possible' },
  { value: 'contact_support', label: 'Contact guest / ops team for handling' },
  { value: 'no_show', label: 'Treat as missed departure / no-show' },
];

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

function normalizeOptionLateArrivalPolicy(value: unknown): OptionLateArrivalPolicy | '' {
  const normalized = asString(value)?.toLowerCase() ?? '';
  if (!normalized) return '';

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

  return '';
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

function parseLanguageModes(languageModes: unknown, fallbackLanguages: string[]): LanguageMode[] {
  const modes = asRecordArray(languageModes);
  if (modes.length > 0) {
    return modes.map((m) => ({
      language: asString(m.language),
      inPerson: asBoolean(m.inPerson),
      audio: asBoolean(m.audio),
      written: asBoolean(m.written),
    }));
  }
  return fallbackLanguages.filter(Boolean).map((lang) => ({
    language: lang,
    inPerson: true,
    audio: false,
    written: false,
  }));
}

function asTravelerCategory(value: unknown): TravelerCategoryId | null {
  switch (asString(value)) {
    case 'adult':
    case 'child':
    case 'infant':
    case 'senior':
    case 'youth':
      return asString(value) as TravelerCategoryId;
    default:
      return null;
  }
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
  activeAgeRanges,
}: {
  option: TourStudioOptionCard;
  pricingContent: Record<string, unknown> | null;
  activeAgeRanges: SuperAdminAgeRange[];
}) {
  const initialIds = new Set<TravelerCategoryId>();
  const activeIds = new Set(activeAgeRanges.map((ageRange) => ageRange.id));
  const existingAgeRangeIds = getOptionAgeRangeIds(option.optionContent)
    .map((ageRangeId) => asTravelerCategory(ageRangeId))
    .filter((ageRangeId): ageRangeId is TravelerCategoryId => Boolean(ageRangeId));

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

  return activeAgeRanges
    .map((ageRange) => ageRange.id)
    .filter((ageRangeId) => initialIds.has(ageRangeId));
}

function getTravelerPriceFieldName(ageRangeId: TravelerCategoryId) {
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

function parsePickupZoneSelections(
  operationsContent: Record<string, unknown> | null,
  pickupZoneIds: string[]
): RowData[] {
  const selections = asRecordArray(operationsContent?.pickupZoneSelections);
  if (selections.length > 0) {
    return selections.map((s, i) => ({
      id: asString(s.id) || createRowId('pickup-zone', i),
      zoneId: asString(s.zoneId) ?? '',
      fee: toInputValue(s.fee),
    }));
  }
  // Backward compat: seed from stored pickupZoneIds with no fee
  return pickupZoneIds.map((id, i) => ({
    id: createRowId('pickup-zone', i),
    zoneId: id,
    fee: '',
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

// ─── Column definitions for InlineRepeaterTable ──────────────────────────────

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

const slotOverrideColumns: ColumnDef[] = [
  { key: 'slot', label: 'Time slot', type: 'text', width: '120px' },
  { key: 'capacity', label: 'Capacity', type: 'number', width: '100px' },
  { key: 'note', label: 'Note', type: 'text', placeholder: 'Optional' },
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

const requiredQuestionColumns: ColumnDef[] = [
  {
    key: 'question',
    label: 'Question',
    type: 'text',
    placeholder: 'e.g. Dietary requirements?',
  },
  { key: 'hint', label: 'Hint', type: 'text', placeholder: 'Optional helper text' },
  {
    key: 'questionType',
    label: 'Type',
    type: 'select',
    options: [
      { value: 'short_text', label: 'Short text' },
      { value: 'long_text', label: 'Long text' },
      { value: 'single_select', label: 'Select' },
      { value: 'yes_no', label: 'Yes / No' },
      { value: 'number', label: 'Number' },
    ],
    width: '130px',
  },
  {
    key: 'selectOptions',
    label: 'Select choices',
    type: 'text',
    placeholder: 'Comma-separated (for Select type)',
  },
];

const conditionalQuestionColumns: ColumnDef[] = [
  {
    key: 'question',
    label: 'Question',
    type: 'text',
    placeholder: 'e.g. Confirm you can swim',
  },
  {
    key: 'hint',
    label: 'Hint',
    type: 'text',
    placeholder: 'Optional helper text',
  },
  {
    key: 'questionType',
    label: 'Type',
    type: 'select',
    options: [
      { value: 'short_text', label: 'Short text' },
      { value: 'long_text', label: 'Long text' },
      { value: 'single_select', label: 'Select' },
      { value: 'yes_no', label: 'Yes / No' },
      { value: 'number', label: 'Number' },
    ],
    width: '130px',
  },
  {
    key: 'selectOptions',
    label: 'Select choices',
    type: 'text',
    placeholder: 'Comma-separated (for Select type)',
  },
  {
    key: 'visibilityRule',
    label: 'Visibility',
    type: 'select',
    options: [
      { value: 'none', label: 'Custom condition' },
      { value: 'logistics_mode_pickup', label: 'When pickup mode' },
      { value: 'logistics_mode_meeting_point', label: 'When meeting-point mode' },
      { value: 'logistics_mode_none', label: 'When logistics not set' },
    ],
    width: '190px',
  },
  {
    key: 'condition',
    label: 'Condition',
    type: 'text',
    placeholder: 'e.g. when addOn:photo_package=yes',
  },
];

const slotDefinitionColumns: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Morning' },
  { key: 'startTime', label: 'Start time', type: 'text', placeholder: '09:00', width: '100px' },
  { key: 'duration', label: 'Duration (min)', type: 'number', width: '120px' },
  { key: 'boardingLeadTime', label: 'Board (min)', type: 'number', width: '110px' },
  { key: 'checkinCutoff', label: 'Check-in cutoff', type: 'number', width: '130px' },
  {
    key: 'appliesTo',
    label: 'Applies to',
    type: 'select',
    options: [
      { value: 'all_dates', label: 'All dates' },
      { value: 'date_plans', label: 'Selected date plans' },
      { value: 'season_presets', label: 'Selected season presets' },
    ],
    width: '170px',
  },
  {
    key: 'appliesToRefs',
    label: 'Applicability notes',
    type: 'text',
    placeholder: 'Optional date-plan / preset notes',
  },
];

const slotTemplateColumns: ColumnDef[] = [
  { key: 'templateName', label: 'Template name', type: 'text', placeholder: 'e.g. Morning Slot' },
  { key: 'startTime', label: 'Start time', type: 'text', placeholder: '09:00', width: '100px' },
  { key: 'duration', label: 'Duration (min)', type: 'number', width: '120px' },
  { key: 'boardingLeadTime', label: 'Board (min)', type: 'number', width: '110px' },
  { key: 'checkinCutoff', label: 'Check-in cutoff', type: 'number', width: '130px' },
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

const PRICING_BASIS_LABELS: Record<string, string> = {
  PER_PERSON: 'Per person',
  PER_GROUP: 'Per group',
  PER_HOUR: 'Per hour',
  PER_VEHICLE: 'Per vehicle',
  PER_BOAT: 'Per boat',
  PER_TABLE: 'Per table',
  PER_PACKAGE: 'Per package',
};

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

// ─── Main component ──────────────────────────────────────────────────────────

export function OptionStudioEditorForm({
  tourId,
  option,
  optionCount,
  pickupZones,
  datePlans,
  ageRanges,
  seasonPresets,
  initialSection,
  drawerMode,
  onBackToProduct,
  onSaveSuccess,
  onDirtyChange,
}: {
  tourId: string;
  option: TourStudioOptionCard;
  optionCount?: number;
  pickupZones?: SuperAdminPickupZone[];
  datePlans?: SuperAdminReusableDatePlan[];
  ageRanges?: SuperAdminAgeRange[];
  seasonPresets?: SuperAdminSeasonPreset[];
  initialSection?: OptionEditorSectionId;
  drawerMode?: boolean;
  onBackToProduct?: () => void;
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

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const toast = useToast();

  const meetingOverride = asRecord(option.meetingOverride);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const capacityRules = asRecord(option.capacityRules);
  const policyOverrides = asRecord(option.policyOverrides);
  const optionContent = resolveOptionContent(option.optionContent);
  const identityContent = optionContent.identity;
  const merchandisingContent = optionContent.merchandising;
  const pricingContent = optionContent.pricing;
  const operationsContent = optionContent.operations;
  const guestExperienceContent = optionContent.guestExperience;
  const releaseContent = optionContent.release;
  const policyMeta = optionContent.policyMeta;
  const normalizedCapacityMode =
    (asString(capacityRules?.mode) || 'fixed_total') === 'inherits_tour'
      ? 'fixed_total'
      : (asString(capacityRules?.mode) ?? 'fixed_total');
  const pickupEnabledDefault = isPickupEnabledFromMeetingOverride(
    option.meetingOverride,
    option.meetingPoint
  );
  const pickupZoneIds = getOptionPickupZoneIds(option.optionContent);
  const datePlanIds = getOptionReusableDatePlanIds(option.optionContent);
  const seasonPresetIds = getOptionSeasonPresetIds(option.optionContent);
  const activePickupZones = (pickupZones ?? []).filter((zone) => zone.isActive);
  const activeDatePlans = (datePlans ?? []).filter((plan) => plan.isActive);
  const activeAgeRanges = (ageRanges ?? []).filter((ageRange) => ageRange.isActive);
  const activeSeasonPresets = (seasonPresets ?? []).filter((preset) => preset.isActive);
  const travelerPricingDefaults = parseTravelerPricingDefaults(pricingContent, option);
  const initialTravelerCategoryIds = getInitialTravelerCategoryIds({
    option,
    pricingContent,
    activeAgeRanges,
  });
  const derivedAvailabilityType =
    asString(operationsContent?.availabilityType) ??
    (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const [availabilityTypeState, setAvailabilityTypeState] = useState(derivedAvailabilityType);
  const [conditionalQuestionsEnabled, setConditionalQuestionsEnabled] = useState(
    asRecordArray(guestExperienceContent?.conditionalQuestions).length > 0
  );
  const [pricingTypeState, setPricingTypeState] = useState(option.pricingType);
  const [selectedAgeRangeIds, setSelectedAgeRangeIds] = useState<TravelerCategoryId[]>(
    initialTravelerCategoryIds
  );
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
    : option.meetingPoint || asString(meetingOverride?.label)
      ? 'meeting-point'
      : 'none';
  const [logisticsMode, setLogisticsMode] = useState<'none' | 'pickup' | 'meeting-point'>(
    derivedLogisticsMode
  );
  const [pickupZoneSelectionRows, setPickupZoneSelectionRows] = useState<RowData[]>(() =>
    parsePickupZoneSelections(operationsContent, pickupZoneIds)
  );
  const [pickupAreaRows, setPickupAreaRows] = useState<RowData[]>(() =>
    parsePickupAreas(operationsContent)
  );
  const [meetingAddressRows, setMeetingAddressRows] = useState<RowData[]>(() =>
    parseMeetingAddresses(operationsContent)
  );
  const pickupZoneColumns: ColumnDef[] = useMemo(
    () => [
      {
        key: 'zoneId',
        label: 'Pickup zone',
        type: 'select' as const,
        options: activePickupZones.map((z) => ({ value: z.id, label: z.label })),
      },
      {
        key: 'fee',
        label: 'Fee (optional)',
        type: 'number' as const,
        min: 0,
        step: 0.01,
        width: '130px',
      },
    ],
    [activePickupZones]
  );
  const [languageModes, setLanguageModes] = useState<LanguageMode[]>(() =>
    parseLanguageModes(guestExperienceContent?.languageModes, option.languages ?? [])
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
  const [slotOverrideRows, setSlotOverrideRows] = useState<RowData[]>(() =>
    parseRows(capacityRules?.slotOverrides, ['slot', 'capacity', 'note'], 'slot-override')
  );
  const [addonRows, setAddonRows] = useState<RowData[]>(() =>
    parseOptionAddons(guestExperienceContent?.addons)
  );
  const [requiredQuestionRows, setRequiredQuestionRows] = useState<RowData[]>(() =>
    parseRows(
      guestExperienceContent?.requiredQuestions,
      ['question', 'hint', 'questionType', 'selectOptions'],
      'required-question'
    )
  );
  const [slotDefinitionRows, setSlotDefinitionRows] = useState<RowData[]>(() => {
    const structuredRows = parseRows(
      operationsContent?.slotDefinitions,
      [
        'label',
        'startTime',
        'duration',
        'boardingLeadTime',
        'checkinCutoff',
        'appliesTo',
        'appliesToRefs',
      ],
      'slot-def'
    );
    if (structuredRows.length > 0) {
      return structuredRows;
    }

    return option.timeSlots.map((slot, index) => ({
      id: createRowId('slot-def', index),
      label: `Departure ${index + 1}`,
      startTime: slot,
      duration: '',
      boardingLeadTime: '',
      checkinCutoff: '',
      appliesTo: 'all_dates',
      appliesToRefs: '',
    }));
  });
  const [slotTemplateRows, setSlotTemplateRows] = useState<RowData[]>(() =>
    parseRows(
      operationsContent?.slotTemplates,
      ['templateName', 'startTime', 'duration', 'boardingLeadTime', 'checkinCutoff'],
      'slot-template'
    )
  );
  const [selectedSlotTemplateId, setSelectedSlotTemplateId] = useState('');
  const [conditionalQuestionRows, setConditionalQuestionRows] = useState<RowData[]>(() =>
    parseRows(
      guestExperienceContent?.conditionalQuestions,
      ['question', 'hint', 'questionType', 'selectOptions', 'visibilityRule', 'condition'],
      'conditional-question'
    )
  );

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
      toast.error(state.message);
    }
  }, [markClean, onSaveSuccess, state, toast]);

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
  const previousSection =
    currentSectionIndex > 0 ? OPTION_EDITOR_SECTIONS[currentSectionIndex - 1]?.id : null;
  const nextSection =
    currentSectionIndex >= 0 && currentSectionIndex < OPTION_EDITOR_SECTIONS.length - 1
      ? OPTION_EDITOR_SECTIONS[currentSectionIndex + 1]?.id
      : null;
  const handleBackToProduct = () => {
    if (!confirmDiscard()) return;
    onBackToProduct?.();
  };

  const setSubmitIntent = (intent: OptionStudioSubmitIntent) => {
    submitIntentRef.current = intent;
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      className="studio-form studio-guided-form"
      onChange={markDirty}
    >
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}
      {drawerMode && isCreate ? <input type="hidden" name="createMode" value="drawer" /> : null}
      <input type="hidden" name="editorContext" value={drawerMode ? 'drawer' : 'page'} />
      {shouldAutoDefault ? <input type="hidden" name="isDefault" value="on" /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Option Studio</span>
          <h2>{isCreate ? 'Create booking option' : 'Option workflow'}</h2>
          <p className="field-hint">
            Use the approved 5-step flow to define setup, logistics, connectivity, availability,
            pricing, and cut-off details.
          </p>
          {!drawerMode && (
            <GuardedBackLink
              href={`/tours/${tourId}?section=options`}
              confirmDiscard={confirmDiscard}
            >
              ← Back to product
            </GuardedBackLink>
          )}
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
          {drawerMode ? (
            <button type="button" className="control-secondary-link" onClick={handleBackToProduct}>
              Back to product
            </button>
          ) : (
            <GuardedBackLink
              href={`/tours/${tourId}?section=options`}
              confirmDiscard={confirmDiscard}
            >
              ← Back to product
            </GuardedBackLink>
          )}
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
            <p>
              Define the option identity, traveler setup, and guide coverage before moving into
              operational details.
            </p>
            <div className="ts-option-step-cluster">
              <div className="ts-option-step-cluster-head">
                <h4>Identity</h4>
                <p>
                  Keep the option easy to scan, easy to distinguish, and clear in storefront
                  summaries.
                </p>
              </div>
              <div className="studio-form-grid">
                <label className="field field-span-full">
                  <span>Title</span>
                  <input type="text" name="title" defaultValue={option.title} required />
                </label>
                <label className="field">
                  <span>Reference code</span>
                  <input
                    type="text"
                    name="internalLabel"
                    defaultValue={asString(identityContent?.internalLabel)}
                    placeholder="Internal option reference"
                  />
                </label>
                <label className="field">
                  <span>Variant label</span>
                  <input
                    type="text"
                    name="variantLabel"
                    defaultValue={asString(merchandisingContent?.variantLabel)}
                  />
                </label>
                <label className="field">
                  <span>Status</span>
                  <select name="status" defaultValue={option.status}>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <label className="field">
                  <span>Sort order</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="sortOrder"
                    defaultValue={option.sortOrder ?? ''}
                  />
                </label>
                <label className="field">
                  <span>Option category (internal)</span>
                  <input
                    type="text"
                    name="optionType"
                    defaultValue={asString(identityContent?.optionType)}
                  />
                </label>
                <label className="field field-span-full">
                  <span>Description</span>
                  <textarea
                    name="description"
                    rows={4}
                    defaultValue={option.description ?? ''}
                    placeholder="Explain what makes this option distinct."
                  />
                </label>
                <label className="field">
                  <span>Maximum group size</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="maxGroupSize"
                    defaultValue={toInputValue(
                      asRecord(operationsContent?.logistics)?.maxGroupSize
                    )}
                    placeholder="Optional setup-level cap"
                  />
                </label>
                <label className="field">
                  <span>Duration or validity</span>
                  <select
                    name="durationValidityMode"
                    defaultValue={
                      asString(asRecord(operationsContent?.logistics)?.durationValidityMode) ||
                      'specific_duration'
                    }
                  >
                    <option value="specific_duration">Lasts for a specific duration</option>
                    <option value="valid_from_date_booked">Valid from date booked</option>
                    <option value="valid_from_first_activation">Valid from first activation</option>
                    <option value="valid_on_date_booked">Valid only on the date booked</option>
                  </select>
                </label>
                <label className="field field-span-full">
                  <span>Duration or validity note</span>
                  <input
                    type="text"
                    name="durationOverride"
                    defaultValue={asString(merchandisingContent?.durationOverride)}
                    placeholder="e.g. 2 hours, Valid for 7 days after activation"
                  />
                </label>
              </div>
              <input type="hidden" name="summaryBullets" value={joinLines(option.summaryBullets)} />
              <input
                type="hidden"
                name="premiumFlag"
                value={
                  asBoolean(identityContent?.isPremium ?? identityContent?.premiumFlag) ? 'on' : ''
                }
              />
              <input
                type="hidden"
                name="merchandisingBadgeOverride"
                value={
                  asString(
                    merchandisingContent?.badgeOverride ??
                      merchandisingContent?.merchandisingBadgeOverride
                  ) ?? ''
                }
              />
              <input
                type="hidden"
                name="whoItIsFor"
                value={asString(merchandisingContent?.whoItIsFor) ?? ''}
              />
              <input
                type="hidden"
                name="differenceFromBase"
                value={asString(merchandisingContent?.differenceFromBase) ?? ''}
              />
              <input
                type="hidden"
                name="ctaCopy"
                value={asString(merchandisingContent?.ctaCopy) ?? ''}
              />
              <div className="studio-checkbox-grid">
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    name="privateFlag"
                    defaultChecked={asBoolean(
                      identityContent?.isPrivate ?? identityContent?.privateFlag
                    )}
                  />
                  <span>Private activity</span>
                </label>
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    name="isDefault"
                    defaultChecked={shouldAutoDefault ? true : option.isDefault}
                    disabled={shouldAutoDefault}
                  />
                  <span>Default option</span>
                </label>
                <label className="studio-checkbox">
                  <input type="checkbox" name="isPopular" defaultChecked={option.isPopular} />
                  <span>Popular option</span>
                </label>
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    name="wheelchairAccessible"
                    defaultChecked={asBoolean(
                      asRecord(guestExperienceContent?.accessibility)?.wheelchairAccessible
                    )}
                  />
                  <span>Wheelchair accessible</span>
                </label>
              </div>
              <div className="field field-span-full">
                <span>Skip-the-line access</span>
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="skipTheLineTickets"
                      defaultChecked={asBoolean(
                        asRecord(guestExperienceContent?.skipTheLine)?.tickets
                      )}
                    />
                    <span>Skip the line to get tickets</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="skipTheLineEntrance"
                      defaultChecked={asBoolean(
                        asRecord(guestExperienceContent?.skipTheLine)?.separateEntrance
                      )}
                    />
                    <span>Separate entrance</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="skipTheLineSecurity"
                      defaultChecked={asBoolean(
                        asRecord(guestExperienceContent?.skipTheLine)?.expressSecurity
                      )}
                    />
                    <span>Express security</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="skipTheLineElevator"
                      defaultChecked={asBoolean(
                        asRecord(guestExperienceContent?.skipTheLine)?.expressElevators
                      )}
                    />
                    <span>Express elevators</span>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section
            id="option-pricing-basis"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'option-setup' ? 'true' : undefined}
            aria-hidden={currentSection !== 'option-setup'}
          >
            <div className="ts-option-step-cluster-head">
              <h4>Pricing categories</h4>
              <p>
                Choose one pricing basis for this option, then define which traveler types are
                priced.
              </p>
            </div>
            <div className="studio-form-grid">
              <label className="field">
                <span>Pricing basis</span>
                <select
                  name="pricingType"
                  defaultValue={option.pricingType}
                  onChange={(event) => {
                    setPricingTypeState(event.target.value);
                    markDirty();
                  }}
                >
                  <option value="PER_PERSON">Per person</option>
                  <option value="PER_GROUP">Per group</option>
                  <option value="PER_HOUR">Per hour</option>
                  <option value="PER_VEHICLE">Per vehicle</option>
                  <option value="PER_BOAT">Per boat</option>
                  <option value="PER_TABLE">Per table</option>
                  <option value="PER_PACKAGE">Per package</option>
                </select>
              </label>
              <label className="field">
                <span>{getPrimaryPriceLabel(pricingTypeState)}</span>
                <input type="number" step="0.01" min="0" name="price" defaultValue={option.price} />
              </label>
              <p className="field-hint field-span-full">
                This option is currently set to{' '}
                {PRICING_BASIS_LABELS[pricingTypeState] ?? PRICING_BASIS_LABELS.PER_PERSON}. Mixed
                pricing basis should be modeled as separate options.
              </p>
              {travelerSpecificPricingDeemphasized ? (
                <p className="field-hint field-span-full">
                  Traveler-specific prices are de-emphasized when the option is sold as a package,
                  vehicle, boat, table, or grouped unit.
                </p>
              ) : null}
            </div>

            <div className="field field-span-full">
              <span>Traveler categories</span>
              <p className="field-hint">
                Select which shared global age bands apply here. Age ranges stay reusable outside
                this editor, while traveler pricing stays option-owned.
              </p>
              {activeAgeRanges.length > 0 ? (
                <>
                  <div className="studio-checkbox-grid">
                    {activeAgeRanges.map((ageRange) => {
                      const isSelected = selectedAgeRangeIds.includes(ageRange.id);

                      return (
                        <label key={ageRange.id} className="studio-checkbox">
                          <input
                            type="checkbox"
                            name="ageRangeIds"
                            value={ageRange.id}
                            checked={isSelected}
                            onChange={(event) => {
                              setSelectedAgeRangeIds((currentIds) => {
                                if (event.target.checked) {
                                  return [...currentIds, ageRange.id].filter(
                                    (value, index, values) => values.indexOf(value) === index
                                  );
                                }

                                return currentIds.filter((value) => value !== ageRange.id);
                              });
                            }}
                          />
                          <span>
                            {ageRange.label}
                            {ageRange.minAge !== null || ageRange.maxAge !== null ? (
                              <small className="field-hint">
                                {ageRange.minAge ?? 0}
                                {ageRange.maxAge !== null ? ` to ${ageRange.maxAge}` : '+'}
                              </small>
                            ) : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="studio-form-grid">
                    <p className="field-hint field-span-full">
                      Adult pricing uses the base price above. Add traveler-specific prices only
                      where they differ or where you need them called out explicitly.
                    </p>
                    {activeAgeRanges
                      .filter((ageRange) => ageRange.id !== 'adult')
                      .map((ageRange) => {
                        const isSelected = selectedAgeRangeIds.includes(ageRange.id);

                        return (
                          <label key={`${ageRange.id}-price`} className="field">
                            <span>{ageRange.label} price</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              name={getTravelerPriceFieldName(ageRange.id)}
                              defaultValue={travelerPricingDefaults[ageRange.id] ?? ''}
                              disabled={!isSelected}
                              data-emphasis={travelerSpecificPricingDeemphasized ? 'low' : 'normal'}
                            />
                          </label>
                        );
                      })}
                    {activeAgeRanges.some((ageRange) => ageRange.id === 'child') ? (
                      <div className="field field-span-full">
                        <label className="studio-checkbox">
                          <input
                            type="checkbox"
                            name="childMustBeWithAdult"
                            defaultChecked={asBoolean(pricingContent?.childMustBeWithAdult)}
                            disabled={!selectedAgeRangeIds.includes('child')}
                          />
                          <span>Children must be accompanied by an adult</span>
                        </label>
                      </div>
                    ) : null}
                    <p className="field-hint field-span-full">
                      Infants can be free. Minimum-age restrictions and slot-level child
                      restrictions are intentionally out of scope in this pass.
                    </p>
                  </div>
                </>
              ) : (
                <p className="field-hint">
                  No global age ranges are configured yet.{' '}
                  <Link href="/settings/age-ranges" className="control-secondary-link">
                    Manage age ranges
                  </Link>
                </p>
              )}
            </div>
          </section>

          <section
            id="option-scheduling"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'availability-pricing' ? 'true' : undefined}
            aria-hidden={currentSection !== 'availability-pricing'}
          >
            <div className="studio-guided-section-head">
              <h3>Availability &amp; Pricing</h3>
              <StatusBadge tone={sectionStatus['availability-pricing']}>
                {sectionStatus['availability-pricing']}
              </StatusBadge>
            </div>
            <p>
              Build the sellable schedule, traveler pricing, capacity rules, and optional add-ons in
              one structured flow.
            </p>
            <div className="ts-option-step-cluster-head">
              <h4>Schedule</h4>
              <p>
                Control when this option operates and which reusable date plans keep it bookable.
              </p>
            </div>
            <div className="studio-form-grid">
              <label className="field">
                <span>Availability posture</span>
                <select
                  name="availabilityType"
                  defaultValue={derivedAvailabilityType}
                  onChange={(event) => {
                    setAvailabilityTypeState(event.target.value);
                    markDirty();
                  }}
                >
                  <option value="START_TIME">Start time</option>
                  <option value="OPENING_HOURS">Opening hours</option>
                </select>
              </label>
              <TimezoneSelect
                name="scheduleTimezone"
                label="Schedule timezone"
                defaultValue={asString(scheduleRules?.timezone)}
                onChange={markDirty}
              />
              <label className="field">
                <span>Schedule pattern</span>
                <select
                  name="recurrenceFrequency"
                  defaultValue={asString(recurrence?.frequency) || 'manual'}
                >
                  <option value="manual">Manual only</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="selected_days">Selected days</option>
                </select>
              </label>
              <label className="field">
                <span>Repeat every</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  name="recurrenceInterval"
                  defaultValue={toInputValue(recurrence?.interval)}
                />
              </label>
              <label className="field">
                <span>Booking cutoff hours</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="bookingCutoffHours"
                  defaultValue={toInputValue(recurrence?.bookingCutoffHours)}
                />
              </label>
              <label className="field">
                <span>Start date</span>
                <input
                  type="date"
                  name="recurrenceStartDate"
                  defaultValue={asString(recurrence?.startDate)}
                />
              </label>
              <label className="field">
                <span>End date</span>
                <input
                  type="date"
                  name="recurrenceEndDate"
                  defaultValue={asString(recurrence?.endDate)}
                />
              </label>
            </div>

            <DayOfWeekSelector
              name="recurrenceDaysOfWeek"
              label="Recurring days"
              defaultValue={
                Array.isArray(recurrence?.daysOfWeek)
                  ? recurrence.daysOfWeek.join(', ')
                  : asString(recurrence?.daysOfWeek)
              }
              hint="Select which days this option runs."
              onChange={markDirty}
            />

            <div className="field field-span-full">
              <span>Season plans</span>
              <p className="field-hint">
                Reuse shared date coverage across options. If no assigned date plan applies, the
                option should remain unavailable.
              </p>
              {activeDatePlans.length > 0 ? (
                <div className="studio-checkbox-grid">
                  {activeDatePlans.map((plan) => (
                    <label key={plan.id} className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="datePlanIds"
                        value={plan.id}
                        defaultChecked={datePlanIds.includes(plan.id)}
                      />
                      <span>
                        {plan.label}
                        <small className="field-hint">
                          {plan.startDate}
                          {plan.endDate ? ` → ${plan.endDate}` : ''}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="field-hint">
                  No season plans are configured yet.{' '}
                  <Link href="/settings/season-plans" className="control-secondary-link">
                    Manage season plans
                  </Link>
                </p>
              )}
            </div>

            <div className="field field-span-full">
              <span>Season presets</span>
              <p className="field-hint">
                Tag the option with shared seasonal presets when operators need extra planning
                context.
              </p>
              {activeSeasonPresets.length > 0 ? (
                <div className="studio-checkbox-grid">
                  {activeSeasonPresets.map((preset) => (
                    <label key={preset.id} className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="seasonPresetIds"
                        value={preset.id}
                        defaultChecked={seasonPresetIds.includes(preset.id)}
                      />
                      <span>
                        {preset.label}
                        <small className="field-hint">
                          Month {preset.monthStart} to {preset.monthEnd}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="field-hint">
                  No season presets are configured yet.{' '}
                  <Link href="/settings/season-presets" className="control-secondary-link">
                    Manage season presets
                  </Link>
                </p>
              )}
            </div>

            <div className="field field-span-full">
              <span>Operating windows</span>
              <p className="field-hint">
                Define when this option can operate within the active dates.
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
              <span>Blackout dates</span>
              <p className="field-hint">
                Block specific dates or periods when the option is unavailable.
              </p>
              <InlineRepeaterTable
                name="blackoutDates"
                value={blackoutRows}
                onChange={(next) => {
                  setBlackoutRows(next);
                  markDirty();
                }}
                columns={blackoutColumns}
                addLabel="Add blackout period"
                emptyMessage="No blackout dates configured."
              />
            </div>

            <div className="studio-form-grid">
              <label className="field">
                <span>Capacity mode</span>
                <select name="capacityMode" defaultValue={normalizedCapacityMode}>
                  <option value="fixed_total">Fixed total</option>
                  <option value="per_time_slot">Per time slot</option>
                </select>
              </label>
              <div className="field field-span-full">
                <span className="field-hint">Passenger restrictions</span>
              </div>
              <label className="field">
                <span>Min guests</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="minGuests"
                  defaultValue={toInputValue(capacityRules?.minGuests)}
                />
              </label>
              <label className="field">
                <span>Max guests</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="maxGuests"
                  defaultValue={toInputValue(capacityRules?.maxGuests)}
                />
              </label>
              <label className="field">
                <span>Max per booking</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="perBookingMax"
                  defaultValue={toInputValue(capacityRules?.perBookingMax)}
                />
              </label>
              <label className="field">
                <span>Release window hours</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="releaseWindowHours"
                  defaultValue={toInputValue(capacityRules?.releaseWindowHours)}
                />
              </label>
            </div>
            <p className="field-hint">
              V1 keeps capacity passenger-count based per option. Shared pools and oversell controls
              are intentionally out of scope.
            </p>

            <label className="field field-span-full">
              <span>Availability note</span>
              <textarea
                name="availabilityNote"
                rows={3}
                defaultValue={option.availabilityNote ?? ''}
                placeholder="Shown when this option has special date or availability posture."
              />
            </label>
          </section>

          <section
            id="option-time-slots"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'availability-pricing' ? 'true' : undefined}
            aria-hidden={currentSection !== 'availability-pricing'}
          >
            <div className="ts-option-step-cluster-head">
              <h4>Capacity &amp; schedule slots</h4>
              <p>
                Define departures, reusable templates, and slot-level capacity overrides for this
                option.
              </p>
            </div>
            {availabilityTypeState !== 'OPENING_HOURS' ? (
              <>
                <div className="field field-span-full">
                  <span>Reusable slot templates</span>
                  <p className="field-hint">
                    Save common slot patterns once, then apply them to this option&apos;s
                    departures.
                  </p>
                  <InlineRepeaterTable
                    name="slotTemplates"
                    value={slotTemplateRows}
                    onChange={(next) => {
                      setSlotTemplateRows(next);
                      markDirty();
                    }}
                    columns={slotTemplateColumns}
                    addLabel="Add slot template"
                    emptyMessage="No reusable slot templates configured."
                  />
                  {slotTemplateRows.length > 0 ? (
                    <div className="stack-row" style={{ marginTop: 12, alignItems: 'center' }}>
                      <label className="field" style={{ margin: 0 }}>
                        <span>Apply template to this option</span>
                        <select
                          value={selectedSlotTemplateId}
                          onChange={(event) => setSelectedSlotTemplateId(event.target.value)}
                        >
                          <option value="">Select template</option>
                          {slotTemplateRows.map((row) => (
                            <option key={String(row.id)} value={String(row.id)}>
                              {String(row.templateName || row.startTime || 'Untitled template')}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="control-secondary-link"
                        onClick={() => {
                          const template = slotTemplateRows.find(
                            (row) => String(row.id) === selectedSlotTemplateId
                          );
                          if (!template || !template.startTime) return;
                          setSlotDefinitionRows((prev) => [
                            ...prev,
                            {
                              id: createRowId('slot-def', prev.length),
                              label: template.templateName || template.label || '',
                              startTime: template.startTime || '',
                              duration: template.duration || '',
                              boardingLeadTime: template.boardingLeadTime || '',
                              checkinCutoff: template.checkinCutoff || '',
                              appliesTo: 'all_dates',
                              appliesToRefs: '',
                            },
                          ]);
                          markDirty();
                        }}
                        disabled={!selectedSlotTemplateId}
                      >
                        Apply template
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="field field-span-full">
                  <span>Slot definitions</span>
                  <p className="field-hint">
                    Define departures with required start time, duration, boarding lead time,
                    check-in cutoff, and applicability. Different durations within the same option
                    are fully supported.
                  </p>
                  <InlineRepeaterTable
                    name="slotDefinitions"
                    value={slotDefinitionRows}
                    onChange={(next) => {
                      setSlotDefinitionRows(next);
                      markDirty();
                    }}
                    columns={slotDefinitionColumns}
                    addLabel="Add slot"
                    emptyMessage="No slot definitions configured."
                  />
                  <p className="field-hint">
                    Blackouts are managed in <strong>Scheduling &amp; Date Plans</strong> and apply
                    at option level, not per slot.
                  </p>
                </div>

                <div className="field field-span-full">
                  <span>Slot overrides</span>
                  <p className="field-hint">
                    Override capacity or add notes for specific time slots.
                  </p>
                  <InlineRepeaterTable
                    name="slotOverrides"
                    value={slotOverrideRows}
                    onChange={(next) => {
                      setSlotOverrideRows(next);
                      markDirty();
                    }}
                    columns={slotOverrideColumns}
                    addLabel="Add slot override"
                    emptyMessage="No slot overrides configured."
                  />
                </div>
              </>
            ) : (
              <p className="field-hint">
                Opening-hours posture is active, so discrete departure slots are not required for
                this option.
              </p>
            )}
          </section>

          <section
            id="option-pricing-tiers"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'availability-pricing' ? 'true' : undefined}
            aria-hidden={currentSection !== 'availability-pricing'}
          >
            <div className="ts-option-step-cluster-head">
              <h4>Price</h4>
              <p>
                Refine how the option is priced across traveler categories, schedules, and date
                blocks.
              </p>
            </div>
            <div className="studio-form-grid">
              <label className="field">
                <span>Original price</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="originalPrice"
                  defaultValue={option.originalPrice ?? ''}
                />
              </label>
              <label className="field">
                <span>Discount %</span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  name="discountPct"
                  defaultValue={option.discountPct ?? ''}
                />
              </label>
              <label className="field field-span-full">
                <span>Pricing posture note</span>
                <input
                  type="text"
                  name="pricingPosture"
                  defaultValue={asString(operationsContent?.pricingPosture)}
                  placeholder="e.g. Weekend sunset sail with premium pricing"
                />
              </label>
              <label className="field field-span-full">
                <span>Date-based pricing note</span>
                <input
                  type="text"
                  name="channelPricingOverride"
                  defaultValue={asString(optionContent.pricing?.channelPricingOverride)}
                  placeholder="Optional note about how pricing varies by season or channel"
                />
              </label>
              <p className="field-hint field-span-full">
                Date plans above decide when the option is sellable. Pricing tiers below decide how
                each traveler or package is priced on those dates.
              </p>
            </div>

            <div className="field field-span-full">
              <span>Pricing tiers</span>
              <p className="field-hint">
                Adult, child, infant, senior, youth, and grouped tiers can all be modeled here. For
                group-size discounts set Kind to &quot;Group size&quot; and fill Min/Max pax. Use
                &quot;Applies to&quot; to restrict a tier to specific categories (comma-separated,
                e.g. adult,child).
              </p>
              <InlineRepeaterTable
                name="pricingTiers"
                value={pricingTierRows}
                onChange={(next) => {
                  setPricingTierRows(next);
                  markDirty();
                }}
                columns={pricingTierColumns}
                addLabel="Add pricing tier"
                emptyMessage="No pricing tiers configured."
              />
            </div>

            <div className="field field-span-full">
              <span>Date-block pricing</span>
              <p className="field-hint">
                Override or adjust prices for specific date ranges. When a date block is active its
                price applies; when none match, the standard traveler pricing applies. Use
                &quot;Applies to&quot; to limit a block to certain traveler categories.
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
            id="option-languages"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'option-setup' ? 'true' : undefined}
            aria-hidden={currentSection !== 'option-setup'}
          >
            <div className="ts-option-step-cluster-head">
              <h4>Languages &amp; guide materials</h4>
              <p>
                Add language coverage and delivery modes while the option setup is still in focus.
              </p>
            </div>
            <input type="hidden" name="languageModes" value={JSON.stringify(languageModes)} />
            <input
              type="hidden"
              name="languages"
              value={languageModes.map((mode) => mode.language).join('\n')}
            />
            <div className="studio-form-grid">
              <TaxonomyMultiSelect
                name="guideMaterials"
                label="Guide materials"
                options={GYG_GUIDE_MATERIALS}
                defaultValue={joinLines(
                  asRecordArray(guestExperienceContent?.guideMaterials).map(
                    (row) => asString(row.label) ?? ''
                  )
                )}
                hint="Structured guide-material taxonomy aligned with GYG option setup."
                maxItems={8}
                onChange={markDirty}
              />
              <label className="field field-span-full">
                <span>Guide material languages</span>
                <textarea
                  name="guideMaterialLanguages"
                  rows={3}
                  defaultValue={joinLines(
                    asRecordArray(guestExperienceContent?.guideMaterials).flatMap((row) =>
                      Array.isArray(row.languages)
                        ? row.languages.map((language) => asString(language) ?? '').filter(Boolean)
                        : []
                    )
                  )}
                  placeholder="One language per line"
                />
              </label>
              <div className="field field-span-full">
                <span>Languages &amp; delivery modes</span>
                <p className="field-hint">Add each language and specify how it is delivered.</p>
                {languageModes.length > 0 ? (
                  <table className="studio-language-modes-table">
                    <thead>
                      <tr>
                        <th>Language</th>
                        <th>In-person</th>
                        <th>Audio guide</th>
                        <th>Written</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {languageModes.map((mode, index) => (
                        <tr key={index}>
                          <td>{mode.language}</td>
                          <td>
                            <input
                              type="checkbox"
                              checked={mode.inPerson}
                              onChange={(event) => {
                                const next = [...languageModes];
                                next[index] = { ...next[index], inPerson: event.target.checked };
                                setLanguageModes(next);
                                markDirty();
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              checked={mode.audio}
                              onChange={(event) => {
                                const next = [...languageModes];
                                next[index] = { ...next[index], audio: event.target.checked };
                                setLanguageModes(next);
                                markDirty();
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              checked={mode.written}
                              onChange={(event) => {
                                const next = [...languageModes];
                                next[index] = { ...next[index], written: event.target.checked };
                                setLanguageModes(next);
                                markDirty();
                              }}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="control-secondary-link"
                              onClick={() => {
                                setLanguageModes(languageModes.filter((_, idx) => idx !== index));
                                markDirty();
                              }}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="field-hint">No languages configured.</p>
                )}
                <div className="studio-language-add-row">
                  <select
                    defaultValue=""
                    onChange={(event) => {
                      const code = event.target.value;
                      if (!code) return;
                      if (languageModes.some((mode) => mode.language === code)) return;
                      setLanguageModes([
                        ...languageModes,
                        { language: code, inPerson: true, audio: false, written: false },
                      ]);
                      event.target.value = '';
                      markDirty();
                    }}
                  >
                    <option value="">Add language…</option>
                    {LANGUAGES.filter(
                      (language) => !languageModes.some((mode) => mode.language === language.code)
                    ).map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="field field-span-full">
                <span>Guide mode notes</span>
                <textarea
                  name="guideModeNotes"
                  rows={3}
                  defaultValue={asString(guestExperienceContent?.guideModeNotes)}
                />
              </label>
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
                <span>Logistics mode</span>
                <p className="field-hint">
                  Choose how guests reach the tour. Meeting point and pickup are mutually exclusive.
                </p>
                <div className="studio-radio-group">
                  {(['none', 'meeting-point', 'pickup'] as const).map((mode) => (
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
                        {mode === 'none'
                          ? 'None'
                          : mode === 'meeting-point'
                            ? 'Meeting point'
                            : 'Pickup'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {logisticsMode === 'meeting-point' ? (
                <>
                  <label className="field field-span-full">
                    <span>Meeting summary</span>
                    <input
                      type="text"
                      name="meetingPoint"
                      defaultValue={option.meetingPoint ?? ''}
                    />
                  </label>
                  <label className="field">
                    <span>Meeting label</span>
                    <input
                      type="text"
                      name="meetingOverrideLabel"
                      defaultValue={asString(meetingOverride?.label)}
                    />
                  </label>
                  <label className="field">
                    <span>Meeting address</span>
                    <p className="field-hint">
                      Enter the full meeting address. Verify the location in Google Maps before
                      saving.
                    </p>
                    <input
                      type="text"
                      name="meetingOverrideAddress"
                      placeholder="e.g. Kabataş Meydanı No.2, 34433 İstanbul"
                      defaultValue={asString(meetingOverride?.address)}
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>Meeting instructions</span>
                    <textarea
                      name="meetingOverrideInstructions"
                      rows={3}
                      defaultValue={asString(meetingOverride?.instructions)}
                    />
                  </label>
                  <div className="field field-span-full">
                    <span>Additional meeting addresses</span>
                    <p className="field-hint">
                      Add multiple addresses in a structured list, aligned with the GYG-style add
                      address flow.
                    </p>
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
                      emptyMessage="No additional meeting addresses configured."
                      maxRows={24}
                    />
                  </div>
                  <label className="field">
                    <span>Meeting point picture URL</span>
                    <input
                      type="text"
                      inputMode="url"
                      name="meetingPointPhotoUrl"
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.meetingPointPhotoUrl
                      )}
                    />
                  </label>
                  <label className="field">
                    <span>Arrival timing</span>
                    <input
                      type="text"
                      name="arrivalTimingNote"
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.arrivalTimingNote
                      )}
                      placeholder="e.g. Arrive 15 minutes before start"
                    />
                  </label>
                </>
              ) : null}

              {logisticsMode === 'pickup' ? (
                <>
                  <div className="field field-span-full">
                    <span>Pickup locations</span>
                    <p className="field-hint">
                      Add one or more pickup locations or service areas directly in this option.
                      This is the primary GYG-style pickup coverage model.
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
                      addLabel="Add pickup location"
                      emptyMessage="No pickup locations configured yet."
                      maxRows={24}
                    />
                  </div>
                  <div className="field field-span-full">
                    <span>Shared pickup zones (optional)</span>
                    <p className="field-hint">
                      Optional reusable zone templates. Keep these in sync only if your team still
                      uses central zone definitions.
                    </p>
                    <input
                      type="hidden"
                      name="pickupZoneSelections"
                      value={JSON.stringify(pickupZoneSelectionRows)}
                    />
                    {activePickupZones.length > 0 ? (
                      <InlineRepeaterTable
                        name="_pickupZoneSelectionsTable"
                        columns={pickupZoneColumns}
                        value={pickupZoneSelectionRows}
                        onChange={(next) => {
                          setPickupZoneSelectionRows(next);
                          markDirty();
                        }}
                        addLabel="Add shared zone"
                        emptyMessage="No shared pickup zones selected."
                        maxRows={24}
                      />
                    ) : (
                      <p className="field-hint">
                        No shared zone templates are configured. You can continue with inline pickup
                        locations only, or{' '}
                        <Link href="/settings/pickup-zones" className="control-secondary-link">
                          manage shared zones
                        </Link>
                        .
                      </p>
                    )}
                  </div>
                  <label className="field">
                    <span>Pickup timing</span>
                    <input
                      type="text"
                      name="pickupTimingNote"
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.pickupTimingNote
                      )}
                      placeholder="e.g. 30 to 60 minutes before start"
                    />
                  </label>
                  <label className="field">
                    <span>Pickup confirmation</span>
                    <input
                      type="text"
                      name="pickupConfirmationNote"
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.pickupConfirmationNote
                      )}
                      placeholder="e.g. Confirmed the evening before departure"
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>Pickup description</span>
                    <textarea
                      name="pickupDescription"
                      rows={3}
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.pickupDescription
                      )}
                    />
                  </label>
                </>
              ) : null}

              {logisticsMode !== 'none' ? (
                <>
                  <label className="field">
                    <span>Drop-off available</span>
                    <select
                      name="dropoffAvailable"
                      defaultValue={
                        asBoolean(asRecord(operationsContent?.logistics)?.dropoffAvailable)
                          ? 'yes'
                          : 'no'
                      }
                    >
                      <option value="no">No</option>
                      <option value="yes">Yes</option>
                    </select>
                  </label>
                  <label className="field field-span-full">
                    <span>Drop-off details</span>
                    <textarea
                      name="dropoffDetails"
                      rows={3}
                      defaultValue={asString(
                        asRecord(operationsContent?.logistics)?.dropoffDetails
                      )}
                    />
                  </label>
                  <TaxonomyMultiSelect
                    name="transportationTypes"
                    label="Transportation types"
                    options={GYG_TRANSPORTATION_TYPES}
                    defaultValue={joinLines(
                      asRecordArray(
                        asRecord(operationsContent?.logistics)?.transportationTypes
                      ).map((row) => asString(row.label) ?? '')
                    )}
                    hint="Use the controlled transportation taxonomy from the GYG-style model."
                    maxItems={24}
                    onChange={markDirty}
                  />
                </>
              ) : null}

              {logisticsMode === 'none' ? (
                <p className="field-hint field-span-full">
                  No meeting or pickup posture is configured yet for this option.
                </p>
              ) : null}
            </div>
          </section>

          <section
            id="option-booking-questions"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'connectivity-settings' ? 'true' : undefined}
            aria-hidden={currentSection !== 'connectivity-settings'}
          >
            <div className="studio-guided-section-head">
              <h3>Connectivity settings</h3>
              <StatusBadge tone={sectionStatus['connectivity-settings']}>
                {sectionStatus['connectivity-settings']}
              </StatusBadge>
            </div>
            <p>
              Keep integration-facing booking requirements and guest data capture together before
              the option goes live.
            </p>
            <div className="field field-span-full">
              <span>Acceptance posture</span>
              <select
                name="acceptancePosture"
                defaultValue={
                  asString(asRecord(operationsContent?.connectivity)?.acceptancePosture) || ''
                }
              >
                <option value="">Select posture</option>
                <option value="instant_confirmation">Instant confirmation</option>
                <option value="manual_confirmation">Manual confirmation</option>
                <option value="request_only">Request only</option>
              </select>
            </div>

            <div className="field field-span-full">
              <span>Engine behavior</span>
              <textarea
                name="engineBehavior"
                rows={3}
                defaultValue={asString(asRecord(operationsContent?.connectivity)?.engineBehavior)}
                placeholder="Describe any integration or operational engine behavior."
              />
            </div>

            <div className="field field-span-full">
              <span>Internal operational setup</span>
              <textarea
                name="internalOperationalSetup"
                rows={3}
                defaultValue={asString(
                  asRecord(operationsContent?.connectivity)?.internalOperationalSetup
                )}
                placeholder="Internal notes about supplier confirmation, voucher handling, or API dependencies."
              />
            </div>

            <div className="field field-span-full">
              <span>Required questions</span>
              <p className="field-hint">
                Questions every booking must answer. Use Short/Long text, Select, Yes/No, or Number.
              </p>
              {logisticsMode === 'pickup' ? (
                <div className="studio-locked-rows">
                  <p className="field-hint">Auto-added for pickup options (read-only):</p>
                  <ul className="studio-locked-row-list">
                    <li>Pickup zone (auto)</li>
                    <li>Hotel name (auto)</li>
                    <li>Hotel address (auto)</li>
                  </ul>
                </div>
              ) : null}
              <InlineRepeaterTable
                name="requiredQuestions"
                value={requiredQuestionRows}
                onChange={(next) => {
                  setRequiredQuestionRows(next);
                  markDirty();
                }}
                columns={requiredQuestionColumns}
                addLabel="Add required question"
                emptyMessage="No required questions configured."
              />
            </div>

            <div className="field field-span-full">
              <span>Conditional questions</span>
              <p className="field-hint">
                Questions shown only when required by rule. Use a visibility rule and/or a custom
                condition expression.
              </p>
              <label className="studio-checkbox">
                <input
                  type="checkbox"
                  checked={conditionalQuestionsEnabled}
                  onChange={(event) => {
                    setConditionalQuestionsEnabled(event.target.checked);
                    markDirty();
                  }}
                />
                <span>Enable conditional questions</span>
              </label>
              {conditionalQuestionsEnabled ? (
                <InlineRepeaterTable
                  name="conditionalQuestions"
                  value={conditionalQuestionRows}
                  onChange={(next) => {
                    setConditionalQuestionRows(next);
                    markDirty();
                  }}
                  columns={conditionalQuestionColumns}
                  addLabel="Add conditional question"
                  emptyMessage="No conditional questions configured."
                />
              ) : (
                <p className="field-hint">Conditional question rows are suppressed.</p>
              )}
            </div>
          </section>

          <section
            id="option-addons"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'availability-pricing' ? 'true' : undefined}
            aria-hidden={currentSection !== 'availability-pricing'}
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
            <p>
              Set the booking cut-off posture and keep the related operational policies in the same
              final review step.
            </p>
            <div className="studio-form-grid">
              <label className="field">
                <span>Default cut-off</span>
                <select
                  name="defaultCutoffLabel"
                  defaultValue={
                    asString(asRecord(operationsContent?.cutoff)?.defaultCutoffLabel) || ''
                  }
                >
                  <option value="">Select default cut-off</option>
                  <option value="1h">1 hour before start</option>
                  <option value="2h">2 hours before start</option>
                  <option value="4h">4 hours before start</option>
                  <option value="12h">12 hours before start</option>
                  <option value="24h">24 hours before start</option>
                  <option value="custom">Custom / see notes</option>
                </select>
              </label>
              <label className="field">
                <span>Last-minute booking behavior</span>
                <select
                  name="lastMinuteBookingBehavior"
                  defaultValue={
                    asString(asRecord(operationsContent?.cutoff)?.lastMinuteBookingBehavior) || ''
                  }
                >
                  <option value="">Select behavior</option>
                  <option value="allow">Allow if capacity exists</option>
                  <option value="manual_review">Manual review required</option>
                  <option value="block">Do not allow</option>
                </select>
              </label>
              <label className="field">
                <span>Free cancellation until (hours before start)</span>
                <p className="field-hint">This is the main cancellation model for v1.</p>
                <input
                  type="number"
                  step="1"
                  min="0"
                  name="cancellationHrs"
                  defaultValue={option.cancellationHrs ?? ''}
                />
              </label>
              <label className="field field-span-full">
                <span>Time-slot cut-off overrides</span>
                <select
                  name="slotCutoffOverridesEnabled"
                  defaultValue={
                    asBoolean(asRecord(operationsContent?.cutoff)?.slotCutoffOverridesEnabled)
                      ? 'yes'
                      : 'no'
                  }
                >
                  <option value="no">Use one default cut-off</option>
                  <option value="yes">Allow per-slot cut-off overrides</option>
                </select>
              </label>
              <label className="field field-span-full">
                <span>Cut-off override notes</span>
                <textarea
                  name="slotCutoffOverrideNotes"
                  rows={3}
                  defaultValue={asString(
                    asRecord(operationsContent?.cutoff)?.slotCutoffOverrideNotes
                  )}
                  placeholder="Explain how slot-level overrides should work operationally."
                />
              </label>
              <label className="field field-span-full">
                <span>Weather policy</span>
                <textarea
                  name="policyWeatherPolicy"
                  rows={3}
                  defaultValue={asString(policyOverrides?.weatherPolicy)}
                />
              </label>
              <label className="field field-span-full">
                <span>Child policy</span>
                <textarea
                  name="policyChildPolicy"
                  rows={3}
                  defaultValue={asString(policyOverrides?.childPolicy)}
                />
              </label>
              <label className="field field-span-full">
                <span>Accessibility policy</span>
                <textarea
                  name="policyAccessibilityPolicy"
                  rows={3}
                  defaultValue={asString(policyOverrides?.accessibilityPolicy)}
                />
              </label>
              <label className="field field-span-full">
                <span>Late arrival policy</span>
                <select
                  name="policyLateArrivalPolicy"
                  defaultValue={normalizeOptionLateArrivalPolicy(
                    policyOverrides?.lateArrivalPolicy
                  )}
                >
                  <option value="">Select policy</option>
                  {OPTION_LATE_ARRIVAL_POLICY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-span-full">
                <span>Reschedule policy</span>
                <textarea
                  name="policyReschedulePolicy"
                  rows={3}
                  defaultValue={asString(policyOverrides?.reschedulePolicy)}
                />
              </label>
              <label className="field field-span-full">
                <span>Private booking policy</span>
                <textarea
                  name="policyPrivateBookingPolicy"
                  rows={3}
                  defaultValue={asString(policyOverrides?.privateBookingPolicy)}
                />
              </label>
              <label className="field">
                <span>Stock warning threshold</span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  name="stockWarningThreshold"
                  defaultValue={toInputValue(releaseContent?.stockWarningThreshold)}
                />
              </label>
              <label className="field field-span-full">
                <span>Release notes</span>
                <textarea
                  name="releaseNotes"
                  rows={3}
                  defaultValue={asString(releaseContent?.releaseNotes)}
                />
              </label>
              <label className="field field-span-full">
                <span>Age restriction override</span>
                <textarea
                  name="ageRestrictionOverride"
                  rows={3}
                  defaultValue={asString(policyMeta?.ageRestrictionOverride)}
                />
              </label>
              <label className="field field-span-full">
                <span>Important note override</span>
                <textarea
                  name="importantNoteOverride"
                  rows={3}
                  defaultValue={asString(policyMeta?.importantNoteOverride)}
                />
              </label>
            </div>
            <div className="studio-checkbox-grid">
              <label className="studio-checkbox">
                <input type="checkbox" name="reserveNowPay" defaultChecked={option.reserveNowPay} />
                <span>Reserve now pay later</span>
              </label>
              <label className="studio-checkbox">
                <input
                  type="checkbox"
                  name="manualSoldOutOverride"
                  defaultChecked={asBoolean(releaseContent?.manualSoldOutOverride)}
                />
                <span>Manual sold-out override</span>
              </label>
            </div>
          </section>
        </div>
      </div>
      {isDirty ? (
        <UnsavedChangesBar message="You have unsaved option changes. Save before leaving this editor." />
      ) : null}
      <div
        className={`sticky-action-bar sticky-action-bar-save-only${drawerMode ? 'ts-drawer-sticky-bar' : ''}`}
      >
        <div>
          <strong>{isCreate ? 'Create option draft' : 'Save option changes'}</strong>
          <span>
            Readiness: {option.readinessScore}% | Default: {option.isDefault ? 'yes' : 'no'} |
            Popular: {option.isPopular ? 'yes' : 'no'}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          {previousSection ? (
            <button
              type="button"
              className="control-secondary-link"
              onClick={() => setCurrentSection(previousSection)}
            >
              Back
            </button>
          ) : null}
          {nextSection ? (
            <button
              type="button"
              className="control-secondary-link"
              onClick={() => {
                const formEl = formRef.current;
                if (formEl) {
                  const snapshot = buildLiveSnapshotFromFormData({
                    formData: new FormData(formEl),
                    logisticsMode,
                    availabilityType: availabilityTypeState as 'START_TIME' | 'OPENING_HOURS',
                  });
                  if (!canContinueFromOptionSection(snapshot, currentSection)) {
                    toast.error('Complete required fields in this step before continuing.');
                    return;
                  }
                } else if (sectionStatus[currentSection] === 'blocked') {
                  toast.error('Complete required fields in this step before continuing.');
                  return;
                }

                setCurrentSection(nextSection);
              }}
            >
              Continue
            </button>
          ) : null}
          {!isCreate || drawerMode ? (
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
              className="control-ghost-button"
              onClick={() => setSubmitIntent({ type: 'continue', nextSection })}
            />
          ) : null}
          <StudioSubmitButton
            idleLabel={isCreate ? 'Create option' : 'Save option changes'}
            pendingLabel={isCreate ? 'Creating option...' : 'Saving option...'}
            name="saveIntent"
            value="stay"
            onClick={() => setSubmitIntent({ type: 'stay' })}
          />
        </div>
      </div>
    </form>
  );
}
