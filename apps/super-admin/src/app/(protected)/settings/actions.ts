'use server';

import {
  superAdminAgeRangesSchema,
  superAdminSeasonPresetsSchema,
  superAdminPickupZonesSchema,
  superAdminReusableDatePlansSchema,
  superAdminFeatureFlagMutationSchema,
  superAdminSettingsUpdateSchema,
  type SuperAdminFeatureFlagMutationInput,
  type SuperAdminSettingsUpdateInput,
} from '@sealand/validation';
import { revalidatePath } from 'next/cache';

import { fetchAdminGateway, AdminGatewayError } from '@/lib/admin-gateway';
import {
  AGE_RANGES_SETTING_KEY,
  PICKUP_ZONES_SETTING_KEY,
  REUSABLE_DATE_PLANS_SETTING_KEY,
  SEASON_PRESETS_SETTING_KEY,
  serializeAgeRangesSetting,
  serializePickupZonesSetting,
  serializeReusableDatePlansSetting,
  serializeSeasonPresetsSetting,
} from '@/lib/operational-master-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { normalizeWeekdayCodes } from '@/lib/availability-rule-engine';
import { SETTINGS_FIELDS_BY_TAB, type SettingsTabId } from '@/components/settings/settings-config';

export interface SettingsMutationState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

const IDLE_STATE: SettingsMutationState = { status: 'idle', message: '' };

function revalidateSettingsSurface() {
  revalidatePath('/settings');
  revalidatePath('/settings/pickup-zones');
  revalidatePath('/settings/age-ranges');
  revalidatePath('/settings/season-plans');
  revalidatePath('/settings/date-plans');
  revalidatePath('/settings/season-presets');
  revalidatePath('/dashboard');
  revalidatePath('/tours');
}

function asString(value: FormDataEntryValue | null) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseJsonField<T>(value: FormDataEntryValue | null, fallback: T) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizePickupZoneRows(rows: unknown) {
  return parseJsonField<
    Array<{
      key?: string;
      label?: string;
      mapLabel?: string;
      mapMode?: string;
      mapGeometry?: string;
      defaultSurcharge?: number | string | null;
      coverageNote?: string;
      isActive?: boolean;
      sortOrder?: number | string;
    }>
  >(typeof rows === 'string' ? rows : null, []).map((row) => ({
    id: row.key ?? '',
    label: row.label ?? '',
    mapLabel: row.mapLabel ?? null,
    mapMode: row.mapMode === 'polygon' ? 'polygon' : 'pin',
    mapGeometry: row.mapGeometry ?? null,
    defaultSurcharge: row.defaultSurcharge ?? null,
    coverageNote: row.coverageNote ?? null,
    isActive: row.isActive ?? true,
    sortOrder: row.sortOrder ?? 0,
  }));
}

function normalizeReusableDatePlanRows(rows: unknown) {
  return parseJsonField<
    Array<{
      key?: string;
      label?: string;
      description?: string;
      startDate?: string;
      endDate?: string;
      applicability?: string;
      monthStart?: number | string | null;
      monthEnd?: number | string | null;
      daysOfWeek?: string;
      isActive?: boolean;
      sortOrder?: number | string;
    }>
  >(typeof rows === 'string' ? rows : null, []).map((row) => ({
    id: row.key ?? '',
    label: row.label ?? '',
    description: row.description ?? null,
    startDate: row.startDate ?? '',
    endDate: row.endDate ?? null,
    applicability: row.applicability ?? 'date_range',
    monthStart: row.monthStart ?? null,
    monthEnd: row.monthEnd ?? null,
    daysOfWeek: normalizeWeekdayCodes(row.daysOfWeek ?? ''),
    isActive: row.isActive ?? true,
    sortOrder: row.sortOrder ?? 0,
  }));
}

function normalizeAgeRangeRows(rows: unknown) {
  return parseJsonField<
    Array<{
      key?: string;
      label?: string;
      minAge?: number | string | null;
      maxAge?: number | string | null;
      description?: string;
      isActive?: boolean;
      sortOrder?: number | string;
    }>
  >(typeof rows === 'string' ? rows : null, []).map((row) => ({
    id: row.key ?? '',
    label: row.label ?? '',
    minAge: row.minAge ?? null,
    maxAge: row.maxAge ?? null,
    description: row.description ?? null,
    isActive: row.isActive ?? true,
    sortOrder: row.sortOrder ?? 0,
  }));
}

function normalizeSeasonPresetRows(rows: unknown) {
  return parseJsonField<
    Array<{
      key?: string;
      label?: string;
      description?: string;
      monthStart?: number | string;
      monthEnd?: number | string;
      isActive?: boolean;
      sortOrder?: number | string;
    }>
  >(typeof rows === 'string' ? rows : null, []).map((row) => ({
    id: row.key ?? '',
    label: row.label ?? '',
    description: row.description ?? null,
    monthStart: row.monthStart ?? '',
    monthEnd: row.monthEnd ?? '',
    isActive: row.isActive ?? true,
    sortOrder: row.sortOrder ?? 0,
  }));
}

function toIsoDateTime(value: string) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
}

function resolveManagedSettingsPayload(
  formData: FormData,
  keys: readonly string[]
): Partial<SuperAdminSettingsUpdateInput> | SettingsMutationState {
  const candidate = Object.fromEntries(keys.map((key) => [key, asString(formData.get(key))]));
  const parsed = superAdminSettingsUpdateSchema.partial().safeParse(candidate);

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Review the settings values and try again.',
    };
  }

  return parsed.data;
}

function isManagedSettingsTab(value: string): value is Exclude<SettingsTabId, 'feature-flags'> {
  return value in SETTINGS_FIELDS_BY_TAB;
}

export async function saveSettingsGroupAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const group = asString(formData.get('group'));
  if (!isManagedSettingsTab(group)) {
    return { status: 'error', message: 'Unknown settings group.' };
  }

  const keys = SETTINGS_FIELDS_BY_TAB[group].map((field) => field.key);
  const payload = resolveManagedSettingsPayload(formData, keys);
  if ('status' in payload) {
    return payload;
  }

  const groupPayload = Object.fromEntries(keys.map((key) => [key, payload[key]]));

  try {
    await fetchAdminGateway('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(groupPayload),
    });
    revalidateSettingsSurface();
    return {
      status: 'success',
      message: `${SETTINGS_FIELDS_BY_TAB[group].length} setting values saved.`,
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to save settings. Please try again.',
    };
  }
}

export async function savePickupZonesAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const parsed = superAdminPickupZonesSchema.safeParse(
    normalizePickupZoneRows(formData.get('pickupZones'))
  );

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Pickup zone values are invalid.',
    };
  }

  try {
    await fetchAdminGateway('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        [PICKUP_ZONES_SETTING_KEY]: serializePickupZonesSetting(parsed.data),
      }),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: `${parsed.data.length} pickup zone(s) saved.` };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to save pickup zones. Please try again.',
    };
  }
}

export async function saveReusableDatePlansAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const parsed = superAdminReusableDatePlansSchema.safeParse(
    normalizeReusableDatePlanRows(formData.get('datePlans'))
  );

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Season plan values are invalid.',
    };
  }

  try {
    await fetchAdminGateway('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        [REUSABLE_DATE_PLANS_SETTING_KEY]: serializeReusableDatePlansSetting(parsed.data),
      }),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: `${parsed.data.length} season plan(s) saved.` };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to save season plans. Please try again.',
    };
  }
}

export async function saveAgeRangesAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const parsed = superAdminAgeRangesSchema.safeParse(
    normalizeAgeRangeRows(formData.get('ageRanges'))
  );

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Age-range values are invalid.',
    };
  }

  try {
    await fetchAdminGateway('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        [AGE_RANGES_SETTING_KEY]: serializeAgeRangesSetting(parsed.data),
      }),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: `${parsed.data.length} age range(s) saved.` };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to save age ranges. Please try again.',
    };
  }
}

export async function saveSeasonPresetsAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const parsed = superAdminSeasonPresetsSchema.safeParse(
    normalizeSeasonPresetRows(formData.get('seasonPresets'))
  );

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Season preset values are invalid.',
    };
  }

  try {
    await fetchAdminGateway('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        [SEASON_PRESETS_SETTING_KEY]: serializeSeasonPresetsSetting(parsed.data),
      }),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: `${parsed.data.length} season preset(s) saved.` };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to save season presets. Please try again.',
    };
  }
}

function parseFeatureFlagPayload(
  formData: FormData
): SuperAdminFeatureFlagMutationInput | SettingsMutationState {
  const variants = parseJsonField<string[]>(formData.get('variantsJson'), []);
  const allocation = parseJsonField<Record<string, number>>(formData.get('allocationJson'), {});
  const candidate: SuperAdminFeatureFlagMutationInput = {
    key: asString(formData.get('key')),
    name: asString(formData.get('name')),
    description: asString(formData.get('description')) || null,
    variants,
    allocation,
    isActive: formData.get('isActive') === 'true',
    startDate: toIsoDateTime(asString(formData.get('startDate'))),
    endDate: toIsoDateTime(asString(formData.get('endDate'))),
  };
  const parsed = superAdminFeatureFlagMutationSchema.safeParse(candidate);

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Feature flag values are invalid.',
    };
  }

  return parsed.data;
}

export async function createFeatureFlagAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const payload = parseFeatureFlagPayload(formData);
  if ('status' in payload) {
    return payload;
  }

  try {
    await fetchAdminGateway('/api/admin/feature-flags', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: 'Feature flag created.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to create feature flag. Please try again.',
    };
  }
}

export async function updateFeatureFlagAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const flagId = asString(formData.get('flagId'));
  if (!flagId) {
    return { status: 'error', message: 'Feature flag id is required.' };
  }

  const payload = parseFeatureFlagPayload(formData);
  if ('status' in payload) {
    return payload;
  }

  try {
    await fetchAdminGateway(`/api/admin/feature-flags/${flagId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: 'Feature flag updated.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'Failed to update feature flag. Please try again.',
    };
  }
}

export async function toggleFeatureFlagAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const flagId = asString(formData.get('flagId'));
  if (!flagId) {
    return { status: 'error', message: 'Feature flag id is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/feature-flags/${flagId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        isActive: formData.get('isActive') === 'true',
      }),
    });
    revalidateSettingsSurface();
    return { status: 'success', message: 'Feature flag state updated.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError ? error.message : 'Failed to update feature flag state.',
    };
  }
}

export async function deleteFeatureFlagAction(
  _prev: SettingsMutationState,
  formData: FormData
): Promise<SettingsMutationState> {
  await requireSuperAdminSurfaceAccess('settings');

  const flagId = asString(formData.get('flagId'));
  if (!flagId) {
    return { status: 'error', message: 'Feature flag id is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/feature-flags/${flagId}`, {
      method: 'DELETE',
    });
    revalidateSettingsSurface();
    return { status: 'success', message: 'Feature flag deleted.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError ? error.message : 'Failed to delete feature flag.',
    };
  }
}

export { IDLE_STATE as SETTINGS_IDLE_STATE };
