'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { SETTINGS_IDLE_STATE, toggleFeatureFlagAction } from '@/app/(protected)/settings/actions';
import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { Badge } from '@/components/ui/badge';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { useToast } from '@/components/workspace/toast';
import {
  deriveLifecycle,
  type FeatureFlagRecord,
  type FeatureFlagsData,
} from './feature-flags-shared';

function normalizeMessage(message: string | null | undefined) {
  return typeof message === 'string' ? message.trim() : '';
}

function FeatureFlagToggle({ flag }: { flag: FeatureFlagRecord }) {
  const router = useRouter();
  const toast = useToast();
  const { trackAction } = useSuperAdminTelemetry();
  const [state, action] = useActionState(toggleFeatureFlagAction, SETTINGS_IDLE_STATE);
  const lastHandledState = useRef('');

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
      trackAction('feature_flag_toggled', {
        flagKey: flag.key,
        nextState: flag.isActive ? 'inactive' : 'active',
      });
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [flag.isActive, flag.key, router, state.message, state.status, toast, trackAction]);

  return (
    <form action={action}>
      <input type="hidden" name="flagId" value={flag.id} />
      <input type="hidden" name="isActive" value={flag.isActive ? 'false' : 'true'} />
      <FormSubmitButton className="control-secondary-link" pendingLabel="Updating...">
        {flag.isActive ? 'Pause' : 'Activate'}
      </FormSubmitButton>
    </form>
  );
}

interface FeatureFlagListProps {
  featureFlags: FeatureFlagsData | null;
  selectedFlagId: string | null;
  onSelect: (flagId: string) => void;
  onCreateNew: () => void;
}

export function FeatureFlagList({
  featureFlags,
  selectedFlagId,
  onSelect,
  onCreateNew,
}: FeatureFlagListProps) {
  const flags = featureFlags?.flags ?? [];

  return (
    <aside className="workspace-panel sa-settings-flag-list">
      <div className="cp-section-header">
        <div>
          <h2>Flag registry</h2>
          <p>
            {featureFlags
              ? `${featureFlags.counts.active} active · ${featureFlags.counts.scheduled} scheduled · ${featureFlags.counts.expired} expired`
              : 'Feature flag service is currently unavailable.'}
          </p>
        </div>
        <button type="button" className="control-secondary-link" onClick={onCreateNew}>
          New flag
        </button>
      </div>

      {flags.length > 0 ? (
        <div className="sa-settings-flag-list-items" role="list">
          {flags.map((flag) => {
            const lifecycle = deriveLifecycle(flag);
            const selected = flag.id === selectedFlagId;

            return (
              <button
                key={flag.id}
                type="button"
                className="sa-settings-flag-list-item"
                data-active={selected ? 'true' : 'false'}
                onClick={() => onSelect(flag.id)}
              >
                <div>
                  <strong>{flag.name}</strong>
                  <span>{flag.key}</span>
                </div>
                <div className="sa-settings-flag-list-meta">
                  <Badge variant={lifecycle.variant}>{lifecycle.label}</Badge>
                  <span>{flag.updatedAtLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="sa-settings-rail-caption">No feature flags configured yet.</p>
      )}
    </aside>
  );
}

export { FeatureFlagToggle };
