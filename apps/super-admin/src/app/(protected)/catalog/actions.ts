'use server';

import {
  normalizeMultilineInput,
  superAdminOptionStudioCreateSchema,
  superAdminOptionStudioUpdateSchema,
  superAdminTourQuickActionSchema,
  superAdminTourReleaseActionSchema,
  superAdminTourStudioCreateSchema,
  superAdminTourStudioUpdateSchema,
} from '@sealand/validation';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';

export interface StudioMutationState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

interface PayloadBuildSuccess<T> {
  ok: true;
  payload: T;
}

interface PayloadBuildFailure {
  ok: false;
  message: string;
}

function parseOptionalNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1';
}

function parseOptionalText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : null;
}

function parseOptionalJsonField(
  value: FormDataEntryValue | null,
  label: string
): PayloadBuildSuccess<unknown | null> | PayloadBuildFailure {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { ok: true, payload: null };
  }

  try {
    return {
      ok: true,
      payload: JSON.parse(value),
    };
  } catch {
    return {
      ok: false,
      message: `${label} must be valid JSON.`,
    };
  }
}

function buildTourPayload(
  formData: FormData
): PayloadBuildSuccess<Record<string, unknown>> | PayloadBuildFailure {
  const itinerary = parseOptionalJsonField(formData.get('itinerary'), 'Itinerary');
  if (!itinerary.ok) return itinerary;

  const bookingQuestions = parseOptionalJsonField(
    formData.get('bookingQuestions'),
    'Booking questions'
  );
  if (!bookingQuestions.ok) return bookingQuestions;

  const addons = parseOptionalJsonField(formData.get('addons'), 'Add-ons');
  if (!addons.ok) return addons;

  const guideInfo = parseOptionalJsonField(formData.get('guideInfo'), 'Guide info');
  if (!guideInfo.ok) return guideInfo;

  const meetingInfo = parseOptionalJsonField(formData.get('meetingInfo'), 'Meeting & pickup');
  if (!meetingInfo.ok) return meetingInfo;

  const tourContent = parseOptionalJsonField(formData.get('tourContent'), 'Tour content');
  if (!tourContent.ok) return tourContent;

  const durationParams = parseOptionalJsonField(formData.get('durationParams'), 'Duration params');
  if (!durationParams.ok) return durationParams;

  return {
    ok: true,
    payload: {
      title: formData.get('title'),
      slug: parseOptionalText(formData.get('slug')),
      subtitle: parseOptionalText(formData.get('subtitle')),
      status: formData.get('status'),
      price: formData.get('price'),
      adultPrice: parseOptionalNumber(formData.get('adultPrice')),
      childPrice: parseOptionalNumber(formData.get('childPrice')),
      infantPrice: parseOptionalNumber(formData.get('infantPrice')),
      adultDiscount: parseOptionalNumber(formData.get('adultDiscount')),
      childDiscount: parseOptionalNumber(formData.get('childDiscount')),
      infantDiscount: parseOptionalNumber(formData.get('infantDiscount')),
      basePriceDiscount: parseOptionalNumber(formData.get('basePriceDiscount')),
      otaPrice: parseOptionalNumber(formData.get('otaPrice')),
      durationText: parseOptionalText(formData.get('durationText')),
      durationHours: parseOptionalNumber(formData.get('durationHours')),
      pricingType: formData.get('pricingType'),
      currency: formData.get('currency'),
      capacity: formData.get('capacity'),
      mainImage: parseOptionalText(formData.get('mainImage')),
      videoUrl: parseOptionalText(formData.get('videoUrl')),
      verticalVideo: parseOptionalText(formData.get('verticalVideo')),
      sideImages: normalizeMultilineInput(formData.get('sideImages')),
      gallery: normalizeMultilineInput(formData.get('gallery')),
      badge: parseOptionalText(formData.get('badge')),
      customTag: parseOptionalText(formData.get('customTag')),
      isFeatured: parseCheckbox(formData.get('isFeatured')),
      isGroupPackage: parseCheckbox(formData.get('isGroupPackage')),
      packageTourIds: normalizeMultilineInput(formData.get('packageTourIds')),
      comboDiscount: parseOptionalNumber(formData.get('comboDiscount')),
      categoryId: parseOptionalText(formData.get('categoryId')),
      locationId: parseOptionalText(formData.get('locationId')),
      startDate: parseOptionalText(formData.get('startDate')),
      endDate: parseOptionalText(formData.get('endDate')),
      description: parseOptionalText(formData.get('description')),
      highlights: normalizeMultilineInput(formData.get('highlights')),
      includes: normalizeMultilineInput(formData.get('includes')),
      excludes: normalizeMultilineInput(formData.get('excludes')),
      importantInfo: normalizeMultilineInput(formData.get('importantInfo')),
      itinerary: itinerary.payload,
      bookingQuestions: bookingQuestions.payload,
      addons: addons.payload,
      guideInfo: guideInfo.payload,
      meetingInfo: meetingInfo.payload,
      tourContent: tourContent.payload,
      durationParams: durationParams.payload,
    },
  };
}

function buildOptionPayload(
  formData: FormData
): PayloadBuildSuccess<Record<string, unknown>> | PayloadBuildFailure {
  const meetingOverride = parseOptionalJsonField(
    formData.get('meetingOverride'),
    'Meeting override'
  );
  if (!meetingOverride.ok) return meetingOverride;

  const pricingTiers = parseOptionalJsonField(formData.get('pricingTiers'), 'Pricing tiers');
  if (!pricingTiers.ok) return pricingTiers;

  return {
    ok: true,
    payload: {
      tourId: formData.get('tourId'),
      title: formData.get('title'),
      description: parseOptionalText(formData.get('description')),
      status: formData.get('status'),
      price: formData.get('price'),
      childPrice: parseOptionalNumber(formData.get('childPrice')),
      originalPrice: parseOptionalNumber(formData.get('originalPrice')),
      discountPct: parseOptionalNumber(formData.get('discountPct')),
      pricingType: formData.get('pricingType'),
      isDefault: parseCheckbox(formData.get('isDefault')),
      isPopular: parseCheckbox(formData.get('isPopular')),
      reserveNowPay: parseCheckbox(formData.get('reserveNowPay')),
      greetingLang: parseOptionalText(formData.get('greetingLang')),
      meetingPoint: parseOptionalText(formData.get('meetingPoint')),
      cancellationHrs: parseOptionalNumber(formData.get('cancellationHrs')),
      sortOrder: parseOptionalNumber(formData.get('sortOrder')),
      availabilityNote: parseOptionalText(formData.get('availabilityNote')),
      languages: normalizeMultilineInput(formData.get('languages')),
      timeSlots: normalizeMultilineInput(formData.get('timeSlots')),
      summaryBullets: normalizeMultilineInput(formData.get('summaryBullets')),
      meetingOverride: meetingOverride.payload,
      pricingTiers: pricingTiers.payload ?? [],
    },
  };
}

function revalidateCatalogPaths(tourId?: string | null, optionId?: string | null) {
  revalidatePath('/');
  revalidatePath('/overview');
  revalidatePath('/catalog/tours');
  revalidatePath('/catalog/options');
  revalidatePath('/governance/releases');
  revalidatePath('/governance/audit');
  revalidatePath('/releases');
  revalidatePath('/audit');

  if (tourId) {
    revalidatePath(`/catalog/tours/${tourId}`);
    revalidatePath(`/catalog/tours/${tourId}/preview`);
    revalidatePath(`/catalog/options?tour=${tourId}`);
  }

  if (optionId) {
    revalidatePath(`/catalog/options/${optionId}`);
  }
}

export async function createTourStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const payload = buildTourPayload(formData);

  if (!payload.ok) {
    return {
      status: 'error',
      message: payload.message,
    };
  }

  const parsed = superAdminTourStudioCreateSchema.safeParse(payload.payload);

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Tour form validation failed.',
    };
  }

  try {
    const created = await fetchAdminGateway<{ id: string }>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify({
        ...parsed.data,
        slug: parsed.data.slug || undefined,
      }),
    });

    revalidateCatalogPaths(created.id);
    redirect(`/catalog/tours/${created.id}`);
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The new tour could not be created right now.',
    };
  }
}

export async function updateTourStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const payload = buildTourPayload(formData);

  if (!payload.ok) {
    return {
      status: 'error',
      message: payload.message,
    };
  }

  const parsed = superAdminTourStudioUpdateSchema.safeParse({
    tourId: formData.get('tourId'),
    ...payload.payload,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Tour form validation failed.',
    };
  }

  try {
    await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...parsed.data,
        slug: parsed.data.slug || undefined,
        tourId: undefined,
      }),
    });

    revalidateCatalogPaths(parsed.data.tourId);

    return {
      status: 'success',
      message: 'Tour studio changes saved to the shared admin gateway.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The tour update could not be saved right now.',
    };
  }
}

export async function createOptionStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const payload = buildOptionPayload(formData);

  if (!payload.ok) {
    return {
      status: 'error',
      message: payload.message,
    };
  }

  const parsed = superAdminOptionStudioCreateSchema.safeParse(payload.payload);

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Option form validation failed.',
    };
  }

  try {
    const created = await fetchAdminGateway<{ id: string }>(
      `/api/admin/tours/${parsed.data.tourId}/options`,
      {
        method: 'POST',
        body: JSON.stringify({
          ...parsed.data,
          sortOrder: parsed.data.sortOrder ?? undefined,
        }),
      }
    );

    revalidateCatalogPaths(parsed.data.tourId, created.id);
    redirect(`/catalog/options/${created.id}?tour=${parsed.data.tourId}`);
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The option could not be created right now.',
    };
  }
}

export async function updateOptionStudioAction(
  _previousState: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const payload = buildOptionPayload(formData);

  if (!payload.ok) {
    return {
      status: 'error',
      message: payload.message,
    };
  }

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    optionId: formData.get('optionId'),
    ...payload.payload,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Option form validation failed.',
    };
  }

  try {
    await fetchAdminGateway(
      `/api/admin/tours/${parsed.data.tourId}/options/${parsed.data.optionId}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          ...parsed.data,
          sortOrder: parsed.data.sortOrder ?? undefined,
          tourId: undefined,
          optionId: undefined,
        }),
      }
    );

    revalidateCatalogPaths(parsed.data.tourId, parsed.data.optionId);

    return {
      status: 'success',
      message: 'Option changes saved to the shared admin gateway.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The option update could not be saved right now.',
    };
  }
}

export async function updateTourQuickAction(formData: FormData) {
  const parsed = superAdminTourQuickActionSchema.safeParse({
    tourId: formData.get('tourId'),
    action: formData.get('action'),
  });

  if (!parsed.success) {
    return;
  }

  if (parsed.data.action === 'duplicate') {
    const detail = await fetchAdminGateway<Record<string, unknown>>(
      `/api/admin/tours/${parsed.data.tourId}`
    );
    const clonedTitle = typeof detail.title === 'string' ? `${detail.title} (Copy)` : 'Copied tour';

    const created = await fetchAdminGateway<{ id: string }>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify({
        ...detail,
        title: clonedTitle,
        slug: undefined,
        status: 'draft',
        isFeatured: false,
      }),
    });

    revalidateCatalogPaths(created.id);
    redirect(`/catalog/tours/${created.id}`);
  }

  const nextStatus =
    parsed.data.action === 'archive'
      ? 'inactive'
      : parsed.data.action === 'unarchive' || parsed.data.action === 'mark-active'
        ? 'active'
        : 'draft';

  await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: nextStatus }),
  });

  revalidateCatalogPaths(parsed.data.tourId);
}

export async function updateTourReleaseAction(formData: FormData) {
  const parsed = superAdminTourReleaseActionSchema.safeParse({
    tourId: formData.get('tourId'),
    action: formData.get('action'),
    changeNote: formData.get('changeNote'),
    scheduledFor: formData.get('scheduledFor'),
  });

  if (!parsed.success) {
    return;
  }

  await fetchAdminGateway(`/api/admin/tours/${parsed.data.tourId}/release`, {
    method: 'POST',
    body: JSON.stringify({
      action: parsed.data.action,
      changeNote: parsed.data.changeNote || null,
      scheduledFor: parsed.data.scheduledFor || null,
    }),
  });

  revalidateCatalogPaths(parsed.data.tourId);
}

export async function applyCatalogVersionAction(formData: FormData) {
  const versionId = formData.get('versionId');
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');
  const changeNote = formData.get('changeNote');

  if (typeof versionId !== 'string' || versionId.trim().length === 0) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/versions/${versionId}/apply`, {
    method: 'POST',
    body: JSON.stringify({
      changeNote:
        typeof changeNote === 'string' && changeNote.trim().length > 0 ? changeNote.trim() : null,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim().length > 0 ? tourId : null,
    typeof optionId === 'string' && optionId.trim().length > 0 ? optionId : null
  );
}

export async function processScheduledCatalogReleasesAction(formData: FormData) {
  const rawLimit = formData.get('limit');
  const limit =
    typeof rawLimit === 'string' && rawLimit.trim().length > 0 ? Number(rawLimit) : undefined;
  const normalizedLimit = Number.isFinite(limit) ? Math.min(100, Math.max(1, Number(limit))) : 25;

  await fetchAdminGateway(`/api/admin/process-catalog-releases?limit=${normalizedLimit}`, {
    method: 'POST',
  });

  revalidateCatalogPaths();
}

export async function batchApproveCatalogVersionsAction(formData: FormData) {
  const versionIds = formData
    .getAll('versionId')
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
  const changeNoteRaw = formData.get('changeNote');
  const changeNote =
    typeof changeNoteRaw === 'string' && changeNoteRaw.trim().length > 0
      ? changeNoteRaw.trim()
      : null;

  if (!versionIds.length) {
    return;
  }

  await fetchAdminGateway('/api/admin/catalog/releases/batch-approve', {
    method: 'POST',
    body: JSON.stringify({ versionIds, changeNote }),
  });

  revalidateCatalogPaths();
}

function parseJsonAttributes(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function createChannelMappingAction(formData: FormData) {
  const entityType = formData.get('entityType');
  const entityId = formData.get('entityId');
  const parentEntityId = formData.get('parentEntityId');
  const channelCode = formData.get('channelCode');
  const externalRef = formData.get('externalRef');
  const mappingStatus = formData.get('mappingStatus');
  const readiness = formData.get('readiness');
  const notes = formData.get('notes');
  const attributes = parseJsonAttributes(formData.get('attributes'));
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (
    typeof entityType !== 'string' ||
    typeof entityId !== 'string' ||
    typeof channelCode !== 'string' ||
    typeof externalRef !== 'string' ||
    !entityType.trim() ||
    !entityId.trim() ||
    !channelCode.trim() ||
    !externalRef.trim()
  ) {
    return;
  }

  await fetchAdminGateway('/api/admin/catalog/channel-mappings', {
    method: 'POST',
    body: JSON.stringify({
      entityType: entityType.trim(),
      entityId: entityId.trim(),
      parentEntityId:
        typeof parentEntityId === 'string' && parentEntityId.trim() ? parentEntityId.trim() : null,
      channelCode: channelCode.trim(),
      externalRef: externalRef.trim(),
      mappingStatus:
        typeof mappingStatus === 'string' && mappingStatus.trim()
          ? mappingStatus.trim()
          : 'pending',
      readiness: typeof readiness === 'string' && readiness.trim() ? readiness.trim() : 'watch',
      notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
      attributes,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

export async function updateChannelMappingAction(formData: FormData) {
  const mappingId = formData.get('mappingId');
  const channelCode = formData.get('channelCode');
  const externalRef = formData.get('externalRef');
  const mappingStatus = formData.get('mappingStatus');
  const readiness = formData.get('readiness');
  const notes = formData.get('notes');
  const attributes = parseJsonAttributes(formData.get('attributes'));
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (typeof mappingId !== 'string' || !mappingId.trim()) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/channel-mappings/${mappingId.trim()}`, {
    method: 'PATCH',
    body: JSON.stringify({
      channelCode:
        typeof channelCode === 'string' && channelCode.trim() ? channelCode.trim() : undefined,
      externalRef:
        typeof externalRef === 'string' && externalRef.trim() ? externalRef.trim() : undefined,
      mappingStatus:
        typeof mappingStatus === 'string' && mappingStatus.trim()
          ? mappingStatus.trim()
          : undefined,
      readiness: typeof readiness === 'string' && readiness.trim() ? readiness.trim() : undefined,
      notes: typeof notes === 'string' ? notes : undefined,
      attributes,
    }),
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

export async function deleteChannelMappingAction(formData: FormData) {
  const mappingId = formData.get('mappingId');
  const tourId = formData.get('tourId');
  const optionId = formData.get('optionId');

  if (typeof mappingId !== 'string' || !mappingId.trim()) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/channel-mappings/${mappingId.trim()}`, {
    method: 'DELETE',
  });

  revalidateCatalogPaths(
    typeof tourId === 'string' && tourId.trim() ? tourId.trim() : null,
    typeof optionId === 'string' && optionId.trim() ? optionId.trim() : null
  );
}

export async function updateCatalogQaIssueAction(formData: FormData) {
  const issueId = formData.get('issueId');
  const status = formData.get('status');
  const resolutionNote = formData.get('resolutionNote');

  if (
    typeof issueId !== 'string' ||
    !issueId.trim() ||
    typeof status !== 'string' ||
    !status.trim()
  ) {
    return;
  }

  await fetchAdminGateway(`/api/admin/catalog/qa-issues/${issueId.trim()}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: status.trim(),
      resolutionNote:
        typeof resolutionNote === 'string' && resolutionNote.trim().length > 0
          ? resolutionNote.trim()
          : null,
    }),
  });

  revalidateCatalogPaths();
}
