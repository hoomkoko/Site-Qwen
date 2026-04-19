'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import {
  saveSettingsGroupAction,
  SETTINGS_IDLE_STATE,
  type SettingsMutationState,
} from '@/app/(protected)/settings/actions';
import { Badge } from '@/components/ui/badge';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { useToast } from '@/components/workspace/toast';
import {
  SETTINGS_FIELDS_BY_TAB,
  type ManagedSettingKey,
  type SettingsTabId,
} from './settings-config';

type ManagedSettingsTabId = Exclude<SettingsTabId, 'feature-flags'>;

export interface SettingRecord {
  key: string;
  label: string;
  description: string;
  source: string;
  envVar: string | null;
  isPublic: boolean;
  value: string;
  updatedAt: string;
}

interface SettingsSectionFormProps {
  tab: ManagedSettingsTabId;
  settingsByKey: Partial<Record<ManagedSettingKey, SettingRecord>>;
}

function normalizeMessage(message: string | null | undefined) {
  return typeof message === 'string' ? message.trim() : '';
}

function FormMessage({ state }: { state: SettingsMutationState }) {
  const message = normalizeMessage(state.message);
  if (state.status === 'idle' || message.length === 0) return null;

  return (
    <p className="sa-settings-form-message" data-status={state.status}>
      {message}
    </p>
  );
}

export function SettingsSectionForm({ tab, settingsByKey }: SettingsSectionFormProps) {
  const router = useRouter();
  const toast = useToast();
  const { trackAction } = useSuperAdminTelemetry();
  const [state, action] = useActionState(saveSettingsGroupAction, SETTINGS_IDLE_STATE);
  const lastHandledState = useRef<string>('');
  const fields = SETTINGS_FIELDS_BY_TAB[tab];

  useEffect(() => {
    if (state.status === 'idle') return;

    const message = normalizeMessage(state.message);
    const signature = `${state.status}:${message}`;
    if (lastHandledState.current === signature) return;
    lastHandledState.current = signature;

    if (state.status === 'success') {
      if (message) {
        toast.success(message);
      }
      trackAction('settings_group_saved', {
        group: tab,
        changedFields: fields.length,
      });
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [fields.length, router, state.message, state.status, tab, toast, trackAction]);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{fields.length} managed values</h2>
          <p>Save this tab independently without overwriting the rest of the workspace.</p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <input type="hidden" name="group" value={tab} />

        <div className="sa-settings-field-grid">
          {fields.map((field) => {
            const setting = settingsByKey[field.key];
            const disabled = setting?.source === 'environment';
            const inputType = field.input ?? 'text';

            return (
              <section key={field.key} className="sa-settings-field-card">
                <div className="sa-settings-field-head">
                  <div>
                    <label htmlFor={`settings-${field.key}`} className="sa-settings-field-label">
                      {field.label}
                    </label>
                    <p className="sa-settings-field-copy">{field.description}</p>
                  </div>
                  <div className="sa-settings-field-badges">
                    <Badge variant={setting?.isPublic ? 'accent' : 'neutral'}>
                      {setting?.isPublic ? 'Public' : 'Internal'}
                    </Badge>
                    <Badge variant={disabled ? 'warning' : 'success'}>
                      {disabled ? 'Env-backed' : 'Editable'}
                    </Badge>
                  </div>
                </div>

                {inputType === 'textarea' ? (
                  <textarea
                    id={`settings-${field.key}`}
                    name={field.key}
                    defaultValue={setting?.value ?? ''}
                    placeholder={field.placeholder}
                    disabled={disabled}
                    rows={5}
                    className="sa-settings-textarea"
                  />
                ) : (
                  <input
                    id={`settings-${field.key}`}
                    name={field.key}
                    type={inputType}
                    defaultValue={setting?.value ?? ''}
                    placeholder={field.placeholder}
                    disabled={disabled}
                    className="sa-settings-input"
                  />
                )}

                {disabled ? (
                  <input type="hidden" name={field.key} value={setting?.value ?? ''} />
                ) : null}

                <div className="sa-settings-field-meta">
                  <span>Updated {setting?.updatedAt ?? 'Unknown'}</span>
                  {setting?.envVar ? (
                    <span>{setting.envVar}</span>
                  ) : (
                    <span>Stored in admin settings</span>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton className="control-primary-link" pendingLabel="Saving settings...">
            Save {tab} settings
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}
