'use client';

import Link from 'next/link';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/catalog/actions';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  PublishReadinessPanel,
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
import {
  BlackoutDateRangeList,
  type BlackoutDateRange,
} from '@/components/workspace/blackout-date-range-list';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = { status: 'idle', message: '' };

// ─── Data helpers ─────────────────────────────────────────────────────────────

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function asBoolean(value: unknown) {
  return value === true;
}

function toInputValue(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

function joinLines(values: string[]) {
  return values.join('\n');
}

function joinTokenLines(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .join('\n')
    : '';
}

// ─── Serializers for InlineRepeaterTable initial values ───────────────────────

function joinPricingTierLines(value: TourStudioOptionCard['pricingTiers']) {
  return value
    .map((tier) => {
      const record = asRecord(tier);
      if (!record) return '';
      return [
        asString(record.label),
        String(record.amount ?? '').trim(),
        asString(record.kind),
        asString(record.description),
      ]
        .filter((part, index) => index < 3 || part.length > 0)
        .join(' | ');
    })
    .filter(Boolean)
    .join('\n');
}

function joinScheduleWindowLines(value: unknown) {
  return asRecordArray(value)
    .map((window) =>
      [
        asString(window.label),
        asString(window.startTime),
        asString(window.endTime),
        joinTokenLines(window.daysOfWeek).replaceAll('\n', ', '),
        asString(window.note),
      ]
        .filter((part, index) => index < 4 || part.length > 0)
        .join(' | ')
    )
    .filter(Boolean)
    .join('\n');
}

function joinBlackoutLines(value: unknown) {
  return asRecordArray(value)
    .map((blackout) =>
      [
        asString(blackout.startDate),
        asString(blackout.endDate),
        asString(blackout.reason),
        asString(blackout.scope),
      ]
        .filter((part, index) => index < 2 || part.length > 0)
        .join(' | ')
    )
    .filter(Boolean)
    .join('\n');
}

function joinCapacityOverrideLines(value: unknown) {
  return asRecordArray(value)
    .map((override) =>
      [asString(override.slot), toInputValue(override.capacity), asString(override.note)]
        .filter((part, index) => index < 2 || part.length > 0)
        .join(' | ')
    )
    .filter(Boolean)
    .join('\n');
}

function joinAddonLines(value: unknown) {
  return asRecordArray(value)
    .map((addon) =>
      [
        asString(addon.label),
        toInputValue(addon.amount),
        asString(addon.pricingMode),
        asString(addon.description),
      ]
        .filter((part, index) => index < 3 || part.length > 0)
        .join(' | ')
    )
    .filter(Boolean)
    .join('\n');
}

function joinQuestionLines(value: unknown, mode: 'required' | 'conditional') {
  return asRecordArray(value)
    .map((question) => {
      const questionLabel = asString(question.question);
      if (!questionLabel) return '';
      if (mode === 'required') {
        return [questionLabel, asString(question.hint)]
          .filter((part, index) => index === 0 || part.length > 0)
          .join(' | ');
      }
      return [questionLabel, asString(question.condition)]
        .filter((part, index) => index === 0 || part.length > 0)
        .join(' | ');
    })
    .filter(Boolean)
    .join('\n');
}

function issues(messages: string[], severity: 'blocker' | 'warning') {
  return messages.map((message, index) => ({ id: `${severity}-${index}`, message, severity }));
}

// ─── Column definitions for InlineRepeaterTable ───────────────────────────────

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
  { key: 'startDate', label: 'Start date', type: 'date', width: '148px' },
  { key: 'endDate', label: 'End date', type: 'date', width: '148px' },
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
  { key: 'slot', label: 'Time slot', type: 'time', width: '120px' },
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

// ─── Section definitions ──────────────────────────────────────────────────────

const sections = [
  ['identity', 'Identity'],
  ['availability', 'Availability'],
  ['pricing', 'Pricing'],
  ['policies', 'Policies'],
  ['guest', 'Guest & Languages'],
  ['commercial', 'Commercial'],
  ['publish', 'Publish'],
] as const;

// ─── Guarded back link ────────────────────────────────────────────────────────

function GuardedBackLink({
  href,
  isDirty,
  children,
}: {
  href: string;
  isDirty: boolean;
  children: React.ReactNode;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isDirty && !window.confirm('You have unsaved changes. Leave without saving?')) {
      e.preventDefault();
    }
  };
  return (
    <Link href={href} className="studio-back-link" onClick={handleClick}>
      {children}
    </Link>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function OptionStudioEditorForm({
  tourId,
  option,
}: {
  tourId: string;
  option: TourStudioOptionCard;
}) {
  const isCreate = !option.id;
  const [state, formAction] = useActionState(
    isCreate ? createOptionStudioAction : updateOptionStudioAction,
    initialState
  );
  const [activeSection, setActiveSection] = useState<(typeof sections)[number][0]>('identity');
  const [isDirty, setIsDirty] = useState(false);
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const formRef = useRef<HTMLFormElement>(null);

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const toast = useToast();
  const prevStatus = useRef<string>('idle');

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

  // Dynamic structured field state
  const [pricingTierRows, setPricingTierRows] = useState<RowData[]>(() =>
    toPricingTierRows(option.pricingTiers)
  );
  const [addonRows, setAddonRows] = useState<RowData[]>(() =>
    toAddonRows(addonsAndQuestions?.addons)
  );
  const [requiredQuestionRows, setRequiredQuestionRows] = useState<RowData[]>(() =>
    toRequiredQuestionRows(addonsAndQuestions?.requiredQuestions)
  );
  const [conditionalQuestionRows, setConditionalQuestionRows] = useState<RowData[]>(() =>
    toConditionalQuestionRows(addonsAndQuestions?.conditionalQuestions)
  );
  const [operatingWindows, setOperatingWindows] = useState<OperatingWindow[]>(() =>
    toOperatingWindows(scheduleRules?.operatingWindows)
  );
  const [blackoutRanges, setBlackoutRanges] = useState<BlackoutDateRange[]>(() =>
    toBlackoutRanges(scheduleRules?.blackoutDates)
  );

  const sectionStatus = useMemo(
    () => ({
      identity: option.title.trim().length ? 'ready' : 'blocked',
      availability: option.scheduleSummary.toLowerCase().includes('missing') ? 'watch' : 'ready',
      pricing: option.price > 0 ? 'ready' : 'blocked',
      policies: 'ready' as const,
      guest: option.languages.length ? 'ready' : 'watch',
      commercial: option.summaryBullets.length >= 2 ? 'ready' : 'watch',
      publish: option.readinessScore >= 85 ? 'ready' : 'watch',
    }),
    [option]
  );

  const conflictMessages = [
    ...(option.isDefault ? [] : ['No default option flag is set for this record.']),
    ...(option.languages.length ? [] : ['Language coverage is empty.']),
    ...(option.timeSlots.length ? [] : ['Time-slot posture is missing.']),
    ...(option.price > 0 ? [] : ['Price must be greater than zero.']),
  ];

  // "What's left" checklist items for Publish section
  const checklistItems = [
    {
      id: 'identity',
      label: 'Identity',
      done: sectionStatus.identity === 'ready',
      detail: option.title || 'Title missing',
      section: 'identity' as const,
    },
    {
      id: 'availability',
      label: 'Availability',
      done: sectionStatus.availability === 'ready',
      detail: option.scheduleSummary,
      section: 'availability' as const,
    },
    {
      id: 'pricing',
      label: 'Pricing',
      done: sectionStatus.pricing === 'ready',
      detail: option.price > 0 ? `From $${option.price}` : 'Price not set',
      section: 'pricing' as const,
    },
    {
      id: 'guest',
      label: 'Languages',
      done: sectionStatus.guest === 'ready',
      detail: option.languages.length
        ? option.languages.slice(0, 3).join(', ')
        : 'No languages set',
      section: 'guest' as const,
    },
    {
      id: 'commercial',
      label: 'Summary bullets',
      done: sectionStatus.commercial === 'ready',
      detail:
        option.summaryBullets.length >= 2
          ? `${option.summaryBullets.length} bullets`
          : `${option.summaryBullets.length}/2 required`,
      section: 'commercial' as const,
    },
  ];

  return (
    <form action={formAction} className="studio-form studio-guided-form" onChange={markDirty}>
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Option Studio</span>
          <h2>{isCreate ? 'Create sellable option' : 'Structured option authoring'}</h2>
          <p className="field-hint">
            Drive sellability with strict availability, pricing, and policy posture.
          </p>
          {/* P1-02: Back link lives in header, away from sticky save bar */}
          <GuardedBackLink href={`/catalog/tours/${tourId}`} isDirty={isDirty}>
            ← Back to tour
          </GuardedBackLink>
        </div>
        <StatusBadge tone={option.state}>{option.state}</StatusBadge>
      </header>

      <nav className="studio-section-nav-inline" aria-label="Option sections">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#option-${id}`}
            className="studio-section-nav-link"
            data-active={activeSection === id ? 'true' : 'false'}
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

      {/* ── Identity ──────────────────────────────────────────────────────────── */}
      <section
        id="option-identity"
        className="studio-guided-section"
        hidden={activeSection !== 'identity'}
        aria-hidden={activeSection !== 'identity'}
      >
        <div className="studio-guided-section-head">
          <h3>Identity</h3>
          <StatusBadge tone={sectionStatus.identity}>{sectionStatus.identity}</StatusBadge>
        </div>
        <p>Control option naming, hierarchy, and default/popular posture.</p>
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
            <span>Public title</span>
            <input type="text" name="title" defaultValue={option.title} required />
          </label>
          <label className="field">
            <span>Option type</span>
            <input
              type="text"
              name="optionType"
              defaultValue={asString(identityContent?.optionType)}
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

      {/* ── Availability ────────────────────────────────────────────────────── */}
      <section
        id="option-availability"
        className="studio-guided-section"
        hidden={activeSection !== 'availability'}
        aria-hidden={activeSection !== 'availability'}
      >
        <div className="studio-guided-section-head">
          <h3>Availability</h3>
          <StatusBadge tone={sectionStatus.availability}>{sectionStatus.availability}</StatusBadge>
        </div>
        <p>Define recurrence, operating windows, blackout dates, and capacity controls.</p>
        <div className="studio-form-grid">
          {/* P2-07: Timezone → structured select */}
          <TimezoneSelect
            name="scheduleTimezone"
            label="Schedule timezone"
            defaultValue={asString(scheduleRules?.timezone)}
            onChange={markDirty}
          />
          <label className="field">
            <span>Recurrence frequency</span>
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
            <span>Recurrence interval</span>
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
            <span>Recurrence start</span>
            <input
              type="date"
              name="recurrenceStartDate"
              defaultValue={asString(recurrence?.startDate)}
            />
          </label>
          <label className="field">
            <span>Recurrence end</span>
            <input
              type="date"
              name="recurrenceEndDate"
              defaultValue={asString(recurrence?.endDate)}
            />
          </label>
        </div>

        {/* P2-06: Days-of-week → visual checkbox grid */}
        <DayOfWeekSelector
          name="recurrenceDaysOfWeek"
          label="Recurring days"
          defaultValue={
            Array.isArray(recurrence?.daysOfWeek)
              ? (recurrence.daysOfWeek as string[]).join(', ')
              : asString(recurrence?.daysOfWeek)
          }
          hint="Select which days this option runs."
          onChange={markDirty}
        />

        {/* P1-04: Operating windows → OperatingWindowBuilder */}
        <OperatingWindowBuilder
          name="operatingWindows"
          defaultValue={joinScheduleWindowLines(scheduleRules?.operatingWindows)}
          onChange={markDirty}
        />

        {/* P1-05: Blackout dates → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="blackoutDates"
          label="Blackout dates"
          columns={blackoutColumns}
          defaultValue={joinBlackoutLines(scheduleRules?.blackoutDates)}
          addLabel="Add blackout period"
          emptyMessage="No blackout dates configured."
          hint="Block dates when this option is unavailable."
          onChange={markDirty}
        />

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

        {/* Slot overrides → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="slotOverrides"
          label="Slot overrides"
          columns={slotOverrideColumns}
          defaultValue={joinCapacityOverrideLines(capacityRules?.slotOverrides)}
          addLabel="Add slot override"
          emptyMessage="No slot overrides configured."
          hint="Override capacity for specific time slots."
          onChange={markDirty}
        />
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────────────── */}
      <section
        id="option-pricing"
        className="studio-guided-section"
        hidden={activeSection !== 'pricing'}
        aria-hidden={activeSection !== 'pricing'}
      >
        <div className="studio-guided-section-head">
          <h3>Pricing</h3>
          <StatusBadge tone={sectionStatus.pricing}>{sectionStatus.pricing}</StatusBadge>
        </div>
        <p>Set base prices, pricing tiers, and channel overrides.</p>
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
          <label className="field">
            <span>Meeting point note</span>
            <input type="text" name="meetingPoint" defaultValue={option.meetingPoint ?? ''} />
          </label>
          <label className="field field-span-full">
            <span>Channel pricing override</span>
            <textarea
              name="channelPricingOverride"
              rows={3}
              defaultValue={asString(pricingContent?.channelPricingOverride)}
            />
          </label>
        </div>

        {/* P1-03: Pricing tiers → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="pricingTiers"
          label="Pricing tiers"
          columns={pricingTierColumns}
          defaultValue={joinPricingTierLines(option.pricingTiers)}
          addLabel="Add pricing tier"
          emptyMessage="No pricing tiers configured."
          hint="Adult / Child / Group tiers define who pays what. At least one tier is recommended."
          onChange={markDirty}
        />
      </section>

      {/* ── Policies (P2-13: split from Pricing) ─────────────────────────────── */}
      <section
        id="option-policies"
        className="studio-guided-section"
        hidden={activeSection !== 'policies'}
        aria-hidden={activeSection !== 'policies'}
      >
        <div className="studio-guided-section-head">
          <h3>Policies</h3>
          <StatusBadge tone={sectionStatus.policies}>{sectionStatus.policies}</StatusBadge>
        </div>
        <p>
          Override cancellation, refund, and guest policies for this option. Leave fields empty to
          inherit tour-level defaults.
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

      {/* ── Guest & Languages ────────────────────────────────────────────────── */}
      <section
        id="option-guest"
        className="studio-guided-section"
        hidden={activeSection !== 'guest'}
        aria-hidden={activeSection !== 'guest'}
      >
        <div className="studio-guided-section-head">
          <h3>Guest &amp; languages</h3>
          <StatusBadge tone={sectionStatus.guest}>{sectionStatus.guest}</StatusBadge>
        </div>
        <p>Define language coverage, time slots, and booking questions.</p>
        <div className="studio-form-grid">
          <div className="field-span-full">
            <LanguageMultiSelect
              name="languages"
              label="Languages"
              defaultValue={joinLines(option.languages)}
              hint="Languages in which this option is offered."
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
            <span>Channel visibility languages</span>
            <textarea
              name="channelVisibilityLanguages"
              rows={3}
              defaultValue={joinTokenLines(languageGuide?.channelVisibilityLanguages)}
            />
          </label>
        </div>

        {/* P2-08: Time slots → TimeSlotList */}
        <TimeSlotList
          name="timeSlots"
          label="Time slots"
          defaultValue={joinLines(option.timeSlots)}
          hint="Add departure times. Cross-check against operating windows."
          onChange={markDirty}
        />

        {/* P1-06: Required questions → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="requiredQuestions"
          label="Required questions"
          columns={requiredQuestionColumns}
          defaultValue={joinQuestionLines(addonsAndQuestions?.requiredQuestions, 'required')}
          addLabel="Add required question"
          emptyMessage="No required questions configured."
          hint="Questions every guest must answer at checkout."
          onChange={markDirty}
        />

        {/* P1-06: Conditional questions → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="conditionalQuestions"
          label="Conditional questions"
          columns={conditionalQuestionColumns}
          defaultValue={joinQuestionLines(addonsAndQuestions?.conditionalQuestions, 'conditional')}
          addLabel="Add conditional question"
          emptyMessage="No conditional questions configured."
          hint="Questions shown only when a specific condition is met."
          onChange={markDirty}
        />
      </section>

      {/* ── Commercial notes ─────────────────────────────────────────────────── */}
      <section
        id="option-commercial"
        className="studio-guided-section"
        hidden={activeSection !== 'commercial'}
        aria-hidden={activeSection !== 'commercial'}
      >
        <div className="studio-guided-section-head">
          <h3>Commercial</h3>
          <StatusBadge tone={sectionStatus.commercial}>{sectionStatus.commercial}</StatusBadge>
        </div>
        <p>Keep customer-facing summary, add-on posture, and differentiation clear.</p>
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
            <span>Differences from base tour</span>
            <textarea
              name="differenceFromBase"
              rows={3}
              defaultValue={asString(sellableSummary?.differenceFromBase)}
            />
          </label>
          <label className="field field-span-full">
            <span>Availability note</span>
            <textarea
              name="availabilityNote"
              rows={3}
              defaultValue={option.availabilityNote ?? ''}
            />
          </label>
          <label className="field">
            <span>CTA copy</span>
            <input
              type="text"
              name="ctaCopy"
              defaultValue={asString(addonsAndQuestions?.ctaCopy)}
            />
          </label>
        </div>

        {/* P1-06: Option add-ons → InlineRepeaterTable */}
        <InlineRepeaterTable
          name="optionAddons"
          label="Add-ons"
          columns={optionAddonColumns}
          defaultValue={joinAddonLines(addonsAndQuestions?.addons)}
          addLabel="Add add-on"
          emptyMessage="No add-ons configured."
          hint="Optional extras customers can purchase at booking."
          onChange={markDirty}
        />
      </section>

      {/* ── Publish ─────────────────────────────────────────────────────────── */}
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

        {/* P2-09: "What's left" checklist */}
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
            <Link
              href={`/catalog/options/${option.id}?tour=${tourId}`}
              className="control-secondary-link"
            >
              Open dedicated editor
            </Link>
          }
        />
      </section>

      {/* P1-02: Sticky bar contains ONLY the save action — back link is in the header */}
      <div className="sticky-action-bar sticky-action-bar-save-only">
        <div>
          <strong>{isCreate ? 'Create option draft' : 'Save option changes'}</strong>
          <span>
            Readiness: {option.readinessScore}% | Default: {option.isDefault ? 'yes' : 'no'} |
            Popular: {option.isPopular ? 'yes' : 'no'}
          </span>
          {isDirty && <span className="sticky-unsaved-indicator">Unsaved changes</span>}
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
