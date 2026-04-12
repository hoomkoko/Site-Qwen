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

function formatJsonEditorValue(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return '';
  }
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

  return (
    <form action={formAction} className="studio-form">
      <input type="hidden" name="tourId" value={tourId} />
      {!isCreate ? <input type="hidden" name="optionId" value={option.id} /> : null}

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Edit</span>
            <h2>{isCreate ? 'Create sellable option' : 'Option controls'}</h2>
          </div>
        </div>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Option title</span>
            <input type="text" name="title" defaultValue={option.title} required />
          </label>

          <label className="field field-span-full">
            <span>Description</span>
            <textarea name="description" rows={4} defaultValue={option.description ?? ''} />
          </label>

          <label className="field">
            <span>Status</span>
            <input type="text" name="status" defaultValue={option.status} />
          </label>

          <label className="field">
            <span>Pricing type</span>
            <input
              type="text"
              name="pricingType"
              defaultValue={option.pricingType ?? 'PER_PERSON'}
            />
          </label>

          <label className="field">
            <span>Sort order</span>
            <input
              type="number"
              step="1"
              min="0"
              name="sortOrder"
              defaultValue={option.sortOrder}
            />
          </label>

          <label className="field">
            <span>Greeting language</span>
            <input type="text" name="greetingLang" defaultValue={option.greetingLang ?? ''} />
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
        </div>
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Pricing</span>
            <h2>Commercial controls and release posture</h2>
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
            <span>Availability note</span>
            <input
              type="text"
              name="availabilityNote"
              defaultValue={option.availabilityNote ?? ''}
            />
          </label>

          <label className="field field-span-full">
            <span>Pricing tiers JSON</span>
            <textarea
              name="pricingTiers"
              rows={6}
              defaultValue={formatJsonEditorValue(option.pricingTiers)}
              placeholder='[{"label":"Adult","amount":120,"kind":"adult"}]'
            />
          </label>
        </div>
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Schedule & Logistics</span>
            <h2>Availability, language, and meeting override</h2>
          </div>
        </div>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Meeting point</span>
            <input type="text" name="meetingPoint" defaultValue={option.meetingPoint ?? ''} />
          </label>

          <label className="field">
            <span>Languages</span>
            <textarea
              name="languages"
              rows={4}
              defaultValue={option.languages.join('\n')}
              placeholder="One language per line"
            />
          </label>

          <label className="field">
            <span>Time slots</span>
            <textarea
              name="timeSlots"
              rows={4}
              defaultValue={option.timeSlots.join('\n')}
              placeholder="One time slot per line"
            />
          </label>

          <label className="field field-span-full">
            <span>Summary bullets</span>
            <textarea
              name="summaryBullets"
              rows={4}
              defaultValue={option.summaryBullets.join('\n')}
              placeholder="One bullet per line"
            />
          </label>

          <label className="field field-span-full">
            <span>Meeting override JSON</span>
            <textarea
              name="meetingOverride"
              rows={6}
              defaultValue={formatJsonEditorValue(option.meetingOverride)}
              placeholder='{"label":"Pier check-in","address":"Karakoy","lat":41.0242,"lng":28.9744}'
            />
          </label>
        </div>
      </section>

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
