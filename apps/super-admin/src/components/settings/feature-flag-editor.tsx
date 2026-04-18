'use client';

import type { Dispatch, SetStateAction } from 'react';

import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { buildFeatureFlagFormState, toDatetimeLocalValue } from './settings-config';
import { normalizeAllocations, type FeatureFlagRecord } from './feature-flags-shared';

interface FeatureFlagEditorProps {
  selectedFlag: FeatureFlagRecord | null;
  form: ReturnType<typeof buildFeatureFlagFormState>;
  setForm: Dispatch<SetStateAction<ReturnType<typeof buildFeatureFlagFormState>>>;
  totalAllocation: number;
  formAction: (payload: FormData) => void;
  onRequestDelete: () => void;
  showDeleteDialog: boolean;
  onCloseDeleteDialog: () => void;
  onConfirmDelete: () => void;
}

function updateVariantKey(
  currentForm: ReturnType<typeof buildFeatureFlagFormState>,
  index: number,
  rawValue: string
) {
  const nextVariants = [...currentForm.variants];
  const previousKey = nextVariants[index];
  const nextKey = rawValue.trim().toLowerCase().replace(/\s+/g, '-');
  nextVariants[index] = nextKey;

  const nextAllocation = { ...currentForm.allocation };
  if (previousKey && previousKey !== nextKey) {
    nextAllocation[nextKey] = nextAllocation[previousKey] ?? 0;
    delete nextAllocation[previousKey];
  }

  return {
    ...currentForm,
    variants: nextVariants,
    allocation: normalizeAllocations(nextVariants, nextAllocation),
  };
}

function removeVariant(
  currentForm: ReturnType<typeof buildFeatureFlagFormState>,
  index: number,
  variant: string
) {
  const nextVariants = currentForm.variants.filter((_, currentIndex) => currentIndex !== index);
  const nextAllocation = { ...currentForm.allocation };
  delete nextAllocation[variant];

  return {
    ...currentForm,
    variants: nextVariants,
    allocation: normalizeAllocations(nextVariants, nextAllocation),
  };
}

export function FeatureFlagEditor({
  selectedFlag,
  form,
  setForm,
  totalAllocation,
  formAction,
  onRequestDelete,
  showDeleteDialog,
  onCloseDeleteDialog,
  onConfirmDelete,
}: FeatureFlagEditorProps) {
  return (
    <>
      <section className="workspace-panel sa-settings-flag-editor">
        <div className="cp-section-header">
          <div>
            <h2>{selectedFlag ? selectedFlag.name : 'Create feature flag'}</h2>
            <p>
              Keep rollout allocations balanced and schedule windows explicit so operators can
              reason about live experiments quickly.
            </p>
          </div>
        </div>

        <form action={formAction} className="studio-form sa-settings-flag-form">
          {selectedFlag ? <input type="hidden" name="flagId" value={selectedFlag.id} /> : null}
          <input type="hidden" name="variantsJson" value={JSON.stringify(form.variants)} />
          <input
            type="hidden"
            name="allocationJson"
            value={JSON.stringify(normalizeAllocations(form.variants, form.allocation))}
          />
          <input type="hidden" name="isActive" value={form.isActive ? 'true' : 'false'} />

          <div className="sa-settings-field-grid" data-compact="true">
            <label className="sa-settings-field-card">
              <span className="sa-settings-field-label">Flag key</span>
              <input
                className="sa-settings-input"
                name="key"
                value={form.key}
                onChange={(event) =>
                  setForm((current) => ({ ...current, key: event.target.value }))
                }
                placeholder="homepage-hero-test"
              />
            </label>

            <label className="sa-settings-field-card">
              <span className="sa-settings-field-label">Name</span>
              <input
                className="sa-settings-input"
                name="name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Homepage hero test"
              />
            </label>

            <label className="sa-settings-field-card sa-settings-field-card--full">
              <span className="sa-settings-field-label">Description</span>
              <textarea
                className="sa-settings-textarea"
                name="description"
                rows={4}
                value={form.description ?? ''}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Explain what this rollout changes and who should watch it."
              />
            </label>

            <label className="sa-settings-field-card">
              <span className="sa-settings-field-label">Start date</span>
              <input
                className="sa-settings-input"
                type="datetime-local"
                name="startDate"
                value={toDatetimeLocalValue(form.startDate)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    startDate: event.target.value
                      ? new Date(event.target.value).toISOString()
                      : null,
                  }))
                }
              />
            </label>

            <label className="sa-settings-field-card">
              <span className="sa-settings-field-label">End date</span>
              <input
                className="sa-settings-input"
                type="datetime-local"
                name="endDate"
                value={toDatetimeLocalValue(form.endDate)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    endDate: event.target.value ? new Date(event.target.value).toISOString() : null,
                  }))
                }
              />
            </label>
          </div>

          <section className="sa-settings-variant-block">
            <div className="cp-section-header">
              <div>
                <h3>Variants & allocation</h3>
                <p>Allocation must total exactly 100% before the flag can be saved.</p>
              </div>
              <Badge variant={totalAllocation === 100 ? 'success' : 'warning'}>
                {totalAllocation}% allocated
              </Badge>
            </div>

            <div className="sa-settings-variant-list">
              {form.variants.map((variant, index) => (
                <div key={`${index}-${variant}`} className="sa-settings-variant-row">
                  <input
                    className="sa-settings-input"
                    value={variant}
                    onChange={(event) =>
                      setForm((current) => updateVariantKey(current, index, event.target.value))
                    }
                    placeholder={index === 0 ? 'control' : `variant-${index}`}
                  />
                  <input
                    className="sa-settings-input sa-settings-input--compact"
                    type="number"
                    min={0}
                    max={100}
                    value={form.allocation[variant] ?? 0}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        allocation: {
                          ...current.allocation,
                          [variant]: Number(event.target.value || 0),
                        },
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="control-ghost-button"
                    onClick={() => setForm((current) => removeVariant(current, index, variant))}
                    disabled={form.variants.length <= 1}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="control-secondary-link"
              onClick={() => {
                const nextVariants = [...form.variants, `variant-${form.variants.length}`];
                setForm((current) => ({
                  ...current,
                  variants: nextVariants,
                  allocation: normalizeAllocations(nextVariants, current.allocation),
                }));
              }}
            >
              Add variant
            </button>
          </section>

          {selectedFlag ? (
            <section className="sa-settings-flag-stats">
              <div className="sa-settings-stat-row">
                <Badge variant="info">
                  {selectedFlag.stats?.totalVisitors?.toLocaleString() ?? '0'}
                </Badge>
                <span>Visitors tracked</span>
              </div>
              <div className="sa-settings-stat-row">
                <Badge variant="accent">
                  {selectedFlag.stats?.totalConversions?.toLocaleString() ?? '0'}
                </Badge>
                <span>Conversions tracked</span>
              </div>
              <div className="sa-settings-stat-row">
                <Badge variant="success">{selectedFlag.conversionRateLabel ?? '0%'}</Badge>
                <span>Observed conversion rate</span>
              </div>
            </section>
          ) : null}

          <div className="sa-settings-form-footer">
            <div className="sa-settings-form-actions">
              {selectedFlag ? (
                <button type="button" className="control-ghost-button" onClick={onRequestDelete}>
                  Delete flag
                </button>
              ) : null}
              <button
                type="button"
                className="control-ghost-button"
                onClick={() => setForm(buildFeatureFlagFormState(selectedFlag))}
              >
                Reset
              </button>
            </div>
            <FormSubmitButton className="control-primary-link" pendingLabel="Saving flag...">
              {selectedFlag ? 'Save changes' : 'Create flag'}
            </FormSubmitButton>
          </div>
        </form>
      </section>

      <AlertDialog
        open={showDeleteDialog}
        onClose={onCloseDeleteDialog}
        onConfirm={onConfirmDelete}
        title="Delete feature flag"
        description="This removes the flag and its rollout definition from the workspace. Historical analytics remain in logs, but operators will lose the control surface entry."
        confirmLabel="Delete flag"
        cancelLabel="Keep flag"
        typeToConfirm={selectedFlag?.key}
        destructive
      />
    </>
  );
}
