'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';

function parseOptionalNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseOptionalInt(value: FormDataEntryValue | null) {
  const parsed = parseOptionalNumber(value);
  return parsed === null ? null : Math.round(parsed);
}

function parseOptionalString(value: FormDataEntryValue | null) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function revalidatePricingPaths() {
  revalidatePath('/pricing-inventory/pricing-rules');
  revalidatePath('/pricing-inventory/availability');
  revalidatePath('/catalog/options');
  revalidatePath('/catalog/tours');
}

export async function createPricingRuleAction(formData: FormData) {
  const name = parseOptionalString(formData.get('name'));
  const type = parseOptionalString(formData.get('type'));
  const multiplier = parseOptionalNumber(formData.get('multiplier'));

  if (!name || !type || multiplier === null) {
    return;
  }

  await fetchAdminGateway('/api/admin/pricing-rules', {
    method: 'POST',
    body: JSON.stringify({
      name,
      type,
      multiplier,
      priority: parseOptionalInt(formData.get('priority')) ?? 0,
      tourId: parseOptionalString(formData.get('tourId')),
      isActive: formData.get('isActive') === 'on',
      startDate: parseOptionalString(formData.get('startDate')),
      endDate: parseOptionalString(formData.get('endDate')),
      minDaysBefore: parseOptionalInt(formData.get('minDaysBefore')),
      maxDaysBefore: parseOptionalInt(formData.get('maxDaysBefore')),
      minOccupancy: parseOptionalNumber(formData.get('minOccupancy')),
      minGroupSize: parseOptionalInt(formData.get('minGroupSize')),
      maxGroupSize: parseOptionalInt(formData.get('maxGroupSize')),
    }),
  });

  revalidatePricingPaths();
}

export async function updatePricingRuleAction(formData: FormData) {
  const ruleId = parseOptionalString(formData.get('ruleId'));
  if (!ruleId) {
    return;
  }

  await fetchAdminGateway(`/api/admin/pricing-rules/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: parseOptionalString(formData.get('name')),
      multiplier: parseOptionalNumber(formData.get('multiplier')),
      priority: parseOptionalInt(formData.get('priority')),
      isActive: formData.get('isActive') === 'on',
      startDate: parseOptionalString(formData.get('startDate')),
      endDate: parseOptionalString(formData.get('endDate')),
      minDaysBefore: parseOptionalInt(formData.get('minDaysBefore')),
      maxDaysBefore: parseOptionalInt(formData.get('maxDaysBefore')),
      minOccupancy: parseOptionalNumber(formData.get('minOccupancy')),
      minGroupSize: parseOptionalInt(formData.get('minGroupSize')),
      maxGroupSize: parseOptionalInt(formData.get('maxGroupSize')),
    }),
  });

  revalidatePricingPaths();
}

export async function deletePricingRuleAction(formData: FormData) {
  const ruleId = parseOptionalString(formData.get('ruleId'));
  if (!ruleId) {
    return;
  }

  await fetchAdminGateway(`/api/admin/pricing-rules/${ruleId}`, {
    method: 'DELETE',
  });

  revalidatePricingPaths();
}

export async function batchPricingRuleAction(formData: FormData) {
  const action = parseOptionalString(formData.get('action'));
  const ids = formData
    .getAll('ruleId')
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);

  if (!action || !ids.length) {
    return;
  }

  await fetchAdminGateway('/api/admin/pricing-rules', {
    method: 'PATCH',
    body: JSON.stringify({
      action,
      ids,
      priority: parseOptionalInt(formData.get('priority')),
    }),
  });

  revalidatePricingPaths();
}
