'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  SETTINGS_IDLE_STATE,
  saveAgeRangesAction,
  savePickupZonesAction,
  saveReusableDatePlansAction,
  saveSeasonPresetsAction,
  type SettingsMutationState,
} from '@/app/(protected)/settings/actions';
import {
  InlineRepeaterTable,
  type ColumnDef,
  type RowData,
} from '@/components/workspace/inline-repeater-table';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';
import { useToast } from '@/components/workspace/toast';

import type {
  SuperAdminAgeRange,
  SuperAdminPickupZone,
  SuperAdminReusableDatePlan,
  SuperAdminSeasonPreset,
} from '@sealand/validation';

const pickupZoneColumns: ColumnDef[] = [
  { key: 'key', label: 'Zone key', type: 'text', placeholder: 'besiktas-shore' },
  { key: 'label', label: 'Label', type: 'text', placeholder: 'Besiktas Shore' },
  {
    key: 'mapLabel',
    label: 'Map location',
    type: 'text',
    placeholder: 'Kabatas Pier / Hotel cluster',
  },
  {
    key: 'mapMode',
    label: 'Map mode',
    type: 'select',
    options: [
      { value: 'pin', label: 'Center pin' },
      { value: 'polygon', label: 'Polygon' },
    ],
    width: '120px',
  },
  {
    key: 'mapGeometry',
    label: 'Map geometry',
    type: 'text',
    placeholder: 'Optional encoded geometry or map metadata',
  },
  {
    key: 'defaultSurcharge',
    label: 'Surcharge',
    type: 'number',
    min: 0,
    step: 0.01,
    width: '100px',
  },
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
    key: 'applicability',
    label: 'Applicability',
    type: 'select',
    options: [
      { value: 'date_range', label: 'Date range' },
      { value: 'monthly', label: 'Monthly' },
      { value: 'yearly', label: 'Yearly' },
    ],
    width: '120px',
  },
  { key: 'monthStart', label: 'From month', type: 'number', min: 1, max: 12, width: '90px' },
  { key: 'monthEnd', label: 'To month', type: 'number', min: 1, max: 12, width: '90px' },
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

const ageRangeColumns: ColumnDef[] = [
  {
    key: 'key',
    label: 'Band',
    type: 'select',
    options: [
      { value: 'adult', label: 'Adult' },
      { value: 'child', label: 'Child' },
      { value: 'infant', label: 'Infant' },
      { value: 'senior', label: 'Senior' },
      { value: 'youth', label: 'Youth' },
    ],
    width: '140px',
  },
  { key: 'label', label: 'Label', type: 'text', placeholder: 'Adult' },
  { key: 'minAge', label: 'Min age', type: 'number', min: 0, max: 120, width: '90px' },
  { key: 'maxAge', label: 'Max age', type: 'number', min: 0, max: 120, width: '90px' },
  {
    key: 'description',
    label: 'Description',
    type: 'text',
    placeholder: 'Optional note shown to ops',
  },
  { key: 'sortOrder', label: 'Order', type: 'number', min: 0, step: 1, width: '90px' },
  { key: 'isActive', label: 'Active', type: 'checkbox', width: '72px' },
];

const seasonPresetColumns: ColumnDef[] = [
  {
    key: 'key',
    label: 'Preset',
    type: 'select',
    options: [
      { value: 'winter', label: 'Winter' },
      { value: 'spring', label: 'Spring' },
      { value: 'summer', label: 'Summer' },
      { value: 'autumn', label: 'Autumn' },
    ],
    width: '140px',
  },
  { key: 'label', label: 'Label', type: 'text', placeholder: 'Summer' },
  { key: 'monthStart', label: 'From month', type: 'number', min: 1, max: 12, width: '90px' },
  { key: 'monthEnd', label: 'To month', type: 'number', min: 1, max: 12, width: '90px' },
  { key: 'sortOrder', label: 'Order', type: 'number', min: 0, step: 1, width: '90px' },
  { key: 'isActive', label: 'Active', type: 'checkbox', width: '72px' },
  {
    key: 'description',
    label: 'Description',
    type: 'text',
    placeholder: 'Optional operator note',
  },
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
    mapLabel: zone.mapLabel ?? '',
    mapMode: zone.mapMode ?? 'pin',
    mapGeometry: zone.mapGeometry ?? '',
    defaultSurcharge: zone.defaultSurcharge ?? '',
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
    applicability: plan.applicability ?? 'date_range',
    monthStart: plan.monthStart ?? '',
    monthEnd: plan.monthEnd ?? '',
    daysOfWeek: plan.daysOfWeek.join(','),
    sortOrder: plan.sortOrder,
    isActive: plan.isActive,
  }));
}

function toAgeRangeRows(ageRanges: SuperAdminAgeRange[]): RowData[] {
  return ageRanges.map((ageRange, index) => ({
    id: `age-range-${index + 1}`,
    key: ageRange.id,
    label: ageRange.label,
    minAge: ageRange.minAge ?? '',
    maxAge: ageRange.maxAge ?? '',
    description: ageRange.description ?? '',
    isActive: ageRange.isActive,
    sortOrder: ageRange.sortOrder,
  }));
}

function toSeasonPresetRows(presets: SuperAdminSeasonPreset[]): RowData[] {
  return presets.map((preset, index) => ({
    id: `season-preset-${index + 1}`,
    key: preset.id,
    label: preset.label,
    monthStart: preset.monthStart,
    monthEnd: preset.monthEnd,
    description: preset.description ?? '',
    isActive: preset.isActive,
    sortOrder: preset.sortOrder,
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
          duplicating pickup questions. Store map location context and optional default surcharges
          here for consistent checkout behavior.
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

export function SeasonPlansEditor({ plans }: { plans: SuperAdminReusableDatePlan[] }) {
  const [rows, setRows] = useState<RowData[]>(() => toDatePlanRows(plans));
  const [state, action] = useActionState(saveReusableDatePlansAction, SETTINGS_IDLE_STATE);

  useActionFeedback(state);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{plans.length} season plan(s)</h2>
          <p>
            Season plans define date coverage only. Time slots and capacity remain option-level.
          </p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <InlineRepeaterTable
          name="datePlans"
          value={rows}
          onChange={setRows}
          columns={datePlanColumns}
          addLabel="Add season plan"
          emptyMessage="No season plans configured."
        />
        <p className="field-hint">
          Enter days as weekday codes like `MO,TU,WE`. Leave the days field empty to cover every day
          inside the date window. Use applicability and month columns for monthly or yearly reuse.
        </p>
        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton className="control-primary-link" pendingLabel="Saving season plans...">
            Save season plans
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}

export function ReusableDatePlansEditor({ plans }: { plans: SuperAdminReusableDatePlan[] }) {
  return <SeasonPlansEditor plans={plans} />;
}

export function AgeRangesEditor({ ageRanges }: { ageRanges: SuperAdminAgeRange[] }) {
  const [rows, setRows] = useState<RowData[]>(() => toAgeRangeRows(ageRanges));
  const [state, action] = useActionState(saveAgeRangesAction, SETTINGS_IDLE_STATE);

  useActionFeedback(state);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{ageRanges.length} age range(s)</h2>
          <p>Global traveler age bands reused by option pricing and traveler category setup.</p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <InlineRepeaterTable
          name="ageRanges"
          value={rows}
          onChange={setRows}
          columns={ageRangeColumns}
          addLabel="Add age range"
          emptyMessage="No age ranges configured."
        />
        <p className="field-hint">
          Use the fixed traveler bands only: adult, child, infant, senior, and youth.
        </p>
        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton className="control-primary-link" pendingLabel="Saving age ranges...">
            Save age ranges
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}

export function SeasonPresetsEditor({ presets }: { presets: SuperAdminSeasonPreset[] }) {
  const [rows, setRows] = useState<RowData[]>(() => toSeasonPresetRows(presets));
  const [state, action] = useActionState(saveSeasonPresetsAction, SETTINGS_IDLE_STATE);

  useActionFeedback(state);

  return (
    <section className="workspace-panel sa-settings-editor-panel">
      <header className="cp-section-header">
        <div>
          <h2>{presets.length} season preset(s)</h2>
          <p>Reusable seasonal windows for winter, spring, summer, and autumn planning.</p>
        </div>
      </header>

      <form action={action} className="studio-form sa-settings-form">
        <InlineRepeaterTable
          name="seasonPresets"
          value={rows}
          onChange={setRows}
          columns={seasonPresetColumns}
          addLabel="Add season preset"
          emptyMessage="No season presets configured."
        />
        <p className="field-hint">
          Keep presets generic. Option-level schedule and slot execution still stays in Option
          Studio.
        </p>
        <div className="sa-settings-form-footer">
          <FormMessage state={state} />
          <FormSubmitButton
            className="control-primary-link"
            pendingLabel="Saving season presets..."
          >
            Save season presets
          </FormSubmitButton>
        </div>
      </form>
    </section>
  );
}
