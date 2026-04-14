'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';

export interface MediaUploadQueueState {
  status: 'idle' | 'success' | 'error';
  message: string;
  processed: number;
  failed: number;
  items: Array<{
    name: string;
    status: 'uploaded' | 'failed';
    url?: string;
    error?: string;
  }>;
}

const initialState: MediaUploadQueueState = {
  status: 'idle',
  message: '',
  processed: 0,
  failed: 0,
  items: [],
};

interface UploadResponse {
  url: string;
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType?: string;
  uploadSource?: string;
  aspectRatio?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
  automation?: Record<string, unknown> | null;
}

function parseOptionalText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length ? normalized : null;
}

function parseCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1';
}

function parseJsonRecord(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function parseOrderedIds(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
}

function buildLibraryRedirectPath(status: 'success' | 'error', message: string) {
  return `/content-media/library?mediaStatus=${encodeURIComponent(status)}&mediaMessage=${encodeURIComponent(message)}`;
}

function revalidateMediaLibraryPaths() {
  revalidatePath('/content-media/library');
  revalidatePath('/catalog/tours');
  revalidatePath('/merchandising/homepage');
}

function deriveAltFromFilename(filename: string) {
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  return withoutExt.replace(/[-_]+/g, ' ').trim();
}

/** Splits an array into sequential chunks of the given size. */
function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

// Fix 9: concurrent uploads via Promise.allSettled instead of sequential for/of
export async function uploadMediaQueueAction(
  _previousState: MediaUploadQueueState,
  formData: FormData
): Promise<MediaUploadQueueState> {
  const files = formData
    .getAll('files')
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (!files.length) {
    return { ...initialState, status: 'error', message: 'Select at least one media file.' };
  }

  const categoryRaw = formData.get('category');
  const authorRaw = formData.get('author');
  const category =
    typeof categoryRaw === 'string' && categoryRaw.trim().length > 0 ? categoryRaw.trim() : null;
  const author =
    typeof authorRaw === 'string' && authorRaw.trim().length > 0 ? authorRaw.trim() : null;

  const uploadResults = await Promise.allSettled(
    files.map(async (file) => {
      const uploadForm = new FormData();
      uploadForm.set('file', file);

      const upload = await fetchAdminGateway<UploadResponse>('/api/upload', {
        method: 'POST',
        body: uploadForm,
      });

      await fetchAdminGateway('/api/gallery', {
        method: 'POST',
        body: JSON.stringify({
          url: upload.url,
          alt: deriveAltFromFilename(file.name),
          category,
          orderIndex: 0,
          author,
          width: upload.width ?? null,
          height: upload.height ?? null,
          fileSize: upload.fileSize ?? null,
          mimeType: upload.mimeType ?? null,
          uploadSource: upload.uploadSource ?? 'super-admin-upload-queue',
          aspectRatio: upload.aspectRatio ?? null,
          aspectLabel: upload.aspectLabel ?? null,
          dominantOrientation: upload.dominantOrientation ?? null,
          contentHash: upload.contentHash ?? null,
          perceptualHash: upload.perceptualHash ?? null,
          automation: upload.automation ?? null,
        }),
      });

      return { name: file.name, url: upload.url };
    })
  );

  let processed = 0;
  let failed = 0;

  const items: MediaUploadQueueState['items'] = uploadResults.map((result, index) => {
    if (result.status === 'fulfilled') {
      processed++;
      return { name: result.value.name, status: 'uploaded' as const, url: result.value.url };
    }
    failed++;
    const err = result.reason;
    return {
      name: files[index].name,
      status: 'failed' as const,
      error: err instanceof Error ? err.message : 'Upload failed.',
    };
  });

  revalidateMediaLibraryPaths();

  if (processed === 0) {
    return {
      status: 'error',
      message: 'No assets were uploaded successfully.',
      processed,
      failed,
      items,
    };
  }

  return {
    status: failed ? 'error' : 'success',
    message: failed
      ? `Uploaded ${processed} item(s), ${failed} failed.`
      : `Uploaded ${processed} item(s) successfully.`,
    processed,
    failed,
    items,
  };
}

// Fix 1: redirect() moved outside try/catch so NEXT_REDIRECT is never caught
export async function updateMediaReviewAction(formData: FormData) {
  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Media review could not identify the asset.'));
  }

  const currentAutomation = parseJsonRecord(formData.get('currentAutomation')) ?? {};
  const currentReview = parseJsonRecord(
    typeof currentAutomation.review === 'object' && currentAutomation.review
      ? JSON.stringify(currentAutomation.review)
      : null
  ) ?? { status: 'pending' };
  const reviewStatus = parseOptionalText(formData.get('reviewStatus')) ?? 'pending';
  const reviewNotes = parseOptionalText(formData.get('reviewNotes'));
  const reviewHeroApproved = parseCheckbox(formData.get('reviewHeroApproved'));
  const reviewVerticalApproved = parseCheckbox(formData.get('reviewVerticalApproved'));

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({
        alt: parseOptionalText(formData.get('alt')),
        category: parseOptionalText(formData.get('category')),
        author: parseOptionalText(formData.get('author')),
        automation: {
          ...currentAutomation,
          review: {
            ...currentReview,
            status: reviewStatus,
            notes: reviewNotes,
            heroApproved: reviewHeroApproved,
            verticalApproved: reviewVerticalApproved,
            reviewedAt: new Date().toISOString(),
            source: 'super-admin-library',
          },
        },
      }),
    });
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError
        ? error.message
        : 'Media review could not be saved right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Media review details saved.'));
}

// Fix 1: redirect() moved outside try/catch
export async function archiveMediaAssetAction(formData: FormData) {
  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Media archive action is missing an asset id.'));
  }

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, { method: 'DELETE' });
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Asset archive failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Asset archived from the shared library.'));
}

// Fix 1: redirect() moved outside try/catch
export async function restoreMediaAssetAction(formData: FormData) {
  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Media restore action is missing an asset id.'));
  }

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({ isDeleted: false, deletedAt: null }),
    });
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Asset restore failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Asset restored to the active library.'));
}

// Fix 1: redirect() moved outside try/catch
// Fix 10: PUTs chunked into batches of 10 instead of one flat Promise.all
export async function reorderMediaAssetsAction(formData: FormData) {
  const orderedIds = parseOrderedIds(formData, 'imageId');

  if (orderedIds.length < 2) {
    redirect(
      buildLibraryRedirectPath(
        'error',
        'Reorder needs at least two active assets in the working list.'
      )
    );
  }

  const indexed = orderedIds.map((id, index) => ({ id, index }));
  const CHUNK_SIZE = 10;

  try {
    for (const chunk of chunkArray(indexed, CHUNK_SIZE)) {
      await Promise.all(
        chunk.map(({ id: imageId, index }) =>
          fetchAdminGateway(`/api/gallery/${imageId}`, {
            method: 'PUT',
            body: JSON.stringify({ orderIndex: index }),
          })
        )
      );
    }
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Media reorder failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Library order updated from the drag queue.'));
}
