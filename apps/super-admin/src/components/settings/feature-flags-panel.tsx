'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  createFeatureFlagAction,
  deleteFeatureFlagAction,
  SETTINGS_IDLE_STATE,
  updateFeatureFlagAction,
} from '@/app/(protected)/settings/actions';
import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { useToast } from '@/components/workspace/toast';
import { buildFeatureFlagFormState } from './settings-config';
import { FeatureFlagEditor } from './feature-flag-editor';
import { FeatureFlagList } from './feature-flag-list';
import { NEW_FLAG_ID, type FeatureFlagsData } from './feature-flags-shared';

function normalizeMessage(message: string | null | undefined) {
  return typeof message === 'string' ? message.trim() : '';
}

interface FeatureFlagsPanelProps {
  featureFlags: FeatureFlagsData | null;
}

export function FeatureFlagsPanel({ featureFlags }: FeatureFlagsPanelProps) {
  const router = useRouter();
  const toast = useToast();
  const { trackAction } = useSuperAdminTelemetry();
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(
    featureFlags?.flags[0]?.id ?? NEW_FLAG_ID
  );
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [createState, createAction] = useActionState(createFeatureFlagAction, SETTINGS_IDLE_STATE);
  const [updateState, updateAction] = useActionState(updateFeatureFlagAction, SETTINGS_IDLE_STATE);
  const [deleteState, deleteAction] = useActionState(deleteFeatureFlagAction, SETTINGS_IDLE_STATE);
  const handledCreateState = useRef('');
  const handledUpdateState = useRef('');
  const handledDeleteState = useRef('');

  const flags = useMemo(() => featureFlags?.flags ?? [], [featureFlags]);
  const selectedFlag =
    selectedFlagId === NEW_FLAG_ID
      ? null
      : (flags.find((flag) => flag.id === selectedFlagId) ?? null);
  const [form, setForm] = useState(() => buildFeatureFlagFormState(selectedFlag));

  useEffect(() => {
    setForm(buildFeatureFlagFormState(selectedFlag));
  }, [selectedFlag]);

  useEffect(() => {
    if (createState.status === 'idle') return;

    const message = normalizeMessage(createState.message);
    const signature = `${createState.status}:${message}`;
    if (handledCreateState.current === signature) return;
    handledCreateState.current = signature;

    if (createState.status === 'success') {
      if (message) {
        toast.success(message);
      }
      trackAction('feature_flag_created', {
        variants: form.variants.length,
      });
      setSelectedFlagId(NEW_FLAG_ID);
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [createState.message, createState.status, form.variants.length, router, toast, trackAction]);

  useEffect(() => {
    if (updateState.status === 'idle') return;

    const message = normalizeMessage(updateState.message);
    const signature = `${updateState.status}:${message}`;
    if (handledUpdateState.current === signature) return;
    handledUpdateState.current = signature;

    if (updateState.status === 'success') {
      if (message) {
        toast.success(message);
      }
      trackAction('feature_flag_updated', {
        flagKey: selectedFlag?.key ?? form.key,
        variants: form.variants.length,
      });
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [
    form.key,
    form.variants.length,
    router,
    selectedFlag?.key,
    toast,
    trackAction,
    updateState.message,
    updateState.status,
  ]);

  useEffect(() => {
    if (deleteState.status === 'idle') return;

    const message = normalizeMessage(deleteState.message);
    const signature = `${deleteState.status}:${message}`;
    if (handledDeleteState.current === signature) return;
    handledDeleteState.current = signature;

    if (deleteState.status === 'success') {
      if (message) {
        toast.success(message);
      }
      trackAction('feature_flag_deleted', {
        flagKey: selectedFlag?.key ?? null,
      });
      setShowDeleteDialog(false);
      setSelectedFlagId(flags.find((flag) => flag.id !== selectedFlag?.id)?.id ?? NEW_FLAG_ID);
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [deleteState.message, deleteState.status, flags, router, selectedFlag, toast, trackAction]);

  const totalAllocation = useMemo(
    () => Object.values(form.allocation).reduce((sum, value) => sum + value, 0),
    [form.allocation]
  );

  return (
    <section className="sa-settings-flags-grid">
      <FeatureFlagList
        featureFlags={featureFlags}
        selectedFlagId={selectedFlagId}
        onSelect={setSelectedFlagId}
        onCreateNew={() => {
          setSelectedFlagId(NEW_FLAG_ID);
          setForm(buildFeatureFlagFormState(null));
        }}
      />

      <FeatureFlagEditor
        selectedFlag={selectedFlag}
        form={form}
        setForm={setForm}
        totalAllocation={totalAllocation}
        formAction={selectedFlag ? updateAction : createAction}
        onRequestDelete={() => setShowDeleteDialog(true)}
        showDeleteDialog={showDeleteDialog}
        onCloseDeleteDialog={() => setShowDeleteDialog(false)}
        onConfirmDelete={() => {
          const payload = new FormData();
          if (selectedFlag) {
            payload.set('flagId', selectedFlag.id);
          }
          void deleteAction(payload);
        }}
      />
    </section>
  );
}
