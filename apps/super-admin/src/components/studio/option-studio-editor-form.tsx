'use client';

import Link from 'next/link';
import {
  useActionState,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  PublishReadinessPanel,
  UnsavedChangesBar,
  ValidationSummaryPanel,
} from '@/components/workspace/control-plane-primitives';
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
import { TimeSlotList } from '@/components/workspace/time-slot-list';
import { TimezoneSelect } from '@/components/workspace/timezone-select';
import { useToast } from '@/components/workspace/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';

import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { GuardedBackLink } from './guarded-back-link';
import { StudioSubmitButton } from './studio-submit-button';
import {
  asBoolean,
  asRecord,
  asRecordArray,
  asString,
  createRowId,
  issues,
  joinLines,
} from './studio-data-helpers';

const initialState: StudioMutationState = { status: 'idle', message: '' };

// ─── Data helpers ─────────────────────────────────────────────────────────────

function toInputValue(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

function joinTokenLines(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .join('\n')
    : '';
}

// ─── Serializers for structured table state ───────────────────────────────────

function parseOperatingWindows(value: unknown): OperatingWindow[] {
  return asRecordArray(value).map((window) => ({
    label: asString(window.label),
    startTime: asString(window.startTime),
    endTime: asString(window.endTime),
    daysOfWeek: Array.isArray(window.daysOfWeek)
      ? window.daysOfWeek
          .map((item) => asString(item))
          .filter(Boolean)
          .filter((item): item is OperatingWindow['daysOfWeek'][number] =>
            ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].includes(item)
          )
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
    ],
    width: '120px',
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

// ─── Section definitions ─────────────────────────────────────────────────────

const sections = [
  ['identity-sellability', 'Identity & Offer'],
  ['pricing-guests', 'Pricing & Guests'],
  ['schedule-operations', 'Schedule & Operations'],
  ['languages-questions-policies', 'Languages, Questions & Policies'],
] as const;

type CanonicalOptionSection = (typeof sections)[number][0];
type LegacyOptionSection =
  | 'identity'
  | 'pricing'
  | 'availability'
  | 'languages'
  | 'commercial-notes'
  | 'policy-overrides'
  | 'policies'
  | 'guest'
  | 'commercial'
  | 'publish';
type OptionSection = CanonicalOptionSection | LegacyOptionSection;

function toCanonicalOptionSection(section: OptionSection | undefined): CanonicalOptionSection {
  if (!section) return 'identity-sellability';
  if (section === 'identity' || section === 'commercial-notes' || section === 'commercial')
    return 'identity-sellability';
  if (section === 'pricing') return 'pricing-guests';
  if (section === 'availability') return 'schedule-operations';
  if (
    section === 'languages' ||
    section === 'policy-overrides' ||
    section === 'policies' ||
    section === 'guest' ||
    section === 'publish'
  ) {
    return 'languages-questions-policies';
  }
  return section;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function OptionStudioEditorForm({
  tourId,
  option,
  initialSection,
  drawerMode,
  onSaveSuccess,
  onDirtyChange,
}: {
  tourId: string;
  option: TourStudioOptionCard;
  initialSection?: OptionSection;
  drawerMode?: boolean;
  onSaveSuccess?: (result: StudioMutationState) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isCreate = !option.id;
  const [state, formAction] = useActionState(
    isCreate ? createOptionStudioAction : updateOptionStudioAction,
    initialState
  );
  const [activeSection, setActiveSection] = useState<OptionSection>(
    initialSection ?? 'identity-sellability'
  );
  const currentSection = toCanonicalOptionSection(activeSection);

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const toast = useToast();

  const meetingOverride = asRecord(option.meetingOverride);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const capacityRules = asRecord(option.capacityRules);
  const policyOverrides = asRecord(option.policyOverrides);
  const optionContent = asRecord(option.optionContent);
  const identityContent = asRecord(optionContent?.identity);
  const sellableSummary = asRecord(optionContent?.sellableSummary);
  const pricingContent = asRecord(optionContent?.pricing);
  const languageGuide = asRecord(optionContent?.languageGuide);
  const addonsAndQuestions = asRecord(optionContent?.addonsAndQuestions);
  const releaseContent = asRecord(optionContent?.release);
  const policyContent = asRecord(optionContent?.policy);

  const [pricingTierRows, setPricingTierRows] = useState<RowData[]>(() =>
    parsePricingTiersToRows(pricingContent?.pricingTiers)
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
      addonsAndQuestions?.addons,
      ['label', 'amount', 'pricingMode', 'description'],
      'addon'
    )
  );
  const [requiredQuestionRows, setRequiredQuestionRows] = useState<RowData[]>(() =>
    parseRows(addonsAndQuestions?.requiredQuestions, ['question', 'hint'], 'required-question')
  );
  const [conditionalQuestionRows, setConditionalQuestionRows] = useState<RowData[]>(() =>
    parseRows(
      addonsAndQuestions?.conditionalQuestions,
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
    const canonical = {
      'identity-sellability':
        option.title.trim().length === 0
          ? 'blocked'
          : option.summaryBullets.length >= 2
            ? 'ready'
            : 'watch',
      'pricing-guests': option.price > 0 ? 'ready' : 'blocked',
      'schedule-operations': option.scheduleSummary.toLowerCase().includes('missing')
        ? 'watch'
        : 'ready',
      'languages-questions-policies': option.languages.length ? 'ready' : 'watch',
    };

    return {
      ...canonical,
      identity: canonical['identity-sellability'],
      pricing: canonical['pricing-guests'],
      availability: canonical['schedule-operations'],
      languages: canonical['languages-questions-policies'],
      'commercial-notes': canonical['identity-sellability'],
      'policy-overrides': canonical['languages-questions-policies'],
      policies: canonical['languages-questions-policies'],
      guest: canonical['languages-questions-policies'],
      commercial: canonical['identity-sellability'],
      publish: option.readinessScore >= 85 ? 'ready' : 'watch',
    };
  }, [option]);

  const conflictMessages = [
    ...(option.isDefault ? [] : ['No default option flag is set for this record.']),
    ...(option.languages.length ? [] : ['Language coverage is empty.']),
    ...(option.timeSlots.length ? [] : ['Time-slot posture is missing.']),
    ...(option.price > 0 ? [] : ['Price must be greater than zero.']),
  ];

  const checklistItems = [
    {
      id: 'identity',
      label: 'Identity',
      done: sectionStatus['identity-sellability'] === 'ready',
      detail: option.title || 'Title missing',
      section: 'identity-sellability' as const,
    },
    {
      id: 'availability',
      label: 'Availability',
      done: sectionStatus['schedule-operations'] === 'ready',
      detail: option.scheduleSummary,
      section: 'schedule-operations' as const,
    },
    {
      id: 'pricing',
      label: 'Pricing',
      done: sectionStatus['pricing-guests'] === 'ready',
      detail: option.price > 0 ? `From $${option.price}` : 'Price not set',
      section: 'pricing-guests' as const,
    },
    {
      id: 'guest',
      label: 'Languages',
      done: sectionStatus.guest === 'ready',
      detail: option.languages.length
        ? option.languages.slice(0, 3).join(', ')
        : 'No languages set',
      section: 'languages-questions-policies' as const,
    },
    {
      id: 'commercial',
      label: 'Summary bullets',
      done: sectionStatus.commercial === 'ready',
      detail:
        option.summaryBullets.length >= 2
          ? `${option.summaryBullets.length} bullets`
          : `${option.summaryBullets.length}/2 required`,
      section: 'identity-sellability' as const,
    },
  ];

  return (
    <form action={formAction} className="studio-form studio-guided-form" onChange={markDirty}>
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}
      {drawerMode && isCreate ? <input type="hidden" name="createMode" value="drawer" /> : null}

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

      <nav className="studio-section-nav-inline" aria-label="Option sections">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#option-${id}`}
            className="studio-section-nav-link"
            data-active={currentSection === id ? 'true' : 'false'}
            onClick={(event) => {
              event.preventDefault();
              setActiveSection(id);
            }}
          >
            <span>{label}</span>
            <StatusBadge tone={sectionStatus[id]}>{sectionStatus[id]}</StatusBadge>
          </a>
        ))}
      </nav>

      <section
        id="option-identity"
        className="studio-guided-section"
        hidden={currentSection !== 'identity-sellability'}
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
            <span>Internal label</span>
            <input
              type="text"
              name="internalLabel"
              defaultValue={asString(identityContent?.internalLabel)}
            />
          </label>
          <label className="field field-span-full">
            <span>Option title (public)</span>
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
          <label className="field">
            <span>Pricing type</span>
            <select name="pricingType" defaultValue={option.pricingType}>
              <option value="PER_PERSON">Per person</option>
              <option value="PER_GROUP">Per group</option>
              <option value="PER_HOUR">Per hour</option>
            </select>
          </label>
          <label className="field field-span-full">
            <span>Description</span>
            <textarea name="description" rows={4} defaultValue={option.description ?? ''} />
          </label>
        </div>
        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input type="checkbox" name="isDefault" defaultChecked={option.isDefault} />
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
        hidden={currentSection !== 'schedule-operations'}
        aria-hidden={currentSection !== 'schedule-operations'}
      >
        <div className="studio-guided-section-head">
          <h3>Schedule & Operations</h3>
          <StatusBadge tone={sectionStatus['schedule-operations']}>
            {sectionStatus['schedule-operations']}
          </StatusBadge>
        </div>
        <p>Define recurrence, operating windows, blackout dates, and capacity controls.</p>
        <div className="studio-form-grid">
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
              <option value="seasonal">Seasonal</option>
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

        <TimeSlotList
          name="timeSlots"
          label="Time slots"
          defaultValue={joinLines(option.timeSlots)}
          hint="Add departure times and keep them aligned with operating windows."
          onChange={markDirty}
        />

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
            <select
              name="capacityMode"
              defaultValue={asString(capacityRules?.mode) || 'inherits_tour'}
            >
              <option value="inherits_tour">Inherit tour</option>
              <option value="fixed_total">Fixed total</option>
              <option value="per_time_slot">Per time slot</option>
              <option value="shared_pool">Shared pool</option>
            </select>
          </label>
          <div className="field field-span-full">
            <span className="field-hint">
              Inheritance: capacity is{' '}
              <strong>
                {(asString(capacityRules?.mode) || 'inherits_tour') === 'inherits_tour'
                  ? 'inherited from tour'
                  : 'customized for this option'}
              </strong>
              .
            </span>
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
            <span>Oversell buffer</span>
            <input
              type="number"
              min="0"
              step="1"
              name="oversellBuffer"
              defaultValue={toInputValue(capacityRules?.oversellBuffer)}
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
          <label className="field field-span-full">
            <span>Shared pool key</span>
            <input
              type="text"
              name="sharedPoolKey"
              defaultValue={asString(capacityRules?.sharedPoolKey)}
            />
          </label>
        </div>
        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="waitlistEnabled"
              defaultChecked={asBoolean(capacityRules?.waitlistEnabled)}
            />
            <span>Waitlist enabled</span>
          </label>
        </div>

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
        hidden={currentSection !== 'pricing-guests'}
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
            <span>Channel pricing notes</span>
            <textarea
              name="channelPricingOverride"
              rows={3}
              defaultValue={asString(pricingContent?.channelPricingOverride)}
            />
          </label>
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
        hidden={currentSection !== 'languages-questions-policies'}
        aria-hidden={currentSection !== 'languages-questions-policies'}
      >
        <div className="studio-guided-section-head">
          <h3>Policies & Logistics Override</h3>
          <StatusBadge tone={sectionStatus.policies}>{sectionStatus.policies}</StatusBadge>
        </div>
        <p>Use overrides only when this option differs from tour defaults.</p>
        <p className="field-hint">
          Inheritance: cancellation is{' '}
          <strong>
            {(asString(policyOverrides?.cancellationMode) || 'inherit') === 'inherit'
              ? 'inherited from tour'
              : 'customized for this option'}
          </strong>
          .
        </p>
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
          <label className="field">
            <span>Cancellation mode</span>
            <select
              name="policyCancellationMode"
              defaultValue={asString(policyOverrides?.cancellationMode) || 'inherit'}
            >
              <option value="inherit">Inherit</option>
              <option value="custom">Custom</option>
            </select>
          </label>
          <label className="field field-span-full">
            <span>Meeting point note override</span>
            <input type="text" name="meetingPoint" defaultValue={option.meetingPoint ?? ''} />
          </label>
          <div className="field field-span-full">
            <span className="field-hint">
              Inheritance: meeting note is{' '}
              <strong>
                {option.meetingPoint ? 'customized for this option' : 'inherited from tour'}
              </strong>
              .
            </span>
          </div>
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
        </div>
      </section>

      <section
        id="option-guest"
        className="studio-guided-section"
        hidden={currentSection !== 'languages-questions-policies'}
        aria-hidden={currentSection !== 'languages-questions-policies'}
      >
        <div className="studio-guided-section-head">
          <h3>Languages, Questions & Policies</h3>
          <StatusBadge tone={sectionStatus['languages-questions-policies']}>
            {sectionStatus['languages-questions-policies']}
          </StatusBadge>
        </div>
        <p>Set language coverage and booking questions used at checkout.</p>
        <div className="studio-form-grid">
          <div className="field-span-full">
            <LanguageMultiSelect
              name="languages"
              label="Languages"
              defaultValue={joinLines(option.languages)}
              hint="Languages supported for this option."
              onChange={markDirty}
            />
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
              defaultValue={asString(languageGuide?.guideModeNotes)}
            />
          </label>
          <label className="field field-span-full">
            <span>Channel-visible languages</span>
            <textarea
              name="channelVisibilityLanguages"
              rows={3}
              defaultValue={joinTokenLines(languageGuide?.channelVisibilityLanguages)}
            />
          </label>
        </div>

        <div className="field field-span-full">
          <span>Required questions</span>
          <p className="field-hint">Questions every guest must answer at checkout.</p>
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
        </div>
      </section>

      <section
        id="option-commercial"
        className="studio-guided-section"
        hidden={currentSection !== 'identity-sellability'}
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
              defaultValue={asString(sellableSummary?.whoItIsFor)}
            />
          </label>
          <label className="field">
            <span>Duration override</span>
            <input
              type="text"
              name="durationOverride"
              defaultValue={asString(sellableSummary?.durationOverride)}
            />
          </label>
          <label className="field">
            <span>Variant label</span>
            <input
              type="text"
              name="variantLabel"
              defaultValue={asString(sellableSummary?.variantLabel)}
            />
          </label>
          <label className="field">
            <span>Badge override</span>
            <input
              type="text"
              name="merchandisingBadgeOverride"
              defaultValue={asString(sellableSummary?.merchandisingBadgeOverride)}
            />
          </label>
          <label className="field field-span-full">
            <span>How this differs from base tour</span>
            <textarea
              name="differenceFromBase"
              rows={3}
              defaultValue={asString(sellableSummary?.differenceFromBase)}
            />
          </label>
          <label className="field">
            <span>CTA label override</span>
            <input
              type="text"
              name="ctaCopy"
              defaultValue={asString(addonsAndQuestions?.ctaCopy)}
            />
          </label>
        </div>
      </section>

      <section
        id="option-publish"
        className="studio-guided-section"
        hidden={activeSection !== 'publish'}
        aria-hidden={activeSection !== 'publish'}
      >
        <div className="studio-guided-section-head">
          <h3>Publish</h3>
          <StatusBadge tone={sectionStatus.publish}>{sectionStatus.publish}</StatusBadge>
        </div>
        <p>Finalize release notes, manual overrides, and meeting/policy context.</p>

        <div className="studio-whats-left">
          <span className="studio-whats-left-title">Readiness checklist</span>
          <ul className="studio-whats-left-list">
            {checklistItems.map((item) => (
              <li
                key={item.id}
                className="studio-whats-left-item"
                data-done={item.done ? 'true' : 'false'}
              >
                <span className="studio-whats-left-icon" aria-hidden="true">
                  {item.done ? '✓' : '✗'}
                </span>
                <span className="studio-whats-left-label">{item.label}</span>
                <span className="studio-whats-left-detail">{item.detail}</span>
                {!item.done && (
                  <button
                    type="button"
                    className="studio-whats-left-fix"
                    onClick={() => setActiveSection(item.section)}
                  >
                    Fix ↗
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-fact-grid">
          <div>
            <span>Readiness</span>
            <strong>{option.readinessScore}%</strong>
          </div>
          <div>
            <span>Schedule</span>
            <strong>{option.scheduleSummary}</strong>
          </div>
          <div>
            <span>Capacity</span>
            <strong>{option.capacitySummary}</strong>
          </div>
          <div>
            <span>Languages</span>
            <strong>{option.languageSummary}</strong>
          </div>
          <div>
            <span>Meeting</span>
            <strong>{option.meetingSummary}</strong>
          </div>
          <div>
            <span>Cancellation</span>
            <strong>{option.cancellationSummary}</strong>
          </div>
        </div>

        {conflictMessages.length > 0 && (
          <ValidationSummaryPanel
            title="Conflict detection"
            issues={issues(conflictMessages, 'warning')}
          />
        )}

        <div className="studio-form-grid">
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="manualSoldOutOverride"
              defaultChecked={asBoolean(releaseContent?.manualSoldOutOverride)}
            />
            <span>Manual sold-out override</span>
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
          <label className="field">
            <span>Age restriction override</span>
            <textarea
              name="ageRestrictionOverride"
              rows={3}
              defaultValue={asString(policyContent?.ageRestrictionOverride)}
            />
          </label>
          <label className="field">
            <span>Important note override</span>
            <textarea
              name="importantNoteOverride"
              rows={3}
              defaultValue={asString(policyContent?.importantNoteOverride)}
            />
          </label>
          <label className="field">
            <span>Override label</span>
            <input
              type="text"
              name="meetingOverrideLabel"
              defaultValue={asString(meetingOverride?.label)}
            />
          </label>
          <label className="field">
            <span>Override address</span>
            <input
              type="text"
              name="meetingOverrideAddress"
              defaultValue={asString(meetingOverride?.address)}
            />
          </label>
          <label className="field field-span-full">
            <span>Override instructions</span>
            <textarea
              name="meetingOverrideInstructions"
              rows={4}
              defaultValue={asString(meetingOverride?.instructions)}
            />
          </label>
          <label className="field">
            <span>Override latitude</span>
            <input
              type="number"
              step="any"
              name="meetingOverrideLat"
              defaultValue={toInputValue(meetingOverride?.lat)}
            />
          </label>
          <label className="field">
            <span>Override longitude</span>
            <input
              type="number"
              step="any"
              name="meetingOverrideLng"
              defaultValue={toInputValue(meetingOverride?.lng)}
            />
          </label>
          <label className="field field-span-full">
            <span>Override map URL</span>
            <input
              type="url"
              name="meetingOverrideMapUrl"
              defaultValue={asString(meetingOverride?.mapUrl)}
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
              name="pickupOverrideEnabled"
              defaultChecked={asBoolean(meetingOverride?.pickupOverrideEnabled)}
            />
            <span>Pickup override enabled</span>
          </label>
        </div>
        <PublishReadinessPanel
          score={option.readinessScore}
          blockers={conflictMessages.length}
          warnings={Math.max(0, 3 - Math.min(3, conflictMessages.length))}
          draftState={option.state}
          lastUpdated={option.updatedLabel}
          hint={option.nextAction}
          actions={
            drawerMode ? null : (
              <Link href={`/tours/${tourId}`} className="control-secondary-link">
                Back to Tour Studio
              </Link>
            )
          }
        />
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
