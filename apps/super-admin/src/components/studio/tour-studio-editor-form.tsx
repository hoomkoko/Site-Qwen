'use client';

import { useActionState } from 'react';
import Link from 'next/link';

import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
} from '@/app/(protected)/catalog/actions';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = {
  status: 'idle',
  message: '',
};

export function TourStudioEditorForm({ studio }: { studio: SuperAdminTourStudio }) {
  const isCreate = !studio.tour.id;
  const [state, formAction] = useActionState(
    isCreate ? createTourStudioAction : updateTourStudioAction,
    initialState
  );

  return (
    <form action={formAction} className="studio-form">
      {!isCreate ? <input type="hidden" name="tourId" value={studio.tour.id} /> : null}

      <div className="panel-head">
        <div>
          <span className="panel-kicker">Edit</span>
          <h2>{isCreate ? 'Create a new tour draft' : 'Tour authoring controls'}</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <label className="field">
          <span>Public title</span>
          <input type="text" name="title" defaultValue={studio.tour.title} required />
        </label>

        <label className="field">
          <span>Subtitle</span>
          <input type="text" name="subtitle" defaultValue={studio.subtitle ?? ''} />
        </label>

        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={studio.status}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>

        <label className="field">
          <span>Pricing type</span>
          <input type="text" name="pricingType" defaultValue={studio.pricingType ?? 'PER_PERSON'} />
        </label>

        <label className="field">
          <span>Base price</span>
          <input type="number" step="0.01" min="0" name="price" defaultValue={studio.price} />
        </label>

        <label className="field">
          <span>Adult price</span>
          <input
            type="number"
            step="0.01"
            min="0"
            name="adultPrice"
            defaultValue={studio.adultPrice ?? ''}
          />
        </label>

        <label className="field">
          <span>Child price</span>
          <input
            type="number"
            step="0.01"
            min="0"
            name="childPrice"
            defaultValue={studio.childPrice ?? ''}
          />
        </label>

        <label className="field">
          <span>Duration label</span>
          <input type="text" name="durationText" defaultValue={studio.durationText ?? ''} />
        </label>

        <label className="field field-span-full">
          <span>Hero media URL</span>
          <input type="text" name="mainImage" defaultValue={studio.heroImage ?? ''} />
        </label>

        <label className="field field-span-full">
          <span>Description</span>
          <textarea name="description" rows={5} defaultValue={studio.description ?? ''} />
        </label>

        <label className="field field-span-full">
          <span>Highlights</span>
          <textarea
            name="highlights"
            rows={4}
            defaultValue={studio.tour.highlights.join('\n')}
            placeholder="One highlight per line"
          />
        </label>

        <label className="field">
          <span>Inclusions</span>
          <textarea
            name="includes"
            rows={5}
            defaultValue={studio.includes.join('\n')}
            placeholder="One inclusion per line"
          />
        </label>

        <label className="field">
          <span>Exclusions</span>
          <textarea
            name="excludes"
            rows={5}
            defaultValue={studio.excludes.join('\n')}
            placeholder="One exclusion per line"
          />
        </label>

        <label className="field field-span-full">
          <span>Important info</span>
          <textarea
            name="importantInfo"
            rows={5}
            defaultValue={studio.importantInfo.join('\n')}
            placeholder="One important-info line per row"
          />
        </label>
      </div>

      <label className="studio-checkbox">
        <input type="checkbox" name="isFeatured" defaultChecked={studio.isFeatured} />
        <span>Mark this tour as featured for discovery and merchandising surfaces.</span>
      </label>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>{isCreate ? 'Start the draft safely' : 'Keep the release package safe'}</strong>
          <span>
            {isCreate
              ? 'The first save creates the tour draft and unlocks deeper studio workflows.'
              : 'Save to the shared gateway, then continue through preview, QA, and release.'}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          {!isCreate ? (
            <Link
              href={`/catalog/tours/${studio.tour.id}/preview`}
              className="control-secondary-link"
            >
              Open preview
            </Link>
          ) : null}
          <Link href="/governance/releases" className="control-secondary-link">
            Release workspace
          </Link>
          <StudioSubmitButton
            idleLabel={isCreate ? 'Create tour draft' : 'Save tour changes'}
            pendingLabel={isCreate ? 'Creating draft...' : 'Saving tour...'}
          />
        </div>
      </div>
    </form>
  );
}
