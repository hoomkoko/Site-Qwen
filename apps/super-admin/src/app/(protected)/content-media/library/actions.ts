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
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : null;
}

function parseCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1';
}

function parseJsonRecord(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function parseMediaOrderPayload(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return null;
    }

    return parsed
      .map((entry, index) => {
        if (!entry || typeof entry !== 'object') {
          return null;
        }

        const record = entry as { id?: unknown; orderIndex?: unknown };
        const id = typeof record.id === 'string' ? record.id.trim() : '';
        const orderIndex =
          typeof record.orderIndex === 'number' && Number.isFinite(record.orderIndex)
            ? Math.max(0, Math.round(record.orderIndex))
            : index;

        if (!id) {
          return null;
        }

        return { id, orderIndex };
      })
      .filter((entry): entry is { id: string; orderIndex: number } => Boolean(entry))
      .slice(0, 80);
  } catch {
    return null;
  }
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

export async function uploadMediaQueueAction(
  _previousState: MediaUploadQueueState,
  formData: FormData
): Promise<MediaUploadQueueState> {
  const files = formData
    .getAll('files')
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (!files.length) {
    return {
      ...initialState,
      status: 'error',
      message: 'Select at least one media file.',
    };
  }

  const categoryRaw = formData.get('category');
  const authorRaw = formData.get('author');
  const category =
    typeof categoryRaw === 'string' && categoryRaw.trim().length > 0 ? categoryRaw.trim() : null;
  const author =
    typeof authorRaw === 'string' && authorRaw.trim().length > 0 ? authorRaw.trim() : null;

  const results: MediaUploadQueueState['items'] = [];
  let processed = 0;
  let failed = 0;

  for (const file of files) {
    try {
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

      processed++;
      results.push({
        name: file.name,
        status: 'uploaded',
        url: upload.url,
      });
    } catch (error) {
      failed++;
      results.push({
        name: file.name,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Upload failed.',
      });
    }
  }

  revalidateMediaLibraryPaths();

  if (processed === 0) {
    return {
      status: 'error',
      message: 'No assets were uploaded successfully.',
      processed,
      failed,
      items: results,
    };
  }

  return {
    status: failed ? 'error' : 'success',
    message: failed
      ? `Uploaded ${processed} item(s), ${failed} failed.`
      : `Uploaded ${processed} item(s) successfully.`,
    processed,
    failed,
    items: results,
  };
}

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
  ) ?? {
    status: 'pending',
  };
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
    redirect(buildLibraryRedirectPath('success', 'Media review details saved.'));
  } catch (error) {
    const message =
      error instanceof AdminGatewayError
        ? error.message
        : 'Media review could not be saved right now.';

    redirect(buildLibraryRedirectPath('error', message));
  }
}

export async function archiveMediaAssetAction(formData: FormData) {
  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Media archive action is missing an asset id.'));
  }

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'DELETE',
    });

    revalidateMediaLibraryPaths();
    redirect(buildLibraryRedirectPath('success', 'Asset archived from the shared library.'));
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Asset archive failed right now.';

    redirect(buildLibraryRedirectPath('error', message));
  }
}

export async function restoreMediaAssetAction(formData: FormData) {
  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Media restore action is missing an asset id.'));
  }

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({
        isDeleted: false,
        deletedAt: null,
      }),
    });

    revalidateMediaLibraryPaths();
    redirect(buildLibraryRedirectPath('success', 'Asset restored to the active library.'));
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Asset restore failed right now.';

    redirect(buildLibraryRedirectPath('error', message));
  }
}

export async function reorderMediaLibraryAction(formData: FormData) {
  const payload = parseMediaOrderPayload(formData.get('orderPayload'));

  if (!payload?.length) {
    redirect(buildLibraryRedirectPath('error', 'Media reorder payload is missing or invalid.'));
  }

  try {
    await Promise.all(
      payload.map((entry) =>
        fetchAdminGateway(`/api/gallery/${entry.id}`, {
          method: 'PUT',
          body: JSON.stringify({ orderIndex: entry.orderIndex }),
        })
      )
    );

    revalidateMediaLibraryPaths();
    redirect(buildLibraryRedirectPath('success', 'Media ordering updated.'));
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Media ordering could not be updated.';

    redirect(buildLibraryRedirectPath('error', message));
  }
}
