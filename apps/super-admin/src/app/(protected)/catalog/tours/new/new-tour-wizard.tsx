'use client';

import Link from 'next/link';
import { useState } from 'react';

import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { createEmptyTourStudio, type TourEditorReferenceData } from '@/lib/super-admin-studio-data';

// ─── Tour type templates ───────────────────────────────────────────────────────

interface TourType {
  id: string;
  label: string;
  description: string;
  icon: string;
  defaultCategory: string;
  hints: string[];
}

const TOUR_TYPES: TourType[] = [
  {
    id: 'city-tour',
    label: 'City tour',
    description: 'Guided walking or bus tour exploring key city landmarks and neighborhoods.',
    icon: '🏙',
    defaultCategory: 'City Tours',
    hints: ['Add 5–8 stops for a full route', 'Hero image should show a city landmark'],
  },
  {
    id: 'day-trip',
    label: 'Day trip',
    description: 'Full-day excursion departing from a city hub to a destination or attraction.',
    icon: '🚌',
    defaultCategory: 'Day Trips',
    hints: ['Include departure time in the itinerary', 'Clearly state pickup/drop-off point'],
  },
  {
    id: 'private-tour',
    label: 'Private tour',
    description: 'Exclusive tour for a single group — no shared guests.',
    icon: '🔒',
    defaultCategory: 'Private Tours',
    hints: ['Set capacity to reflect group max', 'Mention private/exclusive in subtitle'],
  },
  {
    id: 'cultural',
    label: 'Cultural experience',
    description: 'Museum, heritage site, workshop, or cultural immersion tour.',
    icon: '🏛',
    defaultCategory: 'Cultural',
    hints: ['Highlight what guests learn or experience', 'Gallery should include venue photos'],
  },
  {
    id: 'adventure',
    label: 'Adventure & outdoor',
    description: 'Hiking, rafting, cycling, zip-line, or any activity-based experience.',
    icon: '🏔',
    defaultCategory: 'Adventure',
    hints: ['Include safety/fitness level in important info', 'Meeting point is critical here'],
  },
  {
    id: 'boat-cruise',
    label: 'Boat & cruise',
    description: 'Bosphorus cruise, yacht tour, sunset boat trip, or ferry-based excursion.',
    icon: '⛵',
    defaultCategory: 'Boat Tours',
    hints: ['Add departure pier as meeting point', "Include what's on board in inclusions"],
  },
];

const WIZARD_STEPS = [
  { step: 1, label: 'Choose type' },
  { step: 2, label: 'Identity' },
  { step: 3, label: 'First option' },
  { step: 4, label: 'First media' },
  { step: 5, label: 'Pricing posture' },
  { step: 6, label: 'Enter studio' },
] as const;

const FIRST_SAVE_CHECKLIST = [
  'Public title and URL slug',
  'Category and city location',
  'Hero image (hero-ready asset)',
  'One sellable option with base price',
  'Short description (180+ chars)',
  'At least 3 highlights',
  '2+ inclusions',
  'Meeting point configured',
];

function buildWizardSeedStudio(references: TourEditorReferenceData, selectedType: TourType | null) {
  const studio = createEmptyTourStudio(references);
  studio.tour.title = '';
  studio.subtitle = '';
  studio.description = '';
  studio.tour.nextAction =
    'Complete basics, create draft, then continue guided setup in Tour Studio.';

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

// ─── Component ─────────────────────────────────────────────────────────────────

export function NewTourWizard({ references }: { references: TourEditorReferenceData }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<TourType | null>(null);

  const studio = buildWizardSeedStudio(references, selectedType);

  function handleTypeSelect(type: TourType) {
    setSelectedType(type);
    setStep(2);
  }

  return (
    <div className="workspace-page ts-new-page">
      {/* Header */}
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/catalog/tours" className="ts-back-link">
            ← Tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Catalog · New tour</span>
            <h1 className="ts-new-title">
              {step === 1 ? 'Choose a tour type' : 'Set up your tour'}
            </h1>
            <p className="ts-new-subtitle">
              {step === 1
                ? 'Pick the type that best matches this tour. You can change everything later.'
                : 'Complete the basics to create the draft record. The full workspace opens after the first save.'}
            </p>
          </div>
        </div>

        {/* Step track */}
        <ol className="ts-wizard-track" aria-label="Creation steps">
          {WIZARD_STEPS.map(({ step: s, label }) => (
            <li
              key={s}
              className="ts-wizard-step"
              data-active={s === step ? 'true' : undefined}
              data-done={s < step ? 'true' : undefined}
            >
              <span className="ts-wizard-num">{s < step ? '✓' : s}</span>
              <span className="ts-wizard-label">{label}</span>
            </li>
          ))}
        </ol>
      </header>

      {/* Step 1 — Type selection */}
      {step === 1 && (
        <div className="ts-type-selection">
          <div className="ts-type-grid">
            {TOUR_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                className="ts-type-card"
                onClick={() => handleTypeSelect(type)}
                aria-label={`Select tour type: ${type.label}`}
              >
                <span className="ts-type-icon" aria-hidden>
                  {type.icon}
                </span>
                <strong className="ts-type-label">{type.label}</strong>
                <p className="ts-type-desc">{type.description}</p>
                <ul className="ts-type-hints">
                  {type.hints.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </button>
            ))}
          </div>

          <p className="ts-type-skip">
            Not sure?{' '}
            <button
              type="button"
              className="ts-type-skip-btn"
              onClick={() => {
                setSelectedType(null);
                setStep(2);
              }}
            >
              Skip type selection and start with basics
            </button>
          </p>
        </div>
      )}

      {/* Step 2 — Basics form */}
      {step === 2 && (
        <div className="ts-new-body">
          <main className="ts-new-canvas">
            {selectedType && (
              <div className="ts-type-context-bar">
                <span className="ts-type-context-icon" aria-hidden>
                  {selectedType.icon}
                </span>
                <span>
                  <strong>{selectedType.label}</strong> — {selectedType.description}
                </span>
                <button type="button" className="ts-type-context-change" onClick={() => setStep(1)}>
                  Change type
                </button>
              </div>
            )}

            <section className="workspace-panel ts-new-form-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">Step 2 of 6</span>
                  <h2>Identity — basics</h2>
                </div>
              </div>
              <TourStudioEditorForm
                studio={studio}
                initialSection="basics"
                requestedSection="basics"
                showInternalHeader={false}
                showInternalSectionNav={false}
                createRedirectIntent="wizard"
              />
            </section>
          </main>

          <aside className="ts-new-sidebar">
            {selectedType && (
              <div className="workspace-panel ts-new-type-hints-panel">
                <div className="panel-head">
                  <div>
                    <span className="panel-kicker">{selectedType.label} tips</span>
                    <h2>Guidance for this type</h2>
                  </div>
                </div>
                <ul className="ts-new-checklist">
                  {selectedType.hints.map((hint) => (
                    <li key={hint} className="ts-new-checklist-item">
                      <span className="ts-new-check-icon" aria-hidden>
                        →
                      </span>
                      {hint}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="workspace-panel ts-new-checklist-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">First-save checklist</span>
                  <h2>What you need</h2>
                </div>
              </div>
              <p className="inspector-copy">
                You can save a partial draft, but the tour won't reach Release until all required
                fields are complete.
              </p>
              <ul className="ts-new-checklist">
                {FIRST_SAVE_CHECKLIST.map((item) => (
                  <li key={item} className="ts-new-checklist-item">
                    <span className="ts-new-check-icon" aria-hidden>
                      ○
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="workspace-panel ts-new-steps-panel">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">Safe handoff</span>
                  <h2>What unlocks</h2>
                </div>
              </div>
              <ol className="ts-new-steps-list">
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">3</span>
                  <div>
                    <strong>First option</strong>
                    <span>Add pricing, schedule, and the default sellable option.</span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">4</span>
                  <div>
                    <strong>First media</strong>
                    <span>Assign hero image and starter gallery from your media library.</span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">5</span>
                  <div>
                    <strong>Pricing posture</strong>
                    <span>Confirm option pricing, schedule, and availability state.</span>
                  </div>
                </li>
                <li className="ts-new-step-item">
                  <span className="ts-new-step-num">6</span>
                  <div>
                    <strong>Full studio workflow</strong>
                    <span>
                      Continue itinerary, logistics, quality checks, preview, and publish.
                    </span>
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
