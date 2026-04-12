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
          <span>Cancellation hours</span>
          <input
            type="number"
            step="1"
            min="0"
            name="cancellationHrs"
            defaultValue={option.cancellationHrs ?? ''}
          />
        </label>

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
