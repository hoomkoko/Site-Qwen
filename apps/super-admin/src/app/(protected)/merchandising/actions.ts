'use server';

import {
  superAdminHomepageDraftUpdateSchema,
  superAdminHomepageRollbackSchema,
} from '@sealand/validation';
import { revalidatePath } from 'next/cache';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export interface HomepageMutationState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

function parseMultilineList(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseStringList(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean);
}

function parseCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1';
}

function parseNumberInRange(
  value: FormDataEntryValue | null,
  fallback: number,
  min: number,
  max: number
) {
  if (typeof value !== 'string') {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.max(min, Math.min(max, parsed));
}

function parseSimilarExperienceOverrides(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [tourIdPart, includePart, excludePart] = line.split('|').map((part) => part.trim());
      const [includeKey, includeRaw = ''] = includePart?.split('=') ?? [];
      const [excludeKey, excludeRaw = ''] = excludePart?.split('=') ?? [];

      return {
        tourId: tourIdPart || '',
        includeTourIds:
          includeKey === 'include'
            ? includeRaw
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
            : [],
        excludeTourIds:
          excludeKey === 'exclude'
            ? excludeRaw
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
            : [],
      };
    })
    .filter((item) => item.tourId.length > 0)
    .slice(0, 30);
}

function parseSimilarExperienceRules(formData: FormData) {
  const strategyRaw = formData.get('similarStrategy');
  const fallbackModeRaw = formData.get('similarFallbackMode');

  return {
    strategy:
      strategyRaw === 'similarity-first' || strategyRaw === 'cross-sell' ? strategyRaw : 'balanced',
    fallbackMode:
      fallbackModeRaw === 'most-booked' || fallbackModeRaw === 'manual'
        ? fallbackModeRaw
        : 'top-rated',
    maxItems: parseNumberInRange(formData.get('similarMaxItems'), 6, 1, 12),
    minimumRating: parseNumberInRange(formData.get('similarMinRating'), 4, 0, 5),
    priceTolerancePct: parseNumberInRange(formData.get('similarPriceTolerancePct'), 35, 0, 100),
    requireSameCity: parseCheckbox(formData.get('similarRequireSameCity')),
    requireSharedCategory: parseCheckbox(formData.get('similarRequireSharedCategory')),
    manualTourIds: parseMultilineList(formData.get('similarManualTourIds')).slice(0, 30),
    overrides: parseSimilarExperienceOverrides(formData.get('similarOverrideRules')),
  };
}

function parseHomepageBlocks(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function revalidateMerchandisingSurfaces() {
  revalidatePath('/');
  revalidatePath('/overview');
  revalidatePath('/catalog');
  revalidatePath('/catalog/tours');
  revalidatePath('/homepage');
  revalidatePath('/merchandising');
  revalidatePath('/merchandising/homepage');
  revalidatePath('/governance/audit');
}

export async function saveHomepageDraftAction(
  _previousState: HomepageMutationState,
  formData: FormData
): Promise<HomepageMutationState> {
  await requireSuperAdminSurfaceAccess('homepage');

  const parsed = superAdminHomepageDraftUpdateSchema.safeParse({
    heroTitle: formData.get('heroTitle'),
    heroSubtitle: formData.get('heroSubtitle'),
    imageMode: formData.get('imageMode'),
    galleryCategory: formData.get('galleryCategory'),
    imageUrls: parseMultilineList(formData.get('imageUrls')),
    videoUrl: formData.get('videoUrl'),
    metaTitle: formData.get('metaTitle'),
    metaDescription: formData.get('metaDescription'),
    previewState: formData.get('previewState'),
    featuredTourIds: parseStringList(formData, 'featuredTourIds'),
    featuredReviewIds: parseStringList(formData, 'featuredReviewIds'),
    destinationOrderIds: parseStringList(formData, 'destinationOrderIds'),
    visibleDestinationIds: parseStringList(formData, 'visibleDestinationIds'),
    similarExperienceRules: parseSimilarExperienceRules(formData),
    homepageBlocks: parseHomepageBlocks(formData.get('homepageBlocks')),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Homepage draft validation failed.',
    };
  }

  try {
    await fetchAdminGateway('/api/admin/homepage', {
      method: 'PUT',
      body: JSON.stringify({
        hero: {
          title: parsed.data.heroTitle,
          subtitle: parsed.data.heroSubtitle,
          imageMode: parsed.data.imageMode,
          galleryCategory: parsed.data.galleryCategory,
          imageUrls: parsed.data.imageUrls,
          videoUrl: parsed.data.videoUrl || '',
          metaTitle: parsed.data.metaTitle,
          metaDescription: parsed.data.metaDescription,
          previewState: parsed.data.previewState,
        },
        featuredTourIds: parsed.data.featuredTourIds,
        featuredReviewIds: parsed.data.featuredReviewIds,
        destinationOrderIds: parsed.data.destinationOrderIds,
        visibleDestinationIds: parsed.data.visibleDestinationIds,
        similarExperienceRules: parsed.data.similarExperienceRules,
        blocks: parsed.data.homepageBlocks,
      }),
    });

    revalidateMerchandisingSurfaces();

    return {
      status: 'success',
      message: 'Homepage draft saved to the shared admin gateway.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The homepage draft could not be saved right now.',
    };
  }
}

export async function publishHomepageAction(
  previousState: HomepageMutationState,
  formData: FormData
): Promise<HomepageMutationState> {
  await requireSuperAdminSurfaceAccess('homepage');

  void previousState;
  void formData;

  try {
    const response = await fetchAdminGateway<{ message?: string }>('/api/admin/homepage/publish', {
      method: 'POST',
    });

    revalidateMerchandisingSurfaces();

    return {
      status: 'success',
      message: response.message ?? 'Homepage changes are now live.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError ? error.message : 'The homepage publish request failed.',
    };
  }
}

export async function rollbackHomepageVersionAction(
  _previousState: HomepageMutationState,
  formData: FormData
): Promise<HomepageMutationState> {
  await requireSuperAdminSurfaceAccess('homepage');

  const parsed = superAdminHomepageRollbackSchema.safeParse({
    versionId: formData.get('versionId'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Choose a valid homepage version first.',
    };
  }

  try {
    const response = await fetchAdminGateway<{ message?: string }>('/api/admin/homepage/rollback', {
      method: 'POST',
      body: JSON.stringify({ versionId: parsed.data.versionId }),
    });

    revalidateMerchandisingSurfaces();

    return {
      status: 'success',
      message: response.message ?? 'Homepage rollback completed.',
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof AdminGatewayError
          ? error.message
          : 'The homepage rollback request failed.',
    };
  }
}
