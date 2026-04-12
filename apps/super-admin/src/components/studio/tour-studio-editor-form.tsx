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

function formatDateInputValue(value: string | null) {
  if (!value) {
    return '';
  }

  return value.slice(0, 10);
}

export function TourStudioEditorForm({
  studio,
  categories,
  locations,
}: {
  studio: SuperAdminTourStudio;
  categories: Array<{ id: string; name: string }>;
  locations: Array<{ id: string; name: string; country: string | null }>;
}) {
  const isCreate = !studio.tour.id;
  const [state, formAction] = useActionState(
    isCreate ? createTourStudioAction : updateTourStudioAction,
    initialState
  );

  return (
    <form action={formAction} className="studio-form">
      {!isCreate ? <input type="hidden" name="tourId" value={studio.tour.id} /> : null}

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Edit</span>
            <h2>{isCreate ? 'Create a new tour draft' : 'Tour authoring controls'}</h2>
          </div>
        </div>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Public title</span>
            <input type="text" name="title" defaultValue={studio.tour.title} required />
          </label>

          <label className="field">
            <span>Slug</span>
            <input type="text" name="slug" defaultValue={studio.slug ?? ''} />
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
            <input
              type="text"
              name="pricingType"
              defaultValue={studio.pricingType ?? 'PER_PERSON'}
            />
          </label>

          <label className="field">
            <span>Category</span>
            <select name="categoryId" defaultValue={studio.categoryId ?? ''}>
              <option value="">No category selected</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Location</span>
            <select name="locationId" defaultValue={studio.locationId ?? ''}>
              <option value="">No location selected</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                  {location.country ? ` · ${location.country}` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Duration label</span>
            <input type="text" name="durationText" defaultValue={studio.durationText ?? ''} />
          </label>

          <label className="field">
            <span>Duration hours</span>
            <input
              type="number"
              step="0.25"
              min="0"
              name="durationHours"
              defaultValue={studio.durationHours ?? ''}
            />
          </label>

          <label className="field">
            <span>Currency</span>
            <input type="text" name="currency" defaultValue={studio.currency ?? 'TRY'} />
          </label>

          <label className="field">
            <span>Capacity</span>
            <input
              type="number"
              step="1"
              min="1"
              name="capacity"
              defaultValue={studio.capacity ?? 20}
            />
          </label>

          <label className="field">
            <span>Start date</span>
            <input
              type="date"
              name="startDate"
              defaultValue={formatDateInputValue(studio.startDate)}
            />
          </label>

          <label className="field">
            <span>End date</span>
            <input type="date" name="endDate" defaultValue={formatDateInputValue(studio.endDate)} />
          </label>
        </div>
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Pricing & Merchandising</span>
            <h2>Commercial posture and premium signals</h2>
          </div>
        </div>

        <div className="studio-form-grid">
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
            <span>Infant price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="infantPrice"
              defaultValue={studio.infantPrice ?? ''}
            />
          </label>

          <label className="field">
            <span>Adult discount %</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              name="adultDiscount"
              defaultValue={studio.adultDiscount ?? ''}
            />
          </label>

          <label className="field">
            <span>Child discount %</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              name="childDiscount"
              defaultValue={studio.childDiscount ?? ''}
            />
          </label>

          <label className="field">
            <span>Infant discount %</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              name="infantDiscount"
              defaultValue={studio.infantDiscount ?? ''}
            />
          </label>

          <label className="field">
            <span>Base discount %</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              name="basePriceDiscount"
              defaultValue={studio.basePriceDiscount ?? ''}
            />
          </label>

          <label className="field">
            <span>OTA price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="otaPrice"
              defaultValue={studio.otaPrice ?? ''}
            />
          </label>

          <label className="field">
            <span>Combo discount %</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              name="comboDiscount"
              defaultValue={studio.comboDiscount ?? ''}
            />
          </label>

          <label className="field">
            <span>Badge</span>
            <input type="text" name="badge" defaultValue={studio.badge ?? ''} />
          </label>

          <label className="field">
            <span>Custom tag</span>
            <input type="text" name="customTag" defaultValue={studio.customTag ?? ''} />
          </label>

          <label className="field field-span-full">
            <span>Package tour IDs</span>
            <textarea
              name="packageTourIds"
              rows={3}
              defaultValue={studio.packageTourIds.join('\n')}
              placeholder="One related tour id per line"
            />
          </label>
        </div>

        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input type="checkbox" name="isFeatured" defaultChecked={studio.isFeatured} />
            <span>Feature this tour for discovery, homepage, and merchandising surfaces.</span>
          </label>
          <label className="studio-checkbox">
            <input type="checkbox" name="isGroupPackage" defaultChecked={studio.isGroupPackage} />
            <span>Mark this as a group or combo-oriented package for pricing logic.</span>
          </label>
          <label className="studio-checkbox">
            <input
              type="checkbox"
              checked={studio.options.some((option) => option.isDefault)}
              readOnly
            />
            <span>Option architecture already has a default sellable variant.</span>
          </label>
        </div>
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Media</span>
            <h2>Hero, gallery, and motion assets</h2>
          </div>
        </div>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Hero media URL</span>
            <input type="text" name="mainImage" defaultValue={studio.heroImage ?? ''} />
          </label>

          <label className="field field-span-full">
            <span>Gallery URLs</span>
            <textarea
              name="gallery"
              rows={5}
              defaultValue={studio.gallery.join('\n')}
              placeholder="One gallery asset URL per line"
            />
          </label>

          <label className="field field-span-full">
            <span>Side image URLs</span>
            <textarea
              name="sideImages"
              rows={4}
              defaultValue={studio.sideImages.join('\n')}
              placeholder="One supporting image URL per line"
            />
          </label>

          <label className="field">
            <span>Video URL</span>
            <input type="text" name="videoUrl" defaultValue={studio.videoUrl ?? ''} />
          </label>

          <label className="field">
            <span>Vertical video URL</span>
            <input type="text" name="verticalVideo" defaultValue={studio.verticalVideo ?? ''} />
          </label>
        </div>
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Public Content</span>
            <h2>Summary, policies, and trust-building copy</h2>
          </div>
        </div>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Description</span>
            <textarea name="description" rows={6} defaultValue={studio.description ?? ''} />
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
      </section>

      <section className="field-group">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Structured Workflow Data</span>
            <h2>Advanced JSON for itinerary, pickup, and QA-sensitive sections</h2>
          </div>
        </div>

        <p className="field-hint">
          These fields map directly to the draft/version payload in the shared admin gateway. Leave
          them blank to preserve the current structured data.
        </p>

        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Itinerary JSON</span>
            <textarea
              name="itinerary"
              rows={8}
              defaultValue={formatJsonEditorValue(studio.itinerary)}
              placeholder='[{"title":"Stop 1","description":"What happens here"}]'
            />
          </label>

          <label className="field field-span-full">
            <span>Meeting & pickup JSON</span>
            <textarea
              name="meetingInfo"
              rows={8}
              defaultValue={formatJsonEditorValue(studio.meetingInfo)}
              placeholder='{"meetingType":"MEET","meetingPoints":[{"label":"Pier","address":"..." }]}'
            />
          </label>

          <label className="field field-span-full">
            <span>Guide info JSON</span>
            <textarea
              name="guideInfo"
              rows={6}
              defaultValue={formatJsonEditorValue(studio.guideInfo)}
              placeholder='{"supportedLangs":[{"language":"English"}]}'
            />
          </label>

          <label className="field field-span-full">
            <span>Booking questions JSON</span>
            <textarea
              name="bookingQuestions"
              rows={6}
              defaultValue={formatJsonEditorValue(studio.bookingQuestions)}
              placeholder='[{"id":"passport_name","label":"Passport name","required":true}]'
            />
          </label>

          <label className="field field-span-full">
            <span>Add-ons JSON</span>
            <textarea
              name="addons"
              rows={6}
              defaultValue={formatJsonEditorValue(studio.addons)}
              placeholder='[{"id":"hotel-transfer","title":"Hotel transfer","price":40}]'
            />
          </label>

          <label className="field field-span-full">
            <span>Tour content JSON</span>
            <textarea
              name="tourContent"
              rows={8}
              defaultValue={formatJsonEditorValue(studio.tourContent)}
              placeholder='{"important":{"whatToBring":["Passport"]},"faq":[{"question":"...","answer":"..."}]}'
            />
          </label>

          <label className="field field-span-full">
            <span>Duration params JSON</span>
            <textarea
              name="durationParams"
              rows={4}
              defaultValue={formatJsonEditorValue(studio.durationParams)}
              placeholder='{"unit":"minute","value":45}'
            />
          </label>
        </div>
      </section>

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
