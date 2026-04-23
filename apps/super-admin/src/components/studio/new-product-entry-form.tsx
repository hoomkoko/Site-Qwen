'use client';

import Link from 'next/link';
import { useActionState, useEffect, useMemo, useRef } from 'react';

import { createTourStudioAction, type StudioMutationState } from '@/app/(protected)/tours/actions';
import { useToast } from '@/components/ui/toast';
import { createEmptyTourStudio, type TourEditorReferenceData } from '@/lib/super-admin-studio-data';

const initialState: StudioMutationState = { status: 'idle', message: '' };

const LOCKED_PRODUCT_LANGUAGES = [
  'English',
  'Turkish',
  'German',
  'French',
  'Spanish',
  'Italian',
  'Arabic',
  'Russian',
] as const;

const LOCKED_PRODUCT_CATEGORY_LABELS = [
  'Entry ticket',
  'Tour',
  'City card',
  'Hop-on hop-off ticket',
  'Transport experience',
  'Rental experience',
  'Other',
] as const;

function normalizeCatalogLabel(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ');
}

function BackIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M9.75 3.25L5 8l4.75 4.75"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function ContinueIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M6.25 3.25L11 8l-4.75 4.75"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function NewProductEntryForm({ references }: { references: TourEditorReferenceData }) {
  const [state, formAction] = useActionState(createTourStudioAction, initialState);
  const toast = useToast();
  const handledStateRef = useRef<string | null>(null);
  const emptyStudio = useMemo(() => createEmptyTourStudio(references), [references]);
  const productCategoryOptions = useMemo(() => {
    const options: Array<{ id: string; label: string }> = [];

    for (const label of LOCKED_PRODUCT_CATEGORY_LABELS) {
      const matchedCategory = references.categories.find(
        (category) => normalizeCatalogLabel(category.name) === normalizeCatalogLabel(label)
      );
      if (matchedCategory) {
        options.push({ id: matchedCategory.id, label });
      }
    }

    for (const category of references.categories) {
      const alreadyIncluded = options.some((option) => option.id === category.id);
      if (!alreadyIncluded) {
        options.push({ id: category.id, label: category.name });
      }
    }

    return options;
  }, [references.categories]);

  useEffect(() => {
    const nextKey = `${state.status}:${state.message}:${state.redirectTo ?? ''}`;
    if (handledStateRef.current === nextKey) {
      return;
    }

    handledStateRef.current = nextKey;

    if (state.status === 'success' && state.redirectTo) {
      window.location.assign(state.redirectTo);
      return;
    }

    if (state.status === 'error') {
      toast.error(state.message || 'Product draft could not be created.');
    }
  }, [state, toast]);

  return (
    <form action={formAction} className="studio-form ts-new-entry-form">
      <input type="hidden" name="title" value={emptyStudio.tour.title} />
      <input type="hidden" name="status" value={emptyStudio.status} />
      <input type="hidden" name="createRedirectIntent" value="wizard" />

      {state.status === 'error' ? (
        <p className="form-alert form-alert-error" role="alert">
          {state.message || 'Create failed. Please review the form and try again.'}
        </p>
      ) : null}

      <div className="ts-new-entry-shell">
        <div className="ts-new-entry-main">
          <section className="ts-new-entry-card" data-collapsed="false">
            <div className="studio-guided-section-head">
              <h3>Create a new product</h3>
            </div>
            <p>
              Start with the locked product language and category. After this entry step, SeaLand
              creates the product record and opens the normal product wizard at Main information.
            </p>

            <div className="studio-form-grid ts-new-entry-fields">
              <label className="field">
                <span>Product language</span>
                <select name="productLanguage" defaultValue="" required>
                  <option value="">Select language</option>
                  {LOCKED_PRODUCT_LANGUAGES.map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field field-span-full">
                <span>Product category</span>
                <div className="studio-checkbox-grid ts-new-category-grid">
                  {productCategoryOptions.map((category) => (
                    <label key={category.id} className="studio-checkbox">
                      <input type="radio" name="categoryId" value={category.id} required />
                      <span>{category.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="ts-new-entry-guidance" aria-label="Creation guidance">
          <div className="ts-product-progress-top">
            <span className="ts-option-progress-kicker">Entry step</span>
            <strong>Activity review process</strong>
            <p>Creation setup before the editable wizard begins.</p>
          </div>
          <ul className="studio-locked-row-list">
            <li>Choose the product language and category first.</li>
            <li>The product record is created only after you continue.</li>
            <li>The editable wizard starts at Main information.</li>
            <li>Options stay in the final step of the product wizard.</li>
          </ul>
        </aside>
      </div>

      <div className="sticky-action-bar sticky-action-bar-save-only ts-new-entry-actions">
        <div>
          <strong>Create product draft</strong>
          <span>Language and category are required before continuing.</span>
        </div>
        <div className="sticky-action-bar-actions">
          <Link href="/tours" className="control-secondary-link ts-new-action-button">
            <span className="ts-new-action-icon" aria-hidden="true">
              <BackIcon />
            </span>
            <span>Back</span>
          </Link>
          <button type="submit" className="control-primary-link ts-new-action-button">
            <span>Continue</span>
            <span className="ts-new-action-icon" aria-hidden="true">
              <ContinueIcon />
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
