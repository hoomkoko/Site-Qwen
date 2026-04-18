'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

import type { AdminHomepageResponse } from '@sealand/admin-sdk';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

function parseOptionalText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function parseOptionalNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildRedirectPath(
  basePath: '/taxonomy/categories' | '/taxonomy/destinations',
  status: 'success' | 'error',
  message: string,
  selected?: string | null
) {
  const params = new URLSearchParams({
    taxonomyStatus: status,
    taxonomyMessage: message,
  });
  if (selected) params.set('selected', selected);
  return `${basePath}?${params.toString()}`;
}

function revalidateTaxonomySurfaces() {
  revalidatePath('/taxonomy/categories');
  revalidatePath('/taxonomy/destinations');
  revalidatePath('/tours');
  revalidatePath('/homepage');
}

async function getHomepageAdminState() {
  return fetchAdminGateway<AdminHomepageResponse>('/api/admin/homepage');
}

async function syncHomepageDestinationPlacement(input: {
  visibleDestinationIds?: string[];
  selectedId?: string | null;
  selectedVisibility?: 'visible' | 'hidden' | null;
  removeId?: string | null;
}) {
  const [homepage, destinationResponse] = await Promise.all([
    getHomepageAdminState(),
    fetchAdminGateway<{ destinations: Array<{ id: string; orderIndex?: number | null }> }>(
      '/api/destinations?page=1&limit=200'
    ),
  ]);

  const orderedIds = [...destinationResponse.destinations]
    .sort((left, right) => (left.orderIndex ?? 0) - (right.orderIndex ?? 0))
    .map((destination) => destination.id);

  const visibleIds = new Set(
    input.visibleDestinationIds ?? homepage.draftSnapshot?.visibleDestinationIds ?? []
  );

  if (input.selectedId && input.selectedVisibility === 'visible') {
    visibleIds.add(input.selectedId);
  }

  if (input.selectedId && input.selectedVisibility === 'hidden') {
    visibleIds.delete(input.selectedId);
  }

  if (input.removeId) {
    visibleIds.delete(input.removeId);
  }

  await fetchAdminGateway('/api/admin/homepage', {
    method: 'PUT',
    body: JSON.stringify({
      destinationOrderIds: input.removeId
        ? orderedIds.filter((id) => id !== input.removeId)
        : orderedIds,
      visibleDestinationIds: [...visibleIds].filter(
        (id) => !input.removeId || id !== input.removeId
      ),
    }),
  });
}

export async function createCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  try {
    await fetchAdminGateway('/api/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        slug: parseOptionalText(formData.get('slug')),
        color: parseOptionalText(formData.get('color')),
        image: parseOptionalText(formData.get('image')),
        description: parseOptionalText(formData.get('description')),
        isVisible: parseOptionalText(formData.get('visibility')) !== 'hidden',
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Category could not be created.';
    redirect(buildRedirectPath('/taxonomy/categories', 'error', message));
  }

  redirect(buildRedirectPath('/taxonomy/categories', 'success', 'Category created.'));
}

export async function updateCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const categoryId = parseOptionalText(formData.get('categoryId'));

  if (!categoryId) {
    redirect(buildRedirectPath('/taxonomy/categories', 'error', 'Category id is missing.'));
  }

  try {
    await fetchAdminGateway(`/api/categories/${categoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        slug: parseOptionalText(formData.get('slug')),
        color: parseOptionalText(formData.get('color')),
        image: parseOptionalText(formData.get('image')),
        description: parseOptionalText(formData.get('description')),
        isVisible: parseOptionalText(formData.get('visibility')) !== 'hidden',
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Category could not be updated.';
    redirect(buildRedirectPath('/taxonomy/categories', 'error', message, categoryId));
  }

  redirect(buildRedirectPath('/taxonomy/categories', 'success', 'Category updated.', categoryId));
}

export async function deleteCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const categoryId = parseOptionalText(formData.get('categoryId'));

  if (!categoryId) {
    redirect(buildRedirectPath('/taxonomy/categories', 'error', 'Category id is missing.'));
  }

  try {
    await fetchAdminGateway(`/api/categories/${categoryId}`, {
      method: 'DELETE',
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Category could not be deleted.';
    redirect(buildRedirectPath('/taxonomy/categories', 'error', message, categoryId));
  }

  redirect(buildRedirectPath('/taxonomy/categories', 'success', 'Category removed.'));
}

export async function createDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const visibility =
    parseOptionalText(formData.get('visibility')) === 'hidden' ? 'hidden' : 'visible';

  try {
    const created = await fetchAdminGateway<{ id: string }>('/api/destinations', {
      method: 'POST',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        image: parseOptionalText(formData.get('image')),
        tourCount: parseOptionalText(formData.get('tourCount')),
        langKey: parseOptionalText(formData.get('langKey')),
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    await syncHomepageDestinationPlacement({
      selectedId: created.id,
      selectedVisibility: visibility,
    });
    revalidateTaxonomySurfaces();
    redirect(
      buildRedirectPath('/taxonomy/destinations', 'success', 'Destination created.', created.id)
    );
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Destination could not be created.';
    redirect(buildRedirectPath('/taxonomy/destinations', 'error', message));
  }
}

export async function updateDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const destinationId = parseOptionalText(formData.get('destinationId'));
  const visibility =
    parseOptionalText(formData.get('visibility')) === 'hidden' ? 'hidden' : 'visible';

  if (!destinationId) {
    redirect(buildRedirectPath('/taxonomy/destinations', 'error', 'Destination id is missing.'));
  }

  try {
    await fetchAdminGateway(`/api/destinations/${destinationId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        image: parseOptionalText(formData.get('image')),
        tourCount: parseOptionalText(formData.get('tourCount')),
        langKey: parseOptionalText(formData.get('langKey')),
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    await syncHomepageDestinationPlacement({
      selectedId: destinationId,
      selectedVisibility: visibility,
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Destination could not be updated.';
    redirect(buildRedirectPath('/taxonomy/destinations', 'error', message, destinationId));
  }

  redirect(
    buildRedirectPath('/taxonomy/destinations', 'success', 'Destination updated.', destinationId)
  );
}

export async function deleteDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');

  const destinationId = parseOptionalText(formData.get('destinationId'));

  if (!destinationId) {
    redirect(buildRedirectPath('/taxonomy/destinations', 'error', 'Destination id is missing.'));
  }

  try {
    await fetchAdminGateway(`/api/destinations/${destinationId}`, {
      method: 'DELETE',
    });
    await syncHomepageDestinationPlacement({
      removeId: destinationId,
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Destination could not be deleted.';
    redirect(buildRedirectPath('/taxonomy/destinations', 'error', message, destinationId));
  }

  redirect(buildRedirectPath('/taxonomy/destinations', 'success', 'Destination removed.'));
}
