'use client';

import Link from 'next/link';
import { useActionState, useMemo, useState } from 'react';

import { createTourStudioAction, type StudioMutationState } from '@/app/(protected)/tours/actions';
import type { TourEditorReferenceData } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

interface WizardState {
  title: string;
  subtitle: string;
  durationText: string;
  categoryId: string;
  destinationId: string;
  locationId: string;
}

const IDLE_STATE: StudioMutationState = { status: 'idle', message: '' };

const WIZARD_STEPS = [
  { id: 1, label: 'Product shell' },
  { id: 2, label: 'Taxonomy' },
  { id: 3, label: 'Review' },
] as const;

function buildInitialState(references: TourEditorReferenceData): WizardState {
  return {
    title: '',
    subtitle: '',
    durationText: '',
    categoryId: references.categories[0]?.id ?? '',
    destinationId: references.destinations[0]?.id ?? '',
    locationId: references.locations[0]?.id ?? '',
  };
}

function isStepValid(step: number, state: WizardState) {
  if (step === 1) {
    return state.title.trim().length >= 3;
  }

  if (step === 2) {
    return (
      state.categoryId.trim().length > 0 &&
      state.destinationId.trim().length > 0 &&
      state.locationId.trim().length > 0
    );
  }

  return true;
}

export function NewTourShellWizard({ references }: { references: TourEditorReferenceData }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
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
  const locationName = useMemo(
    () => references.locations.find((item) => item.id === state.locationId)?.name ?? 'Not selected',
    [references.locations, state.locationId]
  );

  function update<K extends keyof WizardState>(key: K, value: WizardState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  function nextStep() {
    if (!isStepValid(step, state)) return;
    setStep((prev) => (prev < 3 ? ((prev + 1) as typeof step) : prev));
  }

  function prevStep() {
    setStep((prev) => (prev > 1 ? ((prev - 1) as typeof step) : prev));
  }

  function goToStep(target: number) {
    if (target < 1 || target > 3 || target === step) return;

    if (target < step) {
      setStep(target as typeof step);
      return;
    }

    for (let current = step; current < target; current += 1) {
      if (!isStepValid(current, state)) return;
    }

    setStep(target as typeof step);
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
            <h1 className="ts-new-title">Create product shell</h1>
            <p className="ts-new-subtitle">
              Start with the shared product shell, then move straight into first-option authoring.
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
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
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
                <span className="panel-kicker">Step {step} of 3</span>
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
                    placeholder="Optional one-line marketing hook"
                  />
                </label>
                <label className="field">
                  <span>Marketing duration</span>
                  <input
                    type="text"
                    value={state.durationText}
                    onChange={(event) => update('durationText', event.target.value)}
                    placeholder="e.g. 2 hours"
                  />
                </label>
                <p className="field-hint field-span-full">
                  Pricing, schedule, pickup, questions, add-ons, and policies will be owned by the
                  first option you create next.
                </p>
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
              <form action={formAction} className="studio-form-grid">
                <input type="hidden" name="createRedirectIntent" value="wizard" />
                <input type="hidden" name="status" value="draft" />
                <input type="hidden" name="title" value={state.title} />
                <input type="hidden" name="subtitle" value={state.subtitle} />
                <input type="hidden" name="durationText" value={state.durationText} />
                <input type="hidden" name="categoryId" value={state.categoryId} />
                <input type="hidden" name="destinationId" value={state.destinationId} />
                <input type="hidden" name="locationId" value={state.locationId} />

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
                  <span>Location</span>
                  <strong>{locationName}</strong>
                </div>
                <div className="field">
                  <span>Marketing duration</span>
                  <strong>{state.durationText || 'Will be added later'}</strong>
                </div>
                <div className="field field-span-full">
                  <span>Next step</span>
                  <strong>Create the first option immediately after this draft is created.</strong>
                </div>

                {mutationState.status === 'error' && (
                  <p className="form-alert form-alert-error field-span-full">
                    {mutationState.message}
                  </p>
                )}

                <div className="field field-span-full" style={{ justifyContent: 'flex-end' }}>
                  <StudioSubmitButton
                    idleLabel="Create shell and open options"
                    pendingLabel="Creating shell..."
                  />
                </div>
              </form>
            )}
          </section>
        </main>

        <aside className="ts-new-sidebar">
          <section className="workspace-panel ts-new-summary">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Creation policy</span>
                <h2>Product shell first</h2>
              </div>
            </div>
            <ul className="ts-new-checklist">
              <li>Collect title, category, destination, and location first.</li>
              <li>Keep media and itinerary for later Tour Studio work.</li>
              <li>Force first-option creation before normal catalog authoring continues.</li>
              <li>Use the option as the source of truth for pricing, schedule, and pickup.</li>
            </ul>
          </section>
        </aside>
      </div>

      <footer className="ts-new-footer">
        <button
          type="button"
          className="control-secondary-link"
          onClick={prevStep}
          disabled={step === 1}
        >
          Back
        </button>
        {step < 3 ? (
          <button
            type="button"
            className="control-primary-link"
            onClick={nextStep}
            disabled={!isStepValid(step, state)}
          >
            Continue
          </button>
        ) : null}
      </footer>
    </div>
  );
}
