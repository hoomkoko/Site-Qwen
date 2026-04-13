'use server';

import {
  superAdminHomepageDraftUpdateSchema,
  superAdminHomepageRollbackSchema,
} from '@sealand/validation';
import { revalidatePath } from 'next/cache';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';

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

function parseSimilarExperienceRules(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return {
      rules: [] as Array<{ anchorTourId: string; recommendedTourIds: string[]; note?: string }>,
    };
  }

  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const rules: Array<{ anchorTourId: string; recommendedTourIds: string[]; note?: string }> = [];

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index]!;
    const [rulePart, notePart] = rawLine.split('|', 2).map((chunk) => chunk.trim());
    const delimiter = rulePart.includes('=>') ? '=>' : rulePart.includes('->') ? '->' : null;

    if (!delimiter) {
      return {
        rules: [],
        error: `Line ${index + 1} is invalid. Use "anchorTourId => recommendedTourId1, recommendedTourId2 | optional note".`,
      };
    }

    const [anchorRaw, recommendedRaw] = rulePart.split(delimiter, 2).map((chunk) => chunk.trim());
    const recommendedTourIds = recommendedRaw
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    if (!anchorRaw || !recommendedTourIds.length) {
      return {
        rules: [],
        error: `Line ${index + 1} must include one anchor id and at least one recommended id.`,
      };
    }

    rules.push({
      anchorTourId: anchorRaw,
      recommendedTourIds,
      note: notePart || undefined,
    });
  }

  return { rules };
}

function revalidateMerchandisingSurfaces() {
  revalidatePath('/');
  revalidatePath('/overview');
  revalidatePath('/catalog');
  revalidatePath('/catalog/tours');
  revalidatePath('/merchandising');
  revalidatePath('/merchandising/homepage');
  revalidatePath('/governance/releases');
  revalidatePath('/governance/audit');
  revalidatePath('/releases');
}

export async function saveHomepageDraftAction(
  _previousState: HomepageMutationState,
  formData: FormData
): Promise<HomepageMutationState> {
  const similarRules = parseSimilarExperienceRules(formData.get('similarExperienceRules'));

  if (similarRules.error) {
    return {
      status: 'error',
      message: similarRules.error,
    };
  }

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
    similarExperienceRules: similarRules.rules,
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
