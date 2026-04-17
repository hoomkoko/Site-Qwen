'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { createEmptyTourStudio, type TourEditorReferenceData } from '@/lib/super-admin-studio-data';

interface TourType {
  id: string;
  label: string;
  description: string;
  badge: string;
  defaultCategory: string;
  hints: string[];
}

const TOUR_TYPES: TourType[] = [
  {
    id: 'city-tour',
    label: 'City tour',
    description: 'Guided walking or vehicle tours covering the main city landmarks and districts.',
    badge: 'CITY',
    defaultCategory: 'City Tours',
    hints: ['Map 5 to 8 itinerary stops.', 'Choose a landmark-led hero image.'],
  },
  {
    id: 'day-trip',
    label: 'Day trip',
    description: 'Full-day excursions that leave a city hub and return the same day.',
    badge: 'DAY',
    defaultCategory: 'Day Trips',
    hints: ['Include departure time early.', 'Make pickup and drop-off exact.'],
  },
  {
    id: 'private-tour',
    label: 'Private tour',
    description: 'Exclusive tours for one booking party with no shared guests.',
    badge: 'PRIVATE',
    defaultCategory: 'Private Tours',
    hints: ['Set capacity to the real group max.', 'Call out exclusivity in the subtitle.'],
  },
  {
    id: 'cultural',
    label: 'Cultural experience',
    description: 'Museums, heritage sites, workshops, and guided cultural visits.',
    badge: 'CULTURE',
    defaultCategory: 'Cultural',
    hints: ['Lead with what guests learn.', 'Use venue and atmosphere photos.'],
  },
  {
    id: 'adventure',
    label: 'Adventure and outdoor',
    description: 'Hiking, rafting, cycling, zipline, and other activity-first experiences.',
    badge: 'ACTIVE',
    defaultCategory: 'Adventure',
    hints: ['Surface fitness and safety notes.', 'Meeting point detail matters here.'],
  },
  {
    id: 'boat-cruise',
    label: 'Boat and cruise',
    description: 'Sunset cruises, Bosphorus routes, yacht tours, and ferry-based experiences.',
    badge: 'BOAT',
    defaultCategory: 'Boat Tours',
    hints: ['Name the departure pier.', 'List what is onboard in the inclusions.'],
  },
];

const WIZARD_STEPS = [
  { step: 1, label: 'Choose type' },
  { step: 2, label: 'Basics' },
  { step: 3, label: 'First option' },
  { step: 4, label: 'First media' },
  { step: 5, label: 'Pricing posture' },
  { step: 6, label: 'Enter studio' },
] as const;

const FIRST_SAVE_CHECKLIST = [
  'Public title and slug',
  'Category and city',
  'Hero-ready image plan',
  'Base pricing posture',
  'Short description foundation',
  'Meeting point direction',
];

function buildWizardSeedStudio(references: TourEditorReferenceData, selectedType: TourType | null) {
  const studio = createEmptyTourStudio(references);

  studio.tour.title = '';
  studio.subtitle = '';
  studio.description = '';
  studio.tour.nextAction =
    'Create the draft, then continue with the first option, media, and pricing setup in Tour Studio.';

  if (!selectedType) {
    return studio;
  }

  const matchedCategory = references.categories.find(
    (category) =>
      category.name.trim().toLowerCase() === selectedType.defaultCategory.trim().toLowerCase()
  );

  if (matchedCategory) {
    studio.categoryId = matchedCategory.id;
    studio.tour.category = matchedCategory.name;
  }

  studio.tourContent = {
    taxonomy: {
      tourType: selectedType.id,
    },
    admin: {
      templateLabel: selectedType.label,
    },
  };

  return studio;
}

export function NewTourWizard({ references }: { references: TourEditorReferenceData }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<TourType | null>(null);

  const studio = useMemo(
    () => buildWizardSeedStudio(references, selectedType),
    [references, selectedType]
  );

  function handleTypeSelect(type: TourType) {
    setSelectedType(type);
    setStep(2);
  }

  function handleSkipType() {
    setSelectedType(null);
    setStep(2);
  }

  return (
    <div className="workspace-page ts-new-page">
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/tours" className="ts-back-link">
            Back to tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Tours / New draft</span>
            <h1 className="ts-new-title">
              {step === 1 ? 'Choose a tour template' : 'Create the starter draft'}
            </h1>
            <p className="ts-new-subtitle">
              {step === 1
                ? 'Start with the closest template. The type only seeds smart defaults for SeaLand.'
                : 'Save the draft once, then continue the remaining guided setup inside Tour Studio.'}
            </p>
          </div>
        </div>

        <ol className="ts-wizard-track" aria-label="New tour creation steps">
          {WIZARD_STEPS.map(({ step: wizardStep, label }) => (
            <li
              key={wizardStep}
              className="ts-wizard-step"
              data-active={wizardStep === step ? 'true' : undefined}
              data-done={wizardStep < step ? 'true' : undefined}
            >
              <span className="ts-wizard-num">{wizardStep < step ? 'Done' : wizardStep}</span>
              <span className="ts-wizard-label">{label}</span>
            </li>
          ))}
        </ol>
      </header>

      {step === 1 ? (
        <div className="ts-type-selection">
          <div className="ts-type-grid">
            {TOUR_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                className="ts-type-card"
                onClick={() => handleTypeSelect(type)}
                aria-label={`Select ${type.label}`}
              >
                <span className="ts-type-icon" aria-hidden>
                  {type.badge}
                </span>
                <strong className="ts-type-label">{type.label}</strong>
                <p className="ts-type-desc">{type.description}</p>
                <ul className="ts-type-hints">
                  {type.hints.map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ul>
              </button>
            ))}
          </div>

          <p className="ts-type-skip">
            Not sure yet?{' '}
            <button type="button" className="ts-type-skip-btn" onClick={handleSkipType}>
              Start from a blank guided draft
            </button>
          </p>
        </div>
      ) : (
        <div className="ts-new-body">
          <main className="ts-new-canvas">
            {selectedType ? (
              <div className="ts-type-context-bar">
                <span className="ts-type-context-icon" aria-hidden>
                  {selectedType.badge}
                </span>
                <span>
                  <strong>{selectedType.label}</strong> seeds the category and template posture for
                  this draft.
                </span>
                <button type="button" className="ts-type-context-change" onClick={() => setStep(1)}>
                  Change type
                </button>
              </div>
            ) : null}

            <section className="workspace-panel ts-new-form-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">Step 2 of 6</span>
                  <h2>Identity and draft setup</h2>
                </div>
              </div>
              <TourStudioEditorForm
                studio={studio}
                initialSection="basics"
                requestedSection="basics"
                showInternalHeader={false}
                showInternalSectionNav={false}
                createRedirectIntent="wizard"
                createCta={{
                  heading: 'Create the draft and continue to guided setup',
                  idleLabel: 'Create draft and open Tour Studio',
                  pendingLabel: 'Creating draft and opening Tour Studio...',
                }}
              />
            </section>
          </main>

          <aside className="ts-new-sidebar">
            {selectedType ? (
              <div className="workspace-panel ts-new-type-hints-panel">
                <div className="panel-head">
                  <div>
                    <span className="panel-kicker">{selectedType.label} tips</span>
                    <h2>Template guidance</h2>
                  </div>
                </div>
                <ul className="ts-new-checklist">
                  {selectedType.hints.map((hint) => (
                    <li key={hint} className="ts-new-checklist-item">
                      <span className="ts-new-check-icon" aria-hidden>
                        Tip
                      </span>
                      {hint}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="workspace-panel ts-new-checklist-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">Before first save</span>
                  <h2>Minimum draft shape</h2>
                </div>
              </div>
              <p className="inspector-copy">
                Keep the first save lean. The rest of the guided setup continues in the live Tour
                Studio workspace after the draft exists.
              </p>
              <ul className="ts-new-checklist">
                {FIRST_SAVE_CHECKLIST.map((item) => (
                  <li key={item} className="ts-new-checklist-item">
                    <span className="ts-new-check-icon" aria-hidden>
                      Check
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="workspace-panel ts-new-steps-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">After the draft exists</span>
                  <h2>Guided handoff</h2>
                </div>
              </div>
              <ol className="ts-new-steps-list">
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">3</span>
                  <div>
                    <strong>First option</strong>
                    <span>Create the first sellable option in the Tour Studio drawer.</span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">4</span>
                  <div>
                    <strong>First media</strong>
                    <span>
                      Assign the hero image and starter gallery from the shared media system.
                    </span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">5</span>
                  <div>
                    <strong>Pricing posture</strong>
                    <span>
                      Confirm base pricing, availability shape, and default option posture.
                    </span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">6</span>
                  <div>
                    <strong>Full Tour Studio</strong>
                    <span>Continue itinerary, logistics, preview, and publish decisions.</span>
                  </div>
                </li>
              </ol>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
