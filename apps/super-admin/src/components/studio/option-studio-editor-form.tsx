'use client';
import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import { UnsavedChangesBar } from '@/components/workspace/control-plane-primitives';
import { DayOfWeekSelector } from '@/components/workspace/day-of-week-selector';
import {
  InlineRepeaterTable,
  type ColumnDef,
  type RowData,
} from '@/components/workspace/inline-repeater-table';
import { LanguageMultiSelect } from '@/components/workspace/language-selector';
import {
  OperatingWindowBuilder,
  type OperatingWindow,
} from '@/components/workspace/operating-window-builder';
import { TimezoneSelect } from '@/components/workspace/timezone-select';
import { useToast } from '@/components/workspace/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { normalizeWeekdayCode } from '@/lib/availability-rule-engine';
import { resolveOptionContent } from '@/lib/option-content';
import {
  getOptionAgeRangeIds,
  getOptionPickupZoneIds,
  getOptionReusableDatePlanIds,
  getOptionSeasonPresetIds,
  isPickupEnabledFromMeetingOverride,
} from '@/lib/operational-master-data';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { getOptionEditorSectionCompletion } from '@/lib/option-consistency-checks';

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

type LanguageMode = { language: string; inPerson: boolean; audio: boolean; written: boolean };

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

function parsePricingTiersToRows(tiers: unknown): RowData[] {
  const records = asRecordArray(tiers);

  return records.map((record, index) => ({
    id: asString(record.id) || createRowId('pricing-tier', index),
    label: asString(record.label),
    amount: toInputValue(record.amount),
    kind: asString(record.kind),
    description: asString(record.description),
  }));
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
      { value: 'group', label: 'Group' },
      { value: 'private', label: 'Private' },
    ],
    width: '110px',
  },
  { key: 'description', label: 'Description', type: 'text', placeholder: 'Optional note' },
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
      { value: 'one_time', label: 'One-time' },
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
      { value: 'single_select', label: 'Single select' },
      { value: 'yes_no', label: 'Yes / No' },
    ],
    width: '130px',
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
    key: 'condition',
    label: 'Condition',
    type: 'text',
    placeholder: 'e.g. when swimActivity=true',
  },
];

const slotDefinitionColumns: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Morning' },
  { key: 'startTime', label: 'Start time', type: 'text', placeholder: '09:00', width: '100px' },
  { key: 'duration', label: 'Duration (min)', type: 'number', width: '120px' },
  { key: 'boardingLeadTime', label: 'Board (min)', type: 'number', width: '110px' },
  { key: 'checkinCutoff', label: 'Check-in cutoff', type: 'number', width: '130px' },
];

// ─── Section definitions ─────────────────────────────────────────────────────

const sections = [
  ['identity-sellability', 'Identity & Sellability'],
  ['schedule-operations', 'Schedule & Operations'],
  ['pricing-guests', 'Pricing & Guests'],
  ['languages-questions-policies', 'Languages, Questions & Policies'],
] as const;

type CanonicalOptionSection = (typeof sections)[number][0];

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
  initialSection?: CanonicalOptionSection;
  drawerMode?: boolean;
  onSaveSuccess?: (result: StudioMutationState) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isCreate = !option.id;
  const [state, formAction] = useActionState(
    isCreate ? createOptionStudioAction : updateOptionStudioAction,
    initialState
  );
  const [currentSection, setCurrentSection] = useState<CanonicalOptionSection>(
    initialSection ?? 'identity-sellability'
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
  const ageRangeIds = getOptionAgeRangeIds(option.optionContent);
  const seasonPresetIds = getOptionSeasonPresetIds(option.optionContent);
  const activePickupZones = (pickupZones ?? []).filter((zone) => zone.isActive);
  const activeDatePlans = (datePlans ?? []).filter((plan) => plan.isActive);
  const activeAgeRanges = (ageRanges ?? []).filter((ageRange) => ageRange.isActive);
  const activeSeasonPresets = (seasonPresets ?? []).filter((preset) => preset.isActive);
  const derivedAvailabilityType =
    asString(operationsContent?.availabilityType) ??
    (option.timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const [availabilityTypeState, setAvailabilityTypeState] = useState(derivedAvailabilityType);
  const [conditionalQuestionsEnabled, setConditionalQuestionsEnabled] = useState(
    asRecordArray(guestExperienceContent?.conditionalQuestions).length > 0
  );
  const [pricingTypeState, setPricingTypeState] = useState(option.pricingType);
  const shouldAutoDefault = (isCreate && (optionCount ?? 0) === 0) || (optionCount ?? 0) === 1;
  const isPerGroupPricing = pricingTypeState === 'PER_GROUP';
  const derivedLogisticsMode: 'none' | 'pickup' | 'meeting-point' = pickupEnabledDefault
    ? 'pickup'
    : option.meetingPoint || asString(meetingOverride?.label)
      ? 'meeting-point'
      : 'none';
  const [logisticsMode, setLogisticsMode] = useState<'none' | 'pickup' | 'meeting-point'>(
    derivedLogisticsMode
  );
  const [languageModes, setLanguageModes] = useState<LanguageMode[]>(() =>
    parseLanguageModes(guestExperienceContent?.languageModes, option.languages ?? [])
  );

  const [pricingTierRows, setPricingTierRows] = useState<RowData[]>(() =>
    parsePricingTiersToRows(option.pricingTiers)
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
    parseRows(
      guestExperienceContent?.addons,
      ['label', 'amount', 'pricingMode', 'description'],
      'addon'
    )
  );
  const [requiredQuestionRows, setRequiredQuestionRows] = useState<RowData[]>(() =>
    parseRows(
      guestExperienceContent?.requiredQuestions,
      ['question', 'hint', 'questionType'],
      'required-question'
    )
  );
  const [slotDefinitionRows, setSlotDefinitionRows] = useState<RowData[]>(() =>
    parseRows(
      operationsContent?.slotDefinitions,
      ['label', 'startTime', 'duration', 'boardingLeadTime', 'checkinCutoff'],
      'slot-def'
    )
  );
  const [conditionalQuestionRows, setConditionalQuestionRows] = useState<RowData[]>(() =>
    parseRows(
      guestExperienceContent?.conditionalQuestions,
      ['question', 'condition'],
      'conditional-question'
    )
  );

  useEffect(() => {
    if (state.status === 'success') {
      toast.success(state.message);
      markClean();
      onSaveSuccess?.(state);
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

  return (
    <form action={formAction} className="studio-form studio-guided-form" onChange={markDirty}>
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}
      {drawerMode && isCreate ? <input type="hidden" name="createMode" value="drawer" /> : null}
      {shouldAutoDefault ? <input type="hidden" name="isDefault" value="on" /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Option Studio</span>
          <h2>{isCreate ? 'Create sellable option' : 'Structured option authoring'}</h2>
          <p className="field-hint">
            Build a clear, sellable variant with pricing, schedule, and policy confidence.
          </p>
          {!drawerMode && (
            <GuardedBackLink href={`/tours/${tourId}`} confirmDiscard={confirmDiscard}>
              ← Back to tour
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

      <nav className="ts-tab-nav ts-option-section-nav" aria-label="Option sections">
        <div className="ts-tab-nav-list" role="tablist">
          {sections.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={currentSection === id}
              className="ts-tab-nav-item"
              data-active={currentSection === id ? 'true' : undefined}
              onClick={() => setCurrentSection(id)}
            >
              {label}
              <StatusBadge tone={sectionStatus[id]}>{sectionStatus[id]}</StatusBadge>
            </button>
          ))}
        </div>
      </nav>

      <section
        id="option-identity"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'identity-sellability' ? 'true' : undefined}
        aria-hidden={currentSection !== 'identity-sellability'}
      >
        <div className="studio-guided-section-head">
          <h3>Identity & Offer</h3>
          <StatusBadge tone={sectionStatus['identity-sellability']}>
            {sectionStatus['identity-sellability']}
          </StatusBadge>
        </div>
        <p>Define the option identity and the key storefront value proposition.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Internal reference</span>
            <input
              type="text"
              name="internalLabel"
              defaultValue={asString(identityContent?.internalLabel)}
            />
          </label>
          <label className="field field-span-full">
            <span>Option title</span>
            <input type="text" name="title" defaultValue={option.title} required />
          </label>
          <label className="field">
            <span>Internal option type</span>
            <input
              type="text"
              name="optionType"
              defaultValue={asString(identityContent?.optionType)}
            />
          </label>
          <label className="field">
            <span>Option status</span>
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
          <label className="field field-span-full">
            <span>Description</span>
            <textarea name="description" rows={4} defaultValue={option.description ?? ''} />
          </label>
        </div>
        <div className="studio-checkbox-grid">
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
              name="privateFlag"
              defaultChecked={asBoolean(identityContent?.privateFlag)}
            />
            <span>Private flag</span>
          </label>
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="premiumFlag"
              defaultChecked={asBoolean(identityContent?.premiumFlag)}
            />
            <span>Premium flag</span>
          </label>
        </div>
      </section>

      <section
        id="option-availability"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'schedule-operations' ? 'true' : undefined}
        aria-hidden={currentSection !== 'schedule-operations'}
      >
        <div className="studio-guided-section-head">
          <h3>Schedule & Operations</h3>
          <StatusBadge tone={sectionStatus['schedule-operations']}>
            {sectionStatus['schedule-operations']}
          </StatusBadge>
        </div>
        <p>Define option-owned schedules, blackout dates, slot templates, and capacity posture.</p>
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
            Reuse shared date coverage across options. Selected plans control which dates are
            bookable, while time slots and capacity stay consistent across those dates.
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
            Optionally tag this option with global seasonal presets for quick filtering and planning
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
            Define when this option can operate within the selected schedule.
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

        {availabilityTypeState !== 'OPENING_HOURS' ? (
          <div className="field field-span-full">
            <span>Slot definitions</span>
            <p className="field-hint">
              Define named departure slots with timing and boarding lead times.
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
          </div>
        ) : (
          <p className="field-hint">Start-time controls are hidden for opening-hours posture.</p>
        )}

        <div className="field field-span-full">
          <span>Blackout dates</span>
          <p className="field-hint">Block dates when this option is unavailable.</p>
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
          V1 keeps capacity passenger-count based per option. Waitlists, oversell buffers, and
          shared pools are intentionally out of scope.
        </p>

        {availabilityTypeState !== 'OPENING_HOURS' ? (
          <div className="field field-span-full">
            <span>Slot overrides</span>
            <p className="field-hint">Override capacity for specific time slots.</p>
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
        ) : null}

        <label className="field field-span-full">
          <span>Availability note</span>
          <textarea
            name="availabilityNote"
            rows={3}
            defaultValue={option.availabilityNote ?? ''}
            placeholder="Shown when this option has special date/slot posture."
          />
        </label>
      </section>

      <section
        id="option-pricing"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'pricing-guests' ? 'true' : undefined}
        aria-hidden={currentSection !== 'pricing-guests'}
      >
        <div className="studio-guided-section-head">
          <h3>Pricing & Guests</h3>
          <StatusBadge tone={sectionStatus['pricing-guests']}>
            {sectionStatus['pricing-guests']}
          </StatusBadge>
        </div>
        <p>Set traveler pricing, tier rules, and channel-specific pricing notes.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Pricing type</span>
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
            <span>Adult price</span>
            <input type="number" step="0.01" min="0" name="price" defaultValue={option.price} />
          </label>
          <label className="field">
            <span>Child price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="childPrice"
              defaultValue={option.childPrice ?? ''}
              data-emphasis={isPerGroupPricing ? 'low' : 'normal'}
            />
          </label>
          <label className="field">
            <span>Infant price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="infantPrice"
              defaultValue={option.infantPrice ?? ''}
              data-emphasis={isPerGroupPricing ? 'low' : 'normal'}
            />
          </label>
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
              placeholder="e.g. Group package favored over per-person pricing"
            />
          </label>
          {isPerGroupPricing ? (
            <p className="field-hint field-span-full">
              Age-band prices are de-emphasized for group pricing posture.
            </p>
          ) : null}
        </div>

        <div className="field field-span-full">
          <span>Global age ranges</span>
          <p className="field-hint">
            Select which shared age bands apply to this option. This keeps traveler pricing aligned
            with global catalog policy.
          </p>
          {activeAgeRanges.length > 0 ? (
            <div className="studio-checkbox-grid">
              {activeAgeRanges.map((ageRange) => (
                <label key={ageRange.id} className="studio-checkbox">
                  <input
                    type="checkbox"
                    name="ageRangeIds"
                    value={ageRange.id}
                    defaultChecked={ageRangeIds.includes(ageRange.id)}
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
              ))}
            </div>
          ) : (
            <p className="field-hint">
              No global age ranges are configured yet.{' '}
              <Link href="/settings/age-ranges" className="control-secondary-link">
                Manage age ranges
              </Link>
            </p>
          )}
        </div>

        <div className="field field-span-full">
          <span>Pricing tiers</span>
          <p className="field-hint">
            Adult / Child / Group tiers define who pays what. At least one tier is recommended.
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
          <span>Add-ons</span>
          <p className="field-hint">Optional extras customers can purchase at booking.</p>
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
        id="option-policies"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'languages-questions-policies' ? 'true' : undefined}
        aria-hidden={currentSection !== 'languages-questions-policies'}
      >
        <div className="studio-guided-section-head">
          <h3>Policies & Logistics</h3>
          <StatusBadge tone={sectionStatus['languages-questions-policies']}>
            {sectionStatus['languages-questions-policies']}
          </StatusBadge>
        </div>
        <p>Cancellation, meeting, and pickup behavior are owned directly by this option.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Cancellation hours</span>
            <input
              type="number"
              step="1"
              min="0"
              name="cancellationHrs"
              defaultValue={option.cancellationHrs ?? ''}
            />
          </label>
          <input type="hidden" name="policyCancellationMode" value="custom" />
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
                <input type="text" name="meetingPoint" defaultValue={option.meetingPoint ?? ''} />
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
                <input
                  type="text"
                  name="meetingOverrideAddress"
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
              <label className="field">
                <span>Meeting latitude</span>
                <input
                  type="number"
                  step="any"
                  name="meetingOverrideLat"
                  defaultValue={toInputValue(meetingOverride?.lat)}
                />
              </label>
              <label className="field">
                <span>Meeting longitude</span>
                <input
                  type="number"
                  step="any"
                  name="meetingOverrideLng"
                  defaultValue={toInputValue(meetingOverride?.lng)}
                />
              </label>
              <label className="field field-span-full">
                <span>Meeting map URL</span>
                <input
                  type="url"
                  name="meetingOverrideMapUrl"
                  defaultValue={asString(meetingOverride?.mapUrl)}
                />
              </label>
            </>
          ) : null}

          {logisticsMode === 'pickup' ? (
            <div className="field field-span-full">
              <span>Pickup zones</span>
              <p className="field-hint">
                Pickup zones are shared globally. Checkout will automatically require pickup zone,
                hotel name, and hotel address.
              </p>
              {activePickupZones.length > 0 ? (
                <div className="studio-checkbox-grid">
                  {activePickupZones.map((zone) => (
                    <label key={zone.id} className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="pickupZoneIds"
                        value={zone.id}
                        defaultChecked={pickupZoneIds.includes(zone.id)}
                      />
                      <span>
                        {zone.label}
                        {zone.coverageNote ? (
                          <small className="field-hint">{zone.coverageNote}</small>
                        ) : null}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="field-hint">
                  No global pickup zones are configured yet.{' '}
                  <Link href="/settings/pickup-zones" className="control-secondary-link">
                    Manage pickup zones
                  </Link>
                </p>
              )}
            </div>
          ) : null}
          <label className="field">
            <span>Free cancel hours</span>
            <input
              type="number"
              min="0"
              step="1"
              name="policyFreeCancelHours"
              defaultValue={toInputValue(policyOverrides?.freeCancelHours)}
            />
          </label>
          <label className="field">
            <span>Partial refund hours</span>
            <input
              type="number"
              min="0"
              step="1"
              name="policyPartialRefundHours"
              defaultValue={toInputValue(policyOverrides?.partialRefundHours)}
            />
          </label>
          <label className="field">
            <span>Partial refund %</span>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              name="policyPartialRefundPct"
              defaultValue={toInputValue(policyOverrides?.partialRefundPct)}
            />
          </label>
          <label className="field">
            <span>No refund hours</span>
            <input
              type="number"
              min="0"
              step="1"
              name="policyNoRefundHours"
              defaultValue={toInputValue(policyOverrides?.noRefundHours)}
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
            <textarea
              name="policyLateArrivalPolicy"
              rows={3}
              defaultValue={asString(policyOverrides?.lateArrivalPolicy)}
            />
          </label>
          <label className="field field-span-full">
            <span>ID requirements</span>
            <textarea
              name="policyIdRequirements"
              rows={3}
              defaultValue={asString(policyOverrides?.idRequirements)}
            />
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

      <section
        id="option-guest"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'languages-questions-policies' ? 'true' : undefined}
        aria-hidden={currentSection !== 'languages-questions-policies'}
      >
        <div className="studio-guided-section-head">
          <h3>Languages, Questions & Policies</h3>
          <StatusBadge tone={sectionStatus['languages-questions-policies']}>
            {sectionStatus['languages-questions-policies']}
          </StatusBadge>
        </div>
        <p>Set language coverage and booking questions used at checkout.</p>
        <input type="hidden" name="languageModes" value={JSON.stringify(languageModes)} />
        <input
          type="hidden"
          name="languages"
          value={languageModes.map((m) => m.language).join('\n')}
        />
        <div className="studio-form-grid">
          <div className="field field-span-full">
            <span>Languages & delivery modes</span>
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
                  {languageModes.map((mode, i) => (
                    <tr key={i}>
                      <td>{mode.language}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={mode.inPerson}
                          onChange={(e) => {
                            const next = [...languageModes];
                            next[i] = { ...next[i], inPerson: e.target.checked };
                            setLanguageModes(next);
                            markDirty();
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={mode.audio}
                          onChange={(e) => {
                            const next = [...languageModes];
                            next[i] = { ...next[i], audio: e.target.checked };
                            setLanguageModes(next);
                            markDirty();
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={mode.written}
                          onChange={(e) => {
                            const next = [...languageModes];
                            next[i] = { ...next[i], written: e.target.checked };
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
                            setLanguageModes(languageModes.filter((_, idx) => idx !== i));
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
              <LanguageMultiSelect
                name="_addLanguageSelect"
                label=""
                defaultValue=""
                hint=""
                onChange={(value) => {
                  if (!value) return;
                  const langs = value.split('\n').filter(Boolean);
                  const existing = new Set(languageModes.map((m) => m.language));
                  const toAdd = langs.filter((l) => !existing.has(l));
                  if (toAdd.length > 0) {
                    setLanguageModes([
                      ...languageModes,
                      ...toAdd.map((l) => ({
                        language: l,
                        inPerson: true,
                        audio: false,
                        written: false,
                      })),
                    ]);
                    markDirty();
                  }
                }}
              />
            </div>
          </div>
          <label className="field">
            <span>Greeting language</span>
            <input type="text" name="greetingLang" defaultValue={option.greetingLang ?? ''} />
          </label>
          <label className="field field-span-full">
            <span>Guide mode notes</span>
            <textarea
              name="guideModeNotes"
              rows={3}
              defaultValue={asString(guestExperienceContent?.guideModeNotes)}
            />
          </label>
        </div>

        <div className="field field-span-full">
          <span>Required questions</span>
          <p className="field-hint">Questions every guest must answer at checkout.</p>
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
          <p className="field-hint">Questions shown only when a specific condition is met.</p>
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
        id="option-commercial"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'identity-sellability' ? 'true' : undefined}
        aria-hidden={currentSection !== 'identity-sellability'}
      >
        <div className="studio-guided-section-head">
          <h3>Sellability Details</h3>
          <StatusBadge tone={sectionStatus['identity-sellability']}>
            {sectionStatus['identity-sellability']}
          </StatusBadge>
        </div>
        <p>Write concise value points that differentiate this option from the base tour.</p>
        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Summary bullets</span>
            <textarea
              name="summaryBullets"
              rows={5}
              defaultValue={joinLines(option.summaryBullets)}
              placeholder="One bullet per line"
            />
          </label>
          <label className="field">
            <span>Who it is for</span>
            <input
              type="text"
              name="whoItIsFor"
              defaultValue={asString(merchandisingContent?.whoItIsFor)}
            />
          </label>
          <label className="field">
            <span>Duration override</span>
            <input
              type="text"
              name="durationOverride"
              defaultValue={asString(merchandisingContent?.durationOverride)}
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
            <span>Badge override</span>
            <input
              type="text"
              name="merchandisingBadgeOverride"
              defaultValue={asString(
                merchandisingContent?.badgeOverride ??
                  merchandisingContent?.merchandisingBadgeOverride
              )}
            />
          </label>
          <label className="field field-span-full">
            <span>How this differs from base tour</span>
            <textarea
              name="differenceFromBase"
              rows={3}
              defaultValue={asString(merchandisingContent?.differenceFromBase)}
            />
          </label>
          <label className="field">
            <span>CTA label override</span>
            <input
              type="text"
              name="ctaCopy"
              defaultValue={asString(merchandisingContent?.ctaCopy)}
            />
          </label>
        </div>
      </section>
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
          <StudioSubmitButton
            idleLabel={isCreate ? 'Create option' : 'Save option changes'}
            pendingLabel={isCreate ? 'Creating option...' : 'Saving option...'}
          />
        </div>
      </div>
    </form>
  );
}
