'use client';

import Link from 'next/link';
import { useActionState, useCallback, useMemo, useState } from 'react';

import {
  createTourStudioAction,
  type StudioMutationState,
} from '@/app/(protected)/catalog/actions';
import { StudioSubmitButton } from '@/components/studio/studio-submit-button';
import { GoogleMapsPicker } from '@/components/workspace/google-maps-picker';
import {
  MediaPickerField,
  MediaPickerMultiField,
  type MediaPickerAsset,
} from '@/components/workspace/media-picker-field';
import { type TourEditorReferenceData } from '@/lib/super-admin-studio-data';

interface WizardState {
  title: string;
  subtitle: string;
  description: string;
  durationText: string;
  categoryId: string;
  destinationId: string;
  locationId: string;
  mainImage: string;
  galleryUrls: string[];
  optionTitle: string;
  optionPrice: string;
  optionLanguage: string;
  optionTimeSlot: string;
  pricingType: 'PER_PERSON' | 'PER_GROUP' | 'PER_HOUR';
  adultPrice: string;
  childPrice: string;
  infantPrice: string;
  currency: string;
  meetingAddress: string;
  meetingInstructions: string;
  meetingLat: string;
  meetingLng: string;
  arrivalGuidance: string;
}

const IDLE_STATE: StudioMutationState = { status: 'idle', message: '' };

const WIZARD_STEPS = [
  { id: 1, label: 'Basic info' },
  { id: 2, label: 'Category / destination' },
  { id: 3, label: 'Images' },
  { id: 4, label: 'First option' },
  { id: 5, label: 'Meeting point' },
  { id: 6, label: 'Review and create' },
] as const;

function buildInitialState(references: TourEditorReferenceData): WizardState {
  return {
    title: '',
    subtitle: '',
    description: '',
    durationText: '',
    categoryId: references.categories[0]?.id ?? '',
    destinationId: references.destinations[0]?.id ?? '',
    locationId: references.locations[0]?.id ?? '',
    mainImage: '',
    galleryUrls: [],
    optionTitle: '',
    optionPrice: '',
    optionLanguage: '',
    optionTimeSlot: '',
    pricingType: 'PER_PERSON',
    adultPrice: '',
    childPrice: '',
    infantPrice: '',
    currency: 'TRY',
    meetingAddress: '',
    meetingInstructions: '',
    meetingLat: '',
    meetingLng: '',
    arrivalGuidance: '',
  };
}

function isStepValid(step: number, state: WizardState) {
  if (step === 1) {
    return state.title.trim().length >= 3 && state.description.trim().length >= 10;
  }

  if (step === 2) {
    return state.categoryId.trim().length > 0 && state.destinationId.trim().length > 0;
  }

  if (step === 3) {
    return state.mainImage.trim().length > 0;
  }

  if (step === 4) {
    return state.optionTitle.trim().length > 0;
  }

  if (step === 5) {
    return state.meetingAddress.trim().length > 0;
  }

  return true;
}

function meetingPointPayload(state: WizardState) {
  if (!state.meetingAddress.trim()) return '';

  const parts = [
    state.meetingAddress.trim(),
    state.meetingInstructions.trim(),
    state.meetingLat.trim(),
    state.meetingLng.trim(),
  ];

  return parts.join('|');
}

function firstOptionSeedBullets(state: WizardState) {
  const bullets = [
    state.optionTitle.trim() && `First option seed: ${state.optionTitle.trim()}`,
    state.optionPrice.trim() && `Seed price: ${state.optionPrice.trim()} ${state.currency.trim()}`,
    state.optionLanguage.trim() && `Seed language: ${state.optionLanguage.trim()}`,
    state.optionTimeSlot.trim() && `Seed departure: ${state.optionTimeSlot.trim()}`,
  ].filter(Boolean);

  return bullets.join('\n');
}

export function NewTourWizard({
  references,
  mediaAssets,
}: {
  references: TourEditorReferenceData;
  mediaAssets?: MediaPickerAsset[];
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [state, setState] = useState<WizardState>(() => buildInitialState(references));
  const [mutationState, formAction] = useActionState(createTourStudioAction, IDLE_STATE);

  const categoryName = useMemo(
    () =>
      references.categories.find((item) => item.id === state.categoryId)?.name ?? 'Not selected',
    [references.categories, state.categoryId]
  );

  const destinationName = useMemo(
    () =>
      references.destinations.find((item) => item.id === state.destinationId)?.name ??
      'Not selected',
    [references.destinations, state.destinationId]
  );

  function nextStep() {
    if (!isStepValid(step, state)) return;
    setStep((prev) => (prev < 6 ? ((prev + 1) as typeof step) : prev));
  }

  function prevStep() {
    setStep((prev) => (prev > 1 ? ((prev - 1) as typeof step) : prev));
  }

  function goToStep(target: number) {
    if (target < 1 || target > 6 || target === step) return;
    // Allow going back freely, or going forward only to completed steps + 1
    if (target < step) {
      setStep(target as typeof step);
      return;
    }
    // Validate all intermediate steps before allowing forward jump
    for (let i = step; i < target; i++) {
      if (!isStepValid(i, state)) return;
    }
    setStep(target as typeof step);
  }

  const handleMapLocationChange = useCallback(
    (location: { lat: string; lng: string; address: string }) => {
      setState((prev) => ({
        ...prev,
        meetingLat: location.lat,
        meetingLng: location.lng,
        meetingAddress: location.address,
      }));
    },
    []
  );

  function update<K extends keyof WizardState>(key: K, value: WizardState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="workspace-page ts-new-page">
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/tours" className="ts-back-link">
            Back to tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Tours / New tour</span>
            <h1 className="ts-new-title">Guided tour creation</h1>
            <p className="ts-new-subtitle">
              Complete all required setup in a single wizard, then continue with Tour Studio
              onboarding.
            </p>
          </div>
        </div>

        <ol className="ts-wizard-track" aria-label="New tour creation steps">
          {WIZARD_STEPS.map((wizardStep) => (
            <li
              key={wizardStep.id}
              className="ts-wizard-step"
              data-active={wizardStep.id === step ? 'true' : undefined}
              data-done={wizardStep.id < step ? 'true' : undefined}
              data-clickable={
                wizardStep.id <= step || isStepValid(wizardStep.id - 1, state) ? 'true' : undefined
              }
              style={{ cursor: wizardStep.id <= step ? 'pointer' : undefined }}
              onClick={() => goToStep(wizardStep.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  goToStep(wizardStep.id);
                }
              }}
            >
              <span className="ts-wizard-num">{wizardStep.id < step ? 'Done' : wizardStep.id}</span>
              <span className="ts-wizard-label">{wizardStep.label}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="ts-new-body">
        <main className="ts-new-canvas">
          <section className="workspace-panel ts-new-form-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Step {step} of 6</span>
                <h2>{WIZARD_STEPS.find((item) => item.id === step)?.label}</h2>
              </div>
            </div>

            {step === 1 && (
              <div className="studio-form-grid">
                <label className="field field-span-full">
                  <span>Title</span>
                  <input
                    type="text"
                    value={state.title}
                    onChange={(event) => update('title', event.target.value)}
                    placeholder="e.g. Bosphorus Sunset Cruise"
                    required
                  />
                </label>
                <label className="field field-span-full">
                  <span>Subtitle</span>
                  <input
                    type="text"
                    value={state.subtitle}
                    onChange={(event) => update('subtitle', event.target.value)}
                    placeholder="One-line value proposition"
                  />
                </label>
                <label className="field field-span-full">
                  <span>Description</span>
                  <textarea
                    rows={5}
                    value={state.description}
                    onChange={(event) => update('description', event.target.value)}
                    placeholder="Operationally complete storefront description"
                  />
                </label>
                <label className="field">
                  <span>Duration label</span>
                  <input
                    type="text"
                    value={state.durationText}
                    onChange={(event) => update('durationText', event.target.value)}
                    placeholder="e.g. 2 hours"
                  />
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="studio-form-grid">
                <label className="field">
                  <span>Category</span>
                  <select
                    value={state.categoryId}
                    onChange={(event) => update('categoryId', event.target.value)}
                  >
                    <option value="">Select category</option>
                    {references.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Destination</span>
                  <select
                    value={state.destinationId}
                    onChange={(event) => update('destinationId', event.target.value)}
                  >
                    <option value="">Select destination</option>
                    {references.destinations.map((destination) => (
                      <option key={destination.id} value={destination.id}>
                        {destination.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Location</span>
                  <select
                    value={state.locationId}
                    onChange={(event) => update('locationId', event.target.value)}
                  >
                    <option value="">Select location</option>
                    {references.locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {step === 3 && (
              <div className="studio-form-grid">
                <div className="field field-span-full">
                  <MediaPickerField
                    name="mainImage"
                    label="Hero image"
                    defaultValue={state.mainImage}
                    hint="Select the main hero image for this tour"
                    assets={mediaAssets}
                    onValueChange={(value) => update('mainImage', value)}
                  />
                </div>
                <div className="field field-span-full">
                  <MediaPickerMultiField
                    name="gallery"
                    label="Gallery images"
                    defaultValue={state.galleryUrls.join('\n')}
                    hint="Select images for the tour gallery"
                    assets={mediaAssets}
                    onValueChange={(urls) => update('galleryUrls', urls)}
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="studio-form-grid">
                <label className="field field-span-full">
                  <span>First option title (seed)</span>
                  <input
                    type="text"
                    value={state.optionTitle}
                    onChange={(event) => update('optionTitle', event.target.value)}
                    placeholder="e.g. Sunset deck seating"
                  />
                </label>
                <label className="field">
                  <span>Pricing type</span>
                  <select
                    value={state.pricingType}
                    onChange={(event) =>
                      update('pricingType', event.target.value as WizardState['pricingType'])
                    }
                  >
                    <option value="PER_PERSON">Per person</option>
                    <option value="PER_GROUP">Per group</option>
                    <option value="PER_HOUR">Per hour</option>
                  </select>
                </label>
                <label className="field">
                  <span>Currency</span>
                  <input
                    type="text"
                    value={state.currency}
                    onChange={(event) => update('currency', event.target.value.toUpperCase())}
                    placeholder="TRY"
                  />
                </label>
                <label className="field">
                  <span>Adult price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={state.adultPrice}
                    onChange={(event) => update('adultPrice', event.target.value)}
                    placeholder="0"
                  />
                </label>
                <label className="field">
                  <span>Child price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={state.childPrice}
                    onChange={(event) => update('childPrice', event.target.value)}
                    placeholder="0"
                  />
                </label>
                <label className="field">
                  <span>Infant price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={state.infantPrice}
                    onChange={(event) => update('infantPrice', event.target.value)}
                    placeholder="0"
                  />
                </label>
                <label className="field">
                  <span>First option price (seed)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={state.optionPrice}
                    onChange={(event) => update('optionPrice', event.target.value)}
                    placeholder="Optional override"
                  />
                </label>
                <label className="field">
                  <span>Language (seed)</span>
                  <input
                    type="text"
                    value={state.optionLanguage}
                    onChange={(event) => update('optionLanguage', event.target.value)}
                    placeholder="e.g. English"
                  />
                </label>
                <label className="field">
                  <span>Time slot (seed)</span>
                  <input
                    type="text"
                    value={state.optionTimeSlot}
                    onChange={(event) => update('optionTimeSlot', event.target.value)}
                    placeholder="e.g. 18:30"
                  />
                </label>
              </div>
            )}

            {step === 5 && (
              <div className="studio-form-grid">
                <div className="field field-span-full">
                  <GoogleMapsPicker
                    lat={state.meetingLat}
                    lng={state.meetingLng}
                    address={state.meetingAddress}
                    onLocationChange={handleMapLocationChange}
                  />
                </div>
                <label className="field field-span-full">
                  <span>Meeting point address</span>
                  <input
                    type="text"
                    value={state.meetingAddress}
                    onChange={(event) => update('meetingAddress', event.target.value)}
                    placeholder="Pier, street, landmark"
                  />
                </label>
                <label className="field field-span-full">
                  <span>Meeting instructions</span>
                  <textarea
                    rows={3}
                    value={state.meetingInstructions}
                    onChange={(event) => update('meetingInstructions', event.target.value)}
                    placeholder="How guests find the guide"
                  />
                </label>
                <label className="field">
                  <span>Latitude</span>
                  <input
                    type="number"
                    step="any"
                    value={state.meetingLat}
                    onChange={(event) => update('meetingLat', event.target.value)}
                    placeholder="Auto-filled from map"
                  />
                </label>
                <label className="field">
                  <span>Longitude</span>
                  <input
                    type="number"
                    step="any"
                    value={state.meetingLng}
                    onChange={(event) => update('meetingLng', event.target.value)}
                    placeholder="Auto-filled from map"
                  />
                </label>
                <label className="field field-span-full">
                  <span>Arrival guidance</span>
                  <input
                    type="text"
                    value={state.arrivalGuidance}
                    onChange={(event) => update('arrivalGuidance', event.target.value)}
                    placeholder="e.g. Arrive 15 minutes early"
                  />
                </label>
              </div>
            )}

            {step === 6 && (
              <form action={formAction} className="studio-form-grid">
                <input type="hidden" name="createRedirectIntent" value="wizard" />

                <input type="hidden" name="title" value={state.title} />
                <input type="hidden" name="subtitle" value={state.subtitle} />
                <input type="hidden" name="description" value={state.description} />
                <input type="hidden" name="durationText" value={state.durationText} />
                <input type="hidden" name="status" value="active" />

                <input type="hidden" name="categoryId" value={state.categoryId} />
                <input type="hidden" name="destinationId" value={state.destinationId} />
                <input type="hidden" name="locationId" value={state.locationId} />

                <input type="hidden" name="mainImage" value={state.mainImage} />
                <input type="hidden" name="gallery" value={state.galleryUrls.join('\n')} />

                <input type="hidden" name="price" value={state.adultPrice || '0'} />
                <input type="hidden" name="adultPrice" value={state.adultPrice} />
                <input type="hidden" name="childPrice" value={state.childPrice} />
                <input type="hidden" name="infantPrice" value={state.infantPrice} />
                <input type="hidden" name="pricingType" value={state.pricingType} />
                <input type="hidden" name="currency" value={state.currency || 'TRY'} />
                <input type="hidden" name="capacity" value="20" />

                <input type="hidden" name="meetingType" value="MEETING_POINT" />
                <input type="hidden" name="meetingPoints" value={meetingPointPayload(state)} />
                <input type="hidden" name="arrivalGuidance" value={state.arrivalGuidance} />

                <input type="hidden" name="marketingBadges" value={firstOptionSeedBullets(state)} />

                <div className="field field-span-full">
                  <span>Title</span>
                  <strong>{state.title || 'Missing'}</strong>
                </div>
                <div className="field">
                  <span>Category</span>
                  <strong>{categoryName}</strong>
                </div>
                <div className="field">
                  <span>Destination</span>
                  <strong>{destinationName}</strong>
                </div>
                <div className="field">
                  <span>Pricing</span>
                  <strong>
                    Adult: {state.adultPrice || '0'}, Child: {state.childPrice || '0'}, Infant:{' '}
                    {state.infantPrice || '0'} {state.currency || 'TRY'} (
                    {state.pricingType.replace('_', ' ').toLowerCase()})
                  </strong>
                </div>
                <div className="field">
                  <span>Meeting point</span>
                  <strong>{state.meetingAddress || 'Missing'}</strong>
                </div>
                <div className="field field-span-full">
                  <span>First option seed</span>
                  <strong>{state.optionTitle || 'No seed entered'}</strong>
                </div>

                {mutationState.status === 'error' && (
                  <p className="form-alert form-alert-error field-span-full">
                    {mutationState.message}
                  </p>
                )}

                <div className="field field-span-full" style={{ marginTop: 8 }}>
                  <StudioSubmitButton
                    idleLabel="Create draft and open Tour Studio"
                    pendingLabel="Creating draft and opening Tour Studio..."
                  />
                </div>
              </form>
            )}

            {step < 6 && (
              <div className="stack-row" style={{ marginTop: 16, gap: 12 }}>
                {step > 1 && (
                  <button type="button" className="control-secondary-link" onClick={prevStep}>
                    Back
                  </button>
                )}
                <button
                  type="button"
                  className="control-primary-link"
                  onClick={nextStep}
                  disabled={!isStepValid(step, state)}
                >
                  Continue
                </button>
              </div>
            )}
          </section>
        </main>

        <aside className="ts-new-sidebar">
          <div className="workspace-panel ts-new-type-hints-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Wizard guidance</span>
                <h2>What this flow guarantees</h2>
              </div>
            </div>
            <ul className="ts-new-checklist">
              <li className="ts-new-checklist-item">
                Core tour identity is captured before draft creation.
              </li>
              <li className="ts-new-checklist-item">
                Category, destination, and media seed are defined up front.
              </li>
              <li className="ts-new-checklist-item">
                Pricing posture and first option intent are documented.
              </li>
              <li className="ts-new-checklist-item">
                Meeting-point logistics are captured before handoff.
              </li>
              <li className="ts-new-checklist-item">
                After create, Tour Studio opens with onboarding to finish options and QA.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
