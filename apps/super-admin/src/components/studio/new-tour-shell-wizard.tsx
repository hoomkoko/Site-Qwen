'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';

import { createTourStudioAction, type StudioMutationState } from '@/app/(protected)/tours/actions';
import type { TourEditorReferenceData } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

interface ShellState {
  title: string;
  slug: string;
  categoryId: string;
  destinationId: string;
  locationId: string;
  durationText: string;
}

const IDLE_STATE: StudioMutationState = { status: 'idle', message: '' };

function buildInitialState(): ShellState {
  return {
    title: '',
    slug: '',
    categoryId: '',
    destinationId: '',
    locationId: '',
    durationText: '',
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 300);
}

function isShellValid(state: ShellState) {
  return (
    state.title.trim().length >= 3 &&
    state.categoryId.trim().length > 0 &&
    state.destinationId.trim().length > 0 &&
    state.locationId.trim().length > 0
  );
}

export function NewTourShellWizard({ references }: { references: TourEditorReferenceData }) {
  const [state, setState] = useState<ShellState>(() => buildInitialState());
  const [slugTouched, setSlugTouched] = useState(false);
  const [mutationState, formAction] = useActionState(createTourStudioAction, IDLE_STATE);
  const slugValue = slugTouched ? state.slug : slugify(state.title);

  function update<K extends keyof ShellState>(key: K, value: ShellState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="cp-page ts-new-page">
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/tours" className="ts-back-link">
            Back to tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Tours / New tour</span>
            <h1 className="ts-new-title">Create tour shell</h1>
            <p className="ts-new-subtitle">
              Start with the minimum catalog shell, then move straight into the first option.
            </p>
          </div>
        </div>
      </header>

      <div className="ts-new-body">
        <main className="ts-new-canvas">
          <section className="cp-panel ts-new-form-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Shell-first setup</span>
                <h2>Draft shell details</h2>
              </div>
            </div>

            <form action={formAction} className="studio-form-grid">
              <input type="hidden" name="createRedirectIntent" value="shell" />
              <input type="hidden" name="status" value="draft" />

              <label className="field field-span-full">
                <span>Title</span>
                <input
                  type="text"
                  name="title"
                  value={state.title}
                  onChange={(event) => update('title', event.target.value)}
                  placeholder="e.g. Bosphorus Sunset Cruise"
                  required
                />
              </label>
              <label className="field">
                <span>Slug</span>
                <input
                  type="text"
                  name="slug"
                  value={slugValue}
                  onChange={(event) => {
                    setSlugTouched(true);
                    update('slug', event.target.value);
                  }}
                  placeholder="bosphorus-sunset-cruise"
                />
              </label>
              <label className="field">
                <span>Status</span>
                <input type="text" value="Draft" readOnly aria-readonly="true" />
              </label>
              <label className="field">
                <span>Category</span>
                <select
                  name="categoryId"
                  value={state.categoryId}
                  onChange={(event) => update('categoryId', event.target.value)}
                  required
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
                  name="destinationId"
                  value={state.destinationId}
                  onChange={(event) => update('destinationId', event.target.value)}
                  required
                >
                  <option value="">Select destination</option>
                  {references.destinations.map((destination) => (
                    <option key={destination.id} value={destination.id}>
                      {destination.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-span-full">
                <span>Location</span>
                <select
                  name="locationId"
                  value={state.locationId}
                  onChange={(event) => update('locationId', event.target.value)}
                  required
                >
                  <option value="">Select location</option>
                  {references.locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                      {location.country ? ` (${location.country})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-span-full">
                <span>Marketing duration label</span>
                <input
                  type="text"
                  name="durationText"
                  value={state.durationText}
                  onChange={(event) => update('durationText', event.target.value)}
                  placeholder="Optional, e.g. 2 hours"
                />
              </label>
              <p className="field-hint field-span-full">
                Media, itinerary, subtitle, and other product copy can be added later in Tour
                Studio. Meeting point, pickup, pricing, schedule, policies, and questions will be
                set in the first option next.
              </p>

              {mutationState.status === 'error' && (
                <p className="form-alert form-alert-error field-span-full">
                  {mutationState.message}
                </p>
              )}

              <div className="field field-span-full" style={{ justifyContent: 'flex-end' }}>
                <StudioSubmitButton
                  idleLabel="Create shell and start first option"
                  pendingLabel="Creating shell..."
                  disabled={!isShellValid(state)}
                />
              </div>
            </form>
          </section>
        </main>

        <aside className="ts-new-sidebar">
          <section className="cp-panel ts-new-summary">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Creation policy</span>
                <h2>Product shell first</h2>
              </div>
            </div>
            <ul className="ts-new-checklist">
              <li>Collect only title, slug, taxonomy, location, and optional duration.</li>
              <li>Save the tour as a draft shell first.</li>
              <li>Force the first option immediately after shell creation.</li>
              <li>Keep pricing, availability, pickup, and policies in the option editor.</li>
            </ul>
          </section>
          <section className="cp-panel ts-new-summary">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Next step</span>
                <h2>Immediate first option handoff</h2>
              </div>
            </div>
            <p className="field-hint">
              After saving, Tour Studio opens directly into the first option flow and returns to the
              product editor once that option is created.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
