'use client';

import { useActionState } from 'react';
import Link from 'next/link';

import type { TourStudioOptionCard } from '@/lib/super-admin-studio-data';
import {
  createOptionStudioAction,
  type StudioMutationState,
  updateOptionStudioAction,
} from '@/app/(protected)/catalog/actions';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = {
  status: 'idle',
  message: '',
};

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
      if (!questionLabel) {
        return '';
      }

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

  const meetingOverride = asRecord(option.meetingOverride);
  const scheduleRules = asRecord(option.scheduleRules);
  const recurrence = asRecord(scheduleRules?.recurrence);
  const capacityRules = asRecord(option.capacityRules);
  const policyOverrides = asRecord(option.policyOverrides);
  const optionContent = asRecord(option.optionContent);
  const identityContent = asRecord(optionContent?.identity);
  const sellableSummaryContent = asRecord(optionContent?.sellableSummary);
  const pricingContent = asRecord(optionContent?.pricing);
  const languageGuideContent = asRecord(optionContent?.languageGuide);
  const addonsAndQuestionsContent = asRecord(optionContent?.addonsAndQuestions);
  const releaseContent = asRecord(optionContent?.release);
  const policyContent = asRecord(optionContent?.policy);

  return (
    <form action={formAction} className="studio-form">
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}

      <div className="panel-head">
        <div>
          <span className="panel-kicker">Edit</span>
          <h2>{isCreate ? 'Create sellable option' : 'Option controls'}</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <div className="field-group field-span-full">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Identity</span>
              <h2>Core identity and merchandising posture</h2>
            </div>
          </div>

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
              <input
                type="checkbox"
                name="privateFlag"
                defaultChecked={asBoolean(identityContent?.privateFlag)}
              />
              <span>Private option</span>
            </label>
            <label className="studio-checkbox">
              <input
                type="checkbox"
                name="premiumFlag"
                defaultChecked={asBoolean(identityContent?.premiumFlag)}
              />
              <span>Premium option</span>
            </label>
          </div>
        </div>

        <div className="field-group field-span-full">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Sellable Summary</span>
              <h2>Customer-facing value story</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field field-span-full">
              <span>Summary bullets</span>
              <textarea
                name="summaryBullets"
                rows={5}
                defaultValue={joinLines(option.summaryBullets)}
                placeholder="One customer-facing bullet per line"
              />
            </label>
            <label className="field">
              <span>Who it is for</span>
              <input
                type="text"
                name="whoItIsFor"
                defaultValue={asString(sellableSummaryContent?.whoItIsFor)}
              />
            </label>
            <label className="field">
              <span>Duration override</span>
              <input
                type="text"
                name="durationOverride"
                defaultValue={asString(sellableSummaryContent?.durationOverride)}
              />
            </label>
            <label className="field">
              <span>Variant label</span>
              <input
                type="text"
                name="variantLabel"
                defaultValue={asString(sellableSummaryContent?.variantLabel)}
              />
            </label>
            <label className="field">
              <span>Badge override</span>
              <input
                type="text"
                name="merchandisingBadgeOverride"
                defaultValue={asString(sellableSummaryContent?.merchandisingBadgeOverride)}
              />
            </label>
            <label className="field field-span-full">
              <span>Differences from base tour</span>
              <textarea
                name="differenceFromBase"
                rows={3}
                defaultValue={asString(sellableSummaryContent?.differenceFromBase)}
              />
            </label>
            <label className="field field-span-full">
              <span>Availability note</span>
              <textarea
                name="availabilityNote"
                rows={3}
                defaultValue={option.availabilityNote ?? ''}
                placeholder="Communicate schedule exceptions, cutoff notes, or seasonal limits"
              />
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Pricing</span>
              <h2>Commercial settings and channel overrides</h2>
            </div>
          </div>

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
            <label className="field field-span-full">
              <span>Pricing tiers</span>
              <textarea
                name="pricingTiers"
                rows={5}
                defaultValue={joinPricingTierLines(option.pricingTiers)}
                placeholder="Label | Amount | Kind | Description"
              />
            </label>
            <label className="field field-span-full">
              <span>Channel-specific pricing override</span>
              <textarea
                name="channelPricingOverride"
                rows={3}
                defaultValue={asString(pricingContent?.channelPricingOverride)}
                placeholder="Notes for OTA/channel-specific pricing behavior"
              />
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Languages & Guide Mode</span>
              <h2>Language posture and channel visibility</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field">
              <span>Languages</span>
              <textarea
                name="languages"
                rows={4}
                defaultValue={joinLines(option.languages)}
                placeholder="One language per line"
              />
            </label>
            <label className="field">
              <span>Greeting language</span>
              <input type="text" name="greetingLang" defaultValue={option.greetingLang ?? ''} />
            </label>
            <label className="field field-span-full">
              <span>Guide mode notes</span>
              <textarea
                name="guideModeNotes"
                rows={3}
                defaultValue={asString(languageGuideContent?.guideModeNotes)}
              />
            </label>
            <label className="field field-span-full">
              <span>Channel visibility languages</span>
              <textarea
                name="channelVisibilityLanguages"
                rows={3}
                defaultValue={joinTokenLines(languageGuideContent?.channelVisibilityLanguages)}
                placeholder="One language/channel token per line"
              />
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Schedule</span>
              <h2>Recurrence and blackout controls</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field">
              <span>Schedule timezone</span>
              <input
                type="text"
                name="scheduleTimezone"
                defaultValue={asString(scheduleRules?.timezone)}
                placeholder="Europe/Istanbul"
              />
            </label>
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
              <span>Recurrence start date</span>
              <input
                type="date"
                name="recurrenceStartDate"
                defaultValue={asString(recurrence?.startDate)}
              />
            </label>
            <label className="field">
              <span>Recurrence end date</span>
              <input
                type="date"
                name="recurrenceEndDate"
                defaultValue={asString(recurrence?.endDate)}
              />
            </label>
            <label className="field field-span-full">
              <span>Recurring days</span>
              <textarea
                name="recurrenceDaysOfWeek"
                rows={3}
                defaultValue={joinTokenLines(recurrence?.daysOfWeek)}
                placeholder="MO&#10;WE&#10;FR"
              />
            </label>
            <label className="field field-span-full">
              <span>Operating windows</span>
              <textarea
                name="operatingWindows"
                rows={5}
                defaultValue={joinScheduleWindowLines(scheduleRules?.operatingWindows)}
                placeholder="Sunset boarding | 18:30 | 20:30 | MO, WE, FR | Peak sailing window"
              />
            </label>
            <label className="field field-span-full">
              <span>Blackout dates</span>
              <textarea
                name="blackoutDates"
                rows={4}
                defaultValue={joinBlackoutLines(scheduleRules?.blackoutDates)}
                placeholder="2026-07-20 | 2026-07-22 | Fleet maintenance | no-sale"
              />
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Capacity</span>
              <h2>Booking limits and slot controls</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field">
              <span>Capacity mode</span>
              <select
                name="capacityMode"
                defaultValue={asString(capacityRules?.mode) || 'inherits_tour'}
              >
                <option value="inherits_tour">Inherit tour defaults</option>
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
                placeholder="bosphorus-evening-deck"
              />
            </label>
            <label className="field field-span-full">
              <span>Slot overrides</span>
              <textarea
                name="slotOverrides"
                rows={4}
                defaultValue={joinCapacityOverrideLines(capacityRules?.slotOverrides)}
                placeholder="18:30 | 24 | Peak sailing"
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
              <span>Enable waitlist fallback</span>
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Meeting Override</span>
              <h2>Option-level logistics</h2>
            </div>
          </div>

          <div className="studio-form-grid">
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
              <span>Instructions</span>
              <textarea
                name="meetingOverrideInstructions"
                rows={4}
                defaultValue={asString(meetingOverride?.instructions)}
              />
            </label>
            <label className="field">
              <span>Latitude</span>
              <input
                type="number"
                step="any"
                name="meetingOverrideLat"
                defaultValue={toInputValue(meetingOverride?.lat)}
              />
            </label>
            <label className="field">
              <span>Longitude</span>
              <input
                type="number"
                step="any"
                name="meetingOverrideLng"
                defaultValue={toInputValue(meetingOverride?.lng)}
              />
            </label>
            <label className="field field-span-full">
              <span>Map URL</span>
              <input
                type="url"
                name="meetingOverrideMapUrl"
                defaultValue={asString(meetingOverride?.mapUrl)}
              />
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
              <input type="checkbox" name="reserveNowPay" defaultChecked={option.reserveNowPay} />
              <span>Reserve now, pay later</span>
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
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Add-ons & Questions</span>
              <h2>Booking UX controls</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field field-span-full">
              <span>Option add-ons</span>
              <textarea
                name="optionAddons"
                rows={4}
                defaultValue={joinAddonLines(addonsAndQuestionsContent?.addons)}
                placeholder="Label | Amount | per-person|one-time | Description"
              />
            </label>
            <label className="field">
              <span>Required questions</span>
              <textarea
                name="requiredQuestions"
                rows={4}
                defaultValue={joinQuestionLines(
                  addonsAndQuestionsContent?.requiredQuestions,
                  'required'
                )}
                placeholder="Question | Hint"
              />
            </label>
            <label className="field">
              <span>Conditional questions</span>
              <textarea
                name="conditionalQuestions"
                rows={4}
                defaultValue={joinQuestionLines(
                  addonsAndQuestionsContent?.conditionalQuestions,
                  'conditional'
                )}
                placeholder="Question | Condition"
              />
            </label>
            <label className="field field-span-full">
              <span>CTA copy</span>
              <input
                type="text"
                name="ctaCopy"
                defaultValue={asString(addonsAndQuestionsContent?.ctaCopy)}
              />
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Policies</span>
              <h2>Option-level override rules</h2>
            </div>
          </div>

          <div className="studio-form-grid">
            <label className="field">
              <span>Cancellation mode</span>
              <select
                name="policyCancellationMode"
                defaultValue={asString(policyOverrides?.cancellationMode) || 'inherit'}
              >
                <option value="inherit">Inherit tour policy</option>
                <option value="custom">Custom option policy</option>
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
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Preview & Release</span>
              <h2>Release guardrails and availability posture</h2>
            </div>
          </div>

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
                placeholder="Share rollout notes for QA and release reviewers"
              />
            </label>
          </div>
        </div>
      </div>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>
            {isCreate ? 'Create the first sellable draft' : 'Protect the booking surface'}
          </strong>
          <span>
            {isCreate
              ? 'The first save creates the option and opens the dedicated editor route.'
              : 'Keep pricing, schedule, and meeting details aligned before release.'}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <Link href={`/catalog/tours/${tourId}`} className="control-secondary-link">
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
