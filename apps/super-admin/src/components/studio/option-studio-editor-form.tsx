'use client';

import Link from 'next/link';
import { useActionState, useMemo, useRef, useState } from 'react';

import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  PublishReadinessPanel,
  ValidationSummaryPanel,
} from '@/components/workspace/control-plane-primitives';
import {
  BlackoutDateRangeList,
  type BlackoutDateRange,
} from '@/components/workspace/blackout-date-range-list';
import type { ColumnDef, RowData } from '@/components/workspace/inline-repeater-table';
import { InlineRepeaterTable } from '@/components/workspace/inline-repeater-table';
import {
  OperatingWindowBuilder,
  type OperatingWindow,
} from '@/components/workspace/operating-window-builder';
import {
  SectionCollapseShell,
  type SectionStatus,
} from '@/components/workspace/section-collapse-shell';
import { LanguageMultiSelect } from '@/components/workspace/language-multi-select';
import { TimezoneSelect } from '@/components/workspace/timezone-select';
import { TimeSlotList } from '@/components/workspace/time-slot-list';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = { status: 'idle', message: '' };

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

const sections = [
  ['identity', 'Identity'],
  ['availability', 'Availability Posture'],
  ['pricing', 'Pricing Posture'],
  ['guest', 'Guest / Language / Time'],
  ['commercial', 'Commercial Notes'],
  ['validation', 'Validation / Readiness'],
  ['publish', 'Preview / Publish'],
] as const;

// ── Column definitions for InlineRepeaterTable ────────────────────────────────

const PRICING_TIER_COLS: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', placeholder: 'e.g. Adult' },
  { key: 'amount', label: 'Amount', type: 'number', min: 0, step: 0.01, width: '100px' },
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
  { key: 'description', label: 'Description', type: 'text', placeholder: 'Optional' },
];

const ADDON_COLS: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', required: true, placeholder: 'Add-on name' },
  { key: 'amount', label: 'Price', type: 'number', min: 0, step: 0.01, width: '90px' },
  {
    key: 'pricingMode',
    label: 'Mode',
    type: 'select',
    options: [
      { value: 'per-person', label: 'Per person' },
      { value: 'one-time', label: 'One-time' },
    ],
    width: '110px',
  },
  { key: 'description', label: 'Description', type: 'text', placeholder: 'Optional' },
];

const REQUIRED_QUESTION_COLS: ColumnDef[] = [
  { key: 'question', label: 'Question', type: 'text', required: true },
  { key: 'hint', label: 'Hint', type: 'text', placeholder: 'Optional helper text' },
];

const CONDITIONAL_QUESTION_COLS: ColumnDef[] = [
  { key: 'question', label: 'Question', type: 'text', required: true },
  { key: 'condition', label: 'Condition', type: 'text', placeholder: 'e.g. when private=true' },
];

// ── Data normalizers ──────────────────────────────────────────────────────────

function toPricingTierRows(value: TourStudioOptionCard['pricingTiers']): RowData[] {
  return value.map((tier) => {
    const r = asRecord(tier) ?? {};
    return {
      label: asString(r.label),
      amount: r.amount !== undefined && r.amount !== null ? Number(r.amount) : '',
      kind: asString(r.kind),
      description: asString(r.description),
    };
  });
}

function toAddonRows(value: unknown): RowData[] {
  return asRecordArray(value).map((addon) => ({
    label: asString(addon.label),
    amount: addon.amount !== undefined && addon.amount !== null ? Number(addon.amount) : '',
    pricingMode: asString(addon.pricingMode),
    description: asString(addon.description),
  }));
}

function toRequiredQuestionRows(value: unknown): RowData[] {
  return asRecordArray(value).map((q) => ({
    question: asString(q.question),
    hint: asString(q.hint),
  }));
}

function toConditionalQuestionRows(value: unknown): RowData[] {
  return asRecordArray(value).map((q) => ({
    question: asString(q.question),
    condition: asString(q.condition),
  }));
}

function toOperatingWindows(value: unknown): OperatingWindow[] {
  return asRecordArray(value).map((w) => ({
    label: asString(w.label),
    startTime: asString(w.startTime),
    endTime: asString(w.endTime),
    daysOfWeek: Array.isArray(w.daysOfWeek)
      ? (w.daysOfWeek.filter(
          (d): d is string => typeof d === 'string'
        ) as OperatingWindow['daysOfWeek'])
      : [],
    note: asString(w.note),
  }));
}

function toBlackoutRanges(value: unknown): BlackoutDateRange[] {
  return asRecordArray(value).map((b) => ({
    startDate: asString(b.startDate),
    endDate: asString(b.endDate),
    reason: asString(b.reason),
    scope: asString(b.scope) || 'this-option',
  }));
}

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
  const [timezone, setTimezone] = useState<string>(() => asString(scheduleRules?.timezone));
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(() =>
    Array.isArray(recurrence?.daysOfWeek)
      ? recurrence.daysOfWeek.filter((d): d is string => typeof d === 'string')
      : []
  );
  const [languageValues, setLanguageValues] = useState<string[]>(() => option.languages);
  const [timeSlotValues, setTimeSlotValues] = useState<string[]>(() => option.timeSlots);

  const sectionStatus = useMemo(
    () => ({
      identity: option.title.trim().length ? 'ready' : 'blocked',
      availability: option.scheduleSummary.toLowerCase().includes('missing') ? 'watch' : 'ready',
      pricing: option.price > 0 ? 'ready' : 'blocked',
      guest: option.languages.length ? 'ready' : 'watch',
      commercial: option.summaryBullets.length >= 2 ? 'ready' : 'watch',
      validation:
        option.readinessScore >= 85 ? 'ready' : option.readinessScore >= 65 ? 'watch' : 'blocked',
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

  return (
    <form
      ref={formRef}
      action={formAction}
      className="studio-form studio-guided-form"
      onChange={() => setIsDirty(true)}
      onSubmit={() => setIsDirty(false)}
    >
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Option Studio</span>
          <h2>{isCreate ? 'Create sellable option' : 'Structured option authoring'}</h2>
          <p className="field-hint">
            Drive sellability with strict availability, pricing, and policy posture.
          </p>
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

      <SectionCollapseShell
        id="option-identity"
        title="Identity"
        status={sectionStatus.identity as SectionStatus}
      >
        <p className="studio-section-desc">
          Control option naming, hierarchy, and default/popular posture.
        </p>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-availability"
        title="Availability"
        status={sectionStatus.availability as SectionStatus}
      >
        <p className="studio-section-desc">Define recurrence, blackout, and capacity controls.</p>
        <div className="studio-form-grid">
          <div className="field">
            <span className="field-label">Schedule timezone</span>
            <TimezoneSelect name="scheduleTimezone" value={timezone} onChange={setTimezone} />
          </div>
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
          <div className="field field-span-full">
            <span className="field-label">Recurring days</span>
            <input type="hidden" name="recurrenceDaysOfWeek" value={daysOfWeek.join('\n')} />
            <div className="studio-checkbox-grid">
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const).map((day) => (
                <label key={day} className="studio-checkbox">
                  <input
                    type="checkbox"
                    checked={daysOfWeek.includes(day)}
                    onChange={(e) =>
                      setDaysOfWeek(
                        e.target.checked
                          ? [...daysOfWeek, day]
                          : daysOfWeek.filter((d) => d !== day)
                      )
                    }
                  />
                  <span>{day}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="field field-span-full">
            <span className="field-label">Operating windows</span>
            <OperatingWindowBuilder
              name="operatingWindows"
              value={operatingWindows}
              onChange={(windows) => {
                setOperatingWindows(windows);
                setIsDirty(true);
              }}
            />
          </div>
          <div className="field field-span-full">
            <span className="field-label">Blackout dates</span>
            <BlackoutDateRangeList
              name="blackoutDates"
              value={blackoutRanges}
              onChange={(ranges) => {
                setBlackoutRanges(ranges);
                setIsDirty(true);
              }}
            />
          </div>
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
          <label className="field field-span-full">
            <span>Slot overrides</span>
            <textarea
              name="slotOverrides"
              rows={4}
              defaultValue={joinCapacityOverrideLines(capacityRules?.slotOverrides)}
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-pricing"
        title="Pricing"
        status={sectionStatus.pricing as SectionStatus}
      >
        <p className="studio-section-desc">
          Set base pricing, tiers, and option-specific policy controls.
        </p>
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
            <span>Meeting point note</span>
            <input type="text" name="meetingPoint" defaultValue={option.meetingPoint ?? ''} />
          </label>
          <div className="field field-span-full">
            <span className="field-label">Pricing tiers</span>
            <InlineRepeaterTable
              name="pricingTiers"
              value={pricingTierRows}
              onChange={(rows) => {
                setPricingTierRows(rows);
                setIsDirty(true);
              }}
              columns={PRICING_TIER_COLS}
              addLabel="Add tier"
              emptyMessage="No pricing tiers defined."
            />
          </div>
          <label className="field field-span-full">
            <span>Channel pricing override</span>
            <textarea
              name="channelPricingOverride"
              rows={3}
              defaultValue={asString(pricingContent?.channelPricingOverride)}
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-guest"
        title="Guest & Languages"
        status={sectionStatus.guest as SectionStatus}
      >
        <p className="studio-section-desc">
          Define language coverage, slot posture, and booking questions.
        </p>
        <div className="studio-form-grid">
          <div className="field">
            <span className="field-label">Languages</span>
            <LanguageMultiSelect
              name="languages"
              value={languageValues}
              onChange={(vals) => {
                setLanguageValues(vals);
                setIsDirty(true);
              }}
            />
          </div>
          <label className="field">
            <span>Greeting language</span>
            <input type="text" name="greetingLang" defaultValue={option.greetingLang ?? ''} />
          </label>
          <div className="field">
            <span className="field-label">Time slots</span>
            <TimeSlotList
              name="timeSlots"
              value={timeSlotValues}
              onChange={(slots) => {
                setTimeSlotValues(slots);
                setIsDirty(true);
              }}
            />
          </div>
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
          <div className="field">
            <span className="field-label">Required questions</span>
            <InlineRepeaterTable
              name="requiredQuestions"
              value={requiredQuestionRows}
              onChange={(rows) => {
                setRequiredQuestionRows(rows);
                setIsDirty(true);
              }}
              columns={REQUIRED_QUESTION_COLS}
              addLabel="Add question"
              emptyMessage="No required questions."
            />
          </div>
          <div className="field">
            <span className="field-label">Conditional questions</span>
            <InlineRepeaterTable
              name="conditionalQuestions"
              value={conditionalQuestionRows}
              onChange={(rows) => {
                setConditionalQuestionRows(rows);
                setIsDirty(true);
              }}
              columns={CONDITIONAL_QUESTION_COLS}
              addLabel="Add question"
              emptyMessage="No conditional questions."
            />
          </div>
        </div>
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-commercial"
        title="Commercial"
        status={sectionStatus.commercial as SectionStatus}
      >
        <p className="studio-section-desc">
          Keep customer-facing summary, addon posture, and differentiation clear.
        </p>
        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Summary bullets</span>
            <textarea
              name="summaryBullets"
              rows={5}
              defaultValue={joinLines(option.summaryBullets)}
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
          <div className="field field-span-full">
            <span className="field-label">Option add-ons</span>
            <InlineRepeaterTable
              name="optionAddons"
              value={addonRows}
              onChange={(rows) => {
                setAddonRows(rows);
                setIsDirty(true);
              }}
              columns={ADDON_COLS}
              addLabel="Add add-on"
              emptyMessage="No add-ons defined."
            />
          </div>
          <label className="field field-span-full">
            <span>CTA copy</span>
            <input
              type="text"
              name="ctaCopy"
              defaultValue={asString(addonsAndQuestions?.ctaCopy)}
            />
          </label>
        </div>
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-validation"
        title="Quality"
        status={sectionStatus.validation as SectionStatus}
      >
        <p className="studio-section-desc">Conflicts and readiness posture for sellability.</p>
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
        <ValidationSummaryPanel
          title="Conflict detection"
          issues={issues(conflictMessages, 'warning')}
        />
      </SectionCollapseShell>

      <SectionCollapseShell
        id="option-publish"
        title="Publish"
        status={sectionStatus.publish as SectionStatus}
      >
        <p className="studio-section-desc">
          Finalize release notes, manual overrides, and option-specific meeting/policy context.
        </p>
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
      </SectionCollapseShell>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>{isCreate ? 'Create option draft' : 'Save option changes'}</strong>
          <span>
            Readiness: {option.readinessScore}% | Default: {option.isDefault ? 'yes' : 'no'} |
            Popular: {option.isPopular ? 'yes' : 'no'}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <Link
            href={`/catalog/tours/${tourId}`}
            className="control-secondary-link"
            onClick={(e) => {
              if (!confirmDiscard()) e.preventDefault();
            }}
          >
            Back to tour
          </Link>
          <StudioSubmitButton
            idleLabel={isCreate ? 'Create option' : 'Save option changes'}
            pendingLabel={isCreate ? 'Creating option...' : 'Saving option...'}
          />
        </div>
      </div>
    </form>
  );
}
