'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  SETTINGS_IDLE_STATE,
  savePickupZonesAction,
  saveReusableDatePlansAction,
  type SettingsMutationState,
} from '@/app/(protected)/settings/actions';
import {
  InlineRepeaterTable,
  type ColumnDef,
  type RowData,
} from '@/components/workspace/inline-repeater-table';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { useToast } from '@/components/workspace/toast';

import type { SuperAdminPickupZone, SuperAdminReusableDatePlan } from '@sealand/validation';

const pickupZoneColumns: ColumnDef[] = [
  { key: 'key', label: 'Zone key', type: 'text', placeholder: 'besiktas-shore' },
  { key: 'label', label: 'Label', type: 'text', placeholder: 'Besiktas Shore' },
  {
    key: 'coverageNote',
    label: 'Coverage note',
    type: 'textarea',
    placeholder: 'Hotels and landmarks covered by this zone',
    rows: 2,
  },
  { key: 'sortOrder', label: 'Order', type: 'number', min: 0, step: 1, width: '90px' },
  { key: 'isActive', label: 'Active', type: 'checkbox', width: '72px' },
];

const datePlanColumns: ColumnDef[] = [
  { key: 'key', label: 'Plan key', type: 'text', placeholder: 'summer-2026' },
  { key: 'label', label: 'Label', type: 'text', placeholder: 'Summer 2026' },
  {
    key: 'description',
    label: 'Description',
    type: 'textarea',
    placeholder: 'Optional operator note',
    rows: 2,
  },
  { key: 'startDate', label: 'Start', type: 'text', placeholder: '2026-06-01', width: '120px' },
  { key: 'endDate', label: 'End', type: 'text', placeholder: '2026-09-30', width: '120px' },
  {
    key: 'daysOfWeek',
    label: 'Days',
    type: 'text',
    placeholder: 'MO,TU,WE,TH,FR,SA,SU',
    width: '180px',
  },
  { key: 'sortOrder', label: 'Order', type: 'number', min: 0, step: 1, width: '90px' },
  { key: 'isActive', label: 'Active', type: 'checkbox', width: '72px' },
];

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

function toPickupZoneRows(zones: SuperAdminPickupZone[]): RowData[] {
  return zones.map((zone, index) => ({
    id: `pickup-zone-${index + 1}`,
    key: zone.id,
    label: zone.label,
    coverageNote: zone.coverageNote ?? '',
    sortOrder: zone.sortOrder,
    isActive: zone.isActive,
  }));
}

function toDatePlanRows(plans: SuperAdminReusableDatePlan[]): RowData[] {
  return plans.map((plan, index) => ({
    id: `date-plan-${index + 1}`,
    key: plan.id,
    label: plan.label,
    description: plan.description ?? '',
    startDate: plan.startDate,
    endDate: plan.endDate ?? '',
    daysOfWeek: plan.daysOfWeek.join(','),
    sortOrder: plan.sortOrder,
    isActive: plan.isActive,
  }));
}

function useActionFeedback(state: SettingsMutationState) {
  const router = useRouter();
  const toast = useToast();
  const lastHandledState = useRef<string>('');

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
      router.refresh();
      return;
    }

    if (message) {
      toast.error(message);
    }
  }, [router, state.message, state.status, toast]);
}

export function PickupZonesEditor({ zones }: { zones: SuperAdminPickupZone[] }) {
  const [rows, setRows] = useState<RowData[]>(() => toPickupZoneRows(zones));
  const [state, action] = useActionState(savePickupZonesAction, SETTINGS_IDLE_STATE);

  useActionFeedback(state);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{zones.length} shared pickup zone(s)</h2>
          <p>These zones are reused by option pickup setup and drive checkout collection.</p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <InlineRepeaterTable
          name="pickupZones"
          value={rows}
          onChange={setRows}
          columns={pickupZoneColumns}
          addLabel="Add pickup zone"
          emptyMessage="No pickup zones configured."
        />
        <p className="field-hint">
          Use stable lowercase keys. Options will reference these shared zones instead of
          duplicating pickup questions.
        </p>
        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton className="control-primary-link" pendingLabel="Saving pickup zones...">
            Save pickup zones
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}

export function ReusableDatePlansEditor({ plans }: { plans: SuperAdminReusableDatePlan[] }) {
  const [rows, setRows] = useState<RowData[]>(() => toDatePlanRows(plans));
  const [state, action] = useActionState(saveReusableDatePlansAction, SETTINGS_IDLE_STATE);

  useActionFeedback(state);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{plans.length} reusable date plan(s)</h2>
          <p>These plans define date coverage only. Time slots and capacity remain option-level.</p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <InlineRepeaterTable
          name="datePlans"
          value={rows}
          onChange={setRows}
          columns={datePlanColumns}
          addLabel="Add date plan"
          emptyMessage="No reusable date plans configured."
        />
        <p className="field-hint">
          Enter days as weekday codes like `MO,TU,WE`. Leave the days field empty to cover every day
          inside the date window.
        </p>
        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton className="control-primary-link" pendingLabel="Saving date plans...">
            Save date plans
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}
