import Link from 'next/link';

import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { createEmptyTourStudio, getTourEditorReferenceData } from '@/lib/super-admin-studio-data';

export const metadata = {
  title: 'New Tour — SeaLand',
};

const WIZARD_STEPS = [
  {
    step: 1,
    label: 'Identity',
    description: 'Set the tour title, category, location, and slug.',
    required: true,
  },
  {
    step: 2,
    label: 'Hero media',
    description: 'Assign a hero image and starter gallery.',
    required: true,
  },
  {
    step: 3,
    label: 'First option',
    description: 'Create the first sellable option with price and schedule.',
    required: true,
  },
  {
    step: 4,
    label: 'Content basics',
    description: 'Add description, highlights, inclusions.',
    required: false,
  },
  {
    step: 5,
    label: 'Full studio',
    description: 'Itinerary, meeting point, policies, and release.',
    required: false,
  },
] as const;

const CHECKLIST = [
  'Public title and URL slug',
  'Category and city location',
  'Hero image (hero-ready asset)',
  'One sellable option with base price',
  'Short description (180+ chars)',
  'At least 3 highlights',
  '2+ inclusions',
  'Meeting point configured',
];

export default async function NewTourStudioPage() {
  const references = await getTourEditorReferenceData();
  const studio = createEmptyTourStudio(references);

  return (
    <div className="workspace-page ts-new-page">
      {/* ── Creation header ───────────────────────────────────────────────────── */}
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/catalog/tours" className="ts-back-link">
            ← Tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Catalog · New tour</span>
            <h1 className="ts-new-title">Create a new tour</h1>
            <p className="ts-new-subtitle">
              Complete the four essential fields below to create the draft record. The full
              workspace opens after the first save.
            </p>
          </div>
        </div>

        {/* Wizard step track */}
        <ol className="ts-wizard-track" aria-label="Creation steps">
          {WIZARD_STEPS.map(({ step, label, required }) => (
            <li
              key={step}
              className="ts-wizard-step"
              data-active={step === 1 ? 'true' : undefined}
              data-required={required ? 'true' : undefined}
            >
              <span className="ts-wizard-num">{step}</span>
              <span className="ts-wizard-label">
                {label}
                {required && (
                  <span className="ts-wizard-required" aria-hidden>
                    *
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </header>

      {/* ── Main area ─────────────────────────────────────────────────────────── */}
      <div className="ts-new-body">
        {/* Editor */}
        <main className="ts-new-canvas">
          <section className="workspace-panel ts-new-form-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Step 1 of 5</span>
                <h2>Identity — basics</h2>
              </div>
            </div>
            <TourStudioEditorForm studio={studio} />
          </section>
        </main>

        {/* Sidebar guidance */}
        <aside className="ts-new-sidebar">
          <div className="workspace-panel ts-new-checklist-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">First-save checklist</span>
                <h2>What you need</h2>
              </div>
            </div>
            <p className="inspector-copy">
              You can save a partial draft, but the tour won't reach the Release step until all
              required fields are complete.
            </p>
            <ul className="ts-new-checklist">
              {CHECKLIST.map((item) => (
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
                <span className="panel-kicker">After first save</span>
                <h2>What unlocks</h2>
              </div>
            </div>
            <ol className="ts-new-steps-list">
              {WIZARD_STEPS.slice(1).map(({ step, label, description }) => (
                <li key={step} className="ts-new-step-item">
                  <span className="ts-new-step-num">{step}</span>
                  <div>
                    <strong>{label}</strong>
                    <span>{description}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
