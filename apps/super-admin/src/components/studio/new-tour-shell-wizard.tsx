'use client';

import Link from 'next/link';

import type { TourEditorReferenceData } from '@/lib/super-admin-studio-data';

import { NewProductEntryForm } from './new-product-entry-form';

export function NewTourShellWizard({ references }: { references: TourEditorReferenceData }) {
  return (
    <div className="cp-page ts-new-page">
      <header className="ts-new-header">
        <div className="ts-new-header-left">
          <Link href="/tours" className="ts-back-link">
            Back to tours
          </Link>
          <div>
            <span className="ts-new-eyebrow">Tours / New product</span>
            <h1 className="ts-new-title">Create a new product</h1>
            <p className="ts-new-subtitle">
              Set the language and category first. SeaLand creates the product record, then hands
              off to the editable product wizard.
            </p>
          </div>
        </div>
      </header>

      <div className="ts-new-body">
        <main className="ts-new-canvas">
          <section className="cp-panel ts-new-form-panel">
            <NewProductEntryForm references={references} />
          </section>
        </main>
      </div>
    </div>
  );
}
