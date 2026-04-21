'use client';

import Link from 'next/link';

import { createEmptyTourStudio, type TourEditorReferenceData } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm } from './tour-studio-editor-form';

export function NewTourShellWizard({ references }: { references: TourEditorReferenceData }) {
  const studio = createEmptyTourStudio(references);

  return (
    <div className="cp-page ts-new-page">
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/tours" className="ts-back-link">
            Back to tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Tours / New tour</span>
            <h1 className="ts-new-title">Create product</h1>
            <p className="ts-new-subtitle">
              Build the full product in the approved GYG-style order, then add and manage options
              from the final step.
            </p>
          </div>
        </div>
      </header>

      <div className="ts-new-body">
        <main className="ts-new-canvas">
          <section className="cp-panel ts-new-form-panel">
            <TourStudioEditorForm
              studio={studio}
              createRedirectIntent="wizard"
              createCta={{
                heading: 'Create product draft',
                idleLabel: 'Create product',
                pendingLabel: 'Creating product...',
              }}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
