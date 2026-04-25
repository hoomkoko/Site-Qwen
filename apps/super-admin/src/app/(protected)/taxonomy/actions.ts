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

function parseDestinationIsActive(formData: FormData) {
  return parseOptionalText(formData.get('status')) !== 'inactive';
}

function parseDestinationIsTop(formData: FormData) {
  const topState =
    parseOptionalText(formData.get('topState')) ?? parseOptionalText(formData.get('visibility'));

  return topState !== 'hidden' && topState !== 'not-top';
}

function buildRedirectPath(
  basePath: '/taxonomy' | '/taxonomy/categories' | '/taxonomy/destinations',
  status: 'success' | 'error',
  message: string,
  selected?: string | null,
  pane?: 'categories' | 'destinations'
) {
  const params = new URLSearchParams({
    taxonomyStatus: status,
    taxonomyMessage: message,
  });
  if (pane === 'categories' && selected) params.set('category', selected);
  if (pane === 'destinations' && selected) params.set('destination', selected);
  if (!pane && selected) params.set('selected', selected);
  if (basePath === '/taxonomy' && pane) params.set('pane', pane);
  return `${basePath}?${params.toString()}`;
}

function resolveTaxonomyReturn(
  formData: FormData,
  fallbackPath: '/taxonomy/categories' | '/taxonomy/destinations',
  pane: 'categories' | 'destinations'
) {
  return formData.get('returnTo') === 'split-pane'
    ? { path: '/taxonomy' as const, pane }
    : { path: fallbackPath, pane: undefined };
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
  const orderedIdSet = new Set(orderedIds);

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
        (id) => orderedIdSet.has(id) && (!input.removeId || id !== input.removeId)
      ),
    }),
  });
}

export async function createCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/categories', 'categories');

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
    redirect(buildRedirectPath(redirectTarget.path, 'error', message, null, redirectTarget.pane));
  }

  redirect(
    buildRedirectPath(
      redirectTarget.path,
      'success',
      'Category created.',
      null,
      redirectTarget.pane
    )
  );
}

export async function updateCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/categories', 'categories');

  const categoryId = parseOptionalText(formData.get('categoryId'));

  if (!categoryId) {
    redirect(
      buildRedirectPath(
        redirectTarget.path,
        'error',
        'Category id is missing.',
        null,
        redirectTarget.pane
      )
    );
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
    redirect(
      buildRedirectPath(redirectTarget.path, 'error', message, categoryId, redirectTarget.pane)
    );
  }

  redirect(
    buildRedirectPath(
      redirectTarget.path,
      'success',
      'Category updated.',
      categoryId,
      redirectTarget.pane
    )
  );
}

export async function deleteCategoryAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/categories', 'categories');

  const categoryId = parseOptionalText(formData.get('categoryId'));

  if (!categoryId) {
    redirect(
      buildRedirectPath(
        redirectTarget.path,
        'error',
        'Category id is missing.',
        null,
        redirectTarget.pane
      )
    );
  }

  try {
    await fetchAdminGateway(`/api/categories/${categoryId}`, {
      method: 'DELETE',
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Category could not be deleted.';
    redirect(
      buildRedirectPath(redirectTarget.path, 'error', message, categoryId, redirectTarget.pane)
    );
  }

  redirect(
    buildRedirectPath(
      redirectTarget.path,
      'success',
      'Category removed.',
      null,
      redirectTarget.pane
    )
  );
}

export async function createDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/destinations', 'destinations');

  const isActive = parseDestinationIsActive(formData);
  const isTop = isActive && parseDestinationIsTop(formData);

  try {
    const created = await fetchAdminGateway<{ id: string }>('/api/destinations', {
      method: 'POST',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        slug: parseOptionalText(formData.get('langKey')),
        description: parseOptionalText(formData.get('description')),
        image: parseOptionalText(formData.get('image')),
        tourCount: parseOptionalText(formData.get('tourCount')),
        langKey: parseOptionalText(formData.get('langKey')),
        isActive,
        isTop,
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    await syncHomepageDestinationPlacement({
      selectedId: created.id,
      selectedVisibility: isTop ? 'visible' : 'hidden',
    });
    revalidateTaxonomySurfaces();
    redirect(
      buildRedirectPath(
        redirectTarget.path,
        'success',
        'Destination created.',
        created.id,
        redirectTarget.pane
      )
    );
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Destination could not be created.';
    redirect(buildRedirectPath(redirectTarget.path, 'error', message, null, redirectTarget.pane));
  }
}

export async function updateDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/destinations', 'destinations');

  const destinationId = parseOptionalText(formData.get('destinationId'));
  const isActive = parseDestinationIsActive(formData);
  const isTop = isActive && parseDestinationIsTop(formData);

  if (!destinationId) {
    redirect(
      buildRedirectPath(
        redirectTarget.path,
        'error',
        'Destination id is missing.',
        null,
        redirectTarget.pane
      )
    );
  }

  try {
    await fetchAdminGateway(`/api/destinations/${destinationId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: parseOptionalText(formData.get('name')),
        slug: parseOptionalText(formData.get('langKey')),
        description: parseOptionalText(formData.get('description')),
        image: parseOptionalText(formData.get('image')),
        tourCount: parseOptionalText(formData.get('tourCount')),
        langKey: parseOptionalText(formData.get('langKey')),
        isActive,
        isTop,
        orderIndex: parseOptionalNumber(formData.get('orderIndex')) ?? 0,
      }),
    });
    await syncHomepageDestinationPlacement({
      selectedId: destinationId,
      selectedVisibility: isTop ? 'visible' : 'hidden',
    });
    revalidateTaxonomySurfaces();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Destination could not be updated.';
    redirect(
      buildRedirectPath(redirectTarget.path, 'error', message, destinationId, redirectTarget.pane)
    );
  }

  redirect(
    buildRedirectPath(
      redirectTarget.path,
      'success',
      'Destination updated.',
      destinationId,
      redirectTarget.pane
    )
  );
}

export async function deleteDestinationAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('taxonomy');
  const redirectTarget = resolveTaxonomyReturn(formData, '/taxonomy/destinations', 'destinations');

  const destinationId = parseOptionalText(formData.get('destinationId'));

  if (!destinationId) {
    redirect(
      buildRedirectPath(
        redirectTarget.path,
        'error',
        'Destination id is missing.',
        null,
        redirectTarget.pane
      )
    );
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
    redirect(
      buildRedirectPath(redirectTarget.path, 'error', message, destinationId, redirectTarget.pane)
    );
  }

  redirect(
    buildRedirectPath(
      redirectTarget.path,
      'success',
      'Destination removed.',
      null,
      redirectTarget.pane
    )
  );
}
