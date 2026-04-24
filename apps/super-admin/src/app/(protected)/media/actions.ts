'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import {
  AdminGatewayError,
  fetchAdminGateway,
  resolveStorefrontAssetUrl,
} from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export interface MediaUploadQueueState {
  status: 'idle' | 'success' | 'error';
  message: string;
  processed: number;
  failed: number;
  items: Array<{
    name: string;
    size: number;
    lastModified: number;
    status: 'uploaded' | 'failed';
    url?: string;
    error?: string;
    asset?: {
      id: string;
      url: string;
      mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
      mimeType?: string | null;
      alt?: string | null;
      category?: string | null;
      heroReady: boolean;
      verticalReady: boolean;
      needsReview: boolean;
      duplicateWatch: boolean;
      usageCount: number;
      usageReferences: string[];
    };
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
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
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

interface GalleryImageResponse {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  alt?: string | null;
  category?: string | null;
  author?: string | null;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
  uploadSource?: string | null;
  aspectRatio?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
  automation?: Record<string, unknown> | null;
  isDeleted: boolean;
  deletedAt?: string | null;
  usageCount?: number | null;
  usageReferences?: string[] | null;
  usageSurfaces?: string[] | null;
}

interface ClientVideoUploadMetadata {
  name: string;
  size: number;
  lastModified: number;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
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

function parseVideoUploadMetadata(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return [] as ClientVideoUploadMetadata[];
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [] as ClientVideoUploadMetadata[];
    }

    return parsed
      .filter((entry): entry is Record<string, unknown> =>
        Boolean(entry && typeof entry === 'object')
      )
      .map((entry) => ({
        name: typeof entry.name === 'string' ? entry.name : '',
        size: typeof entry.size === 'number' && Number.isFinite(entry.size) ? entry.size : 0,
        lastModified:
          typeof entry.lastModified === 'number' && Number.isFinite(entry.lastModified)
            ? entry.lastModified
            : 0,
        width: typeof entry.width === 'number' && Number.isFinite(entry.width) ? entry.width : null,
        height:
          typeof entry.height === 'number' && Number.isFinite(entry.height) ? entry.height : null,
        durationSeconds:
          typeof entry.durationSeconds === 'number' && Number.isFinite(entry.durationSeconds)
            ? entry.durationSeconds
            : null,
      }))
      .filter((entry) => entry.name.length > 0 && entry.size > 0 && entry.lastModified > 0);
  } catch {
    return [] as ClientVideoUploadMetadata[];
  }
}

function findVideoUploadMetadata(file: File, items: ClientVideoUploadMetadata[]) {
  return (
    items.find(
      (item) =>
        item.name === file.name &&
        item.size === file.size &&
        item.lastModified === file.lastModified
    ) ?? null
  );
}

function parseOrderedIds(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
}

function buildLibraryRedirectPath(status: 'success' | 'error', message: string) {
  return `/media?mediaStatus=${encodeURIComponent(status)}&mediaMessage=${encodeURIComponent(message)}`;
}

function revalidateMediaLibraryPaths() {
  revalidatePath('/media');
  revalidatePath('/tours');
  revalidatePath('/homepage');
}

function deriveAltFromFilename(filename: string) {
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  return withoutExt.replace(/[-_]+/g, ' ').trim();
}

function isVideoFile(file: File) {
  return (
    file.type.toLowerCase().startsWith('video/') || /\.(mp4|mov|webm|ogg|ogv|m4v)$/i.test(file.name)
  );
}

function parseUploadMediaType(value: FormDataEntryValue | null, files: File[]) {
  if (typeof value === 'string') {
    const normalized = value.trim().toUpperCase();
    if (normalized === 'VIDEO') return 'VIDEO' as const;
    if (normalized === 'IMAGE') return 'IMAGE' as const;
  }

  return files.some(isVideoFile) ? ('VIDEO' as const) : ('IMAGE' as const);
}

function getFirstUploadError(items: MediaUploadQueueState['items']) {
  return items.find((item) => item.status === 'failed')?.error ?? null;
}

function buildUploadCompletionMessage(input: {
  processed: number;
  failed: number;
  items: MediaUploadQueueState['items'];
}) {
  if (input.failed === 0) {
    return `Uploaded ${input.processed} item(s) successfully.`;
  }

  return `Uploaded ${input.processed} item(s), ${input.failed} failed. ${
    getFirstUploadError(input.items) ?? 'Review the failed rows below.'
  }`;
}

/** Splits an array into sequential chunks of the given size. */
function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function getAutomationRecord(automation: Record<string, unknown> | null | undefined) {
  return asRecord(automation);
}

function getReviewRecord(automation: Record<string, unknown> | null | undefined) {
  return asRecord(getAutomationRecord(automation)?.review);
}

function getWarningList(automation: Record<string, unknown> | null | undefined) {
  const warnings = getAutomationRecord(automation)?.warnings;
  return Array.isArray(warnings)
    ? warnings.filter((value): value is string => typeof value === 'string')
    : [];
}

function hasHeroAutomation(
  dimensions: { width?: number | null; height?: number | null },
  automation: Record<string, unknown> | null | undefined
) {
  const automationRecord = getAutomationRecord(automation);
  if (typeof automationRecord?.heroSuitable === 'boolean') {
    return automationRecord.heroSuitable;
  }

  const width = dimensions.width ?? 0;
  const height = dimensions.height ?? 0;
  return width >= 1400 && height >= 800;
}

function hasVerticalAutomation(
  dimensions: { width?: number | null; height?: number | null },
  automation: Record<string, unknown> | null | undefined
) {
  const automationRecord = getAutomationRecord(automation);
  if (typeof automationRecord?.verticalSuitable === 'boolean') {
    return automationRecord.verticalSuitable;
  }

  const width = dimensions.width ?? 0;
  const height = dimensions.height ?? 0;
  return width >= 800 && height >= 1400;
}

function hasDuplicateAutomation(automation: Record<string, unknown> | null | undefined) {
  const automationRecord = getAutomationRecord(automation);
  const duplicateOfId = asString(automationRecord?.duplicateOfId);
  const duplicateCandidateIds = automationRecord?.duplicateCandidateIds;

  return Boolean(
    duplicateOfId || (Array.isArray(duplicateCandidateIds) && duplicateCandidateIds.length > 0)
  );
}

function needsMediaReview(asset: {
  alt?: string | null;
  isDeleted?: boolean;
  width?: number | null;
  height?: number | null;
  automation?: Record<string, unknown> | null;
}) {
  const warnings = getWarningList(asset.automation);
  const review = getReviewRecord(asset.automation);
  const automationRecord = getAutomationRecord(asset.automation);
  const qualityScore = asNumber(automationRecord?.qualityScore);

  return Boolean(
    !asset.isDeleted &&
    (!asString(asset.alt) ||
      !asString(review?.status) ||
      hasDuplicateAutomation(asset.automation) ||
      warnings.includes('quality-review') ||
      warnings.includes('resolution-low') ||
      warnings.includes('crop-risk-panorama') ||
      warnings.includes('crop-risk-extreme-vertical') ||
      (qualityScore !== null && qualityScore < 70))
  );
}

function toPickerAsset(asset: GalleryImageResponse) {
  return {
    id: asset.id,
    url: resolveStorefrontAssetUrl(asset.url),
    mediaType: asset.mediaType ?? 'IMAGE',
    mimeType: asset.mimeType ?? null,
    alt: asset.alt ?? null,
    category: asset.category ?? null,
    width: asset.width ?? null,
    height: asset.height ?? null,
    aspectLabel: asset.aspectLabel ?? null,
    dominantOrientation: asset.dominantOrientation ?? null,
    automation: asset.automation ?? null,
    heroReady: hasHeroAutomation(asset, asset.automation),
    verticalReady: hasVerticalAutomation(asset, asset.automation),
    needsReview: needsMediaReview(asset),
    duplicateWatch: hasDuplicateAutomation(asset.automation),
    usageCount:
      typeof asset.usageCount === 'number' && Number.isFinite(asset.usageCount)
        ? asset.usageCount
        : 0,
    usageReferences: Array.isArray(asset.usageReferences)
      ? asset.usageReferences.filter((entry): entry is string => typeof entry === 'string')
      : [],
  };
}

async function uploadAndRegisterMediaFiles(input: {
  files: File[];
  mediaType: 'IMAGE' | 'VIDEO';
  category: string | null;
  author: string | null;
  uploadSource: string;
  videoMetadata?: ClientVideoUploadMetadata[];
}) {
  const uploadResults = await Promise.allSettled(
    input.files.map(async (file) => {
      const uploadForm = new FormData();
      uploadForm.set('file', file);
      uploadForm.set('mediaType', input.mediaType.toLowerCase());

      const videoMetadata = findVideoUploadMetadata(file, input.videoMetadata ?? []);
      if (videoMetadata) {
        if (typeof videoMetadata.width === 'number' && Number.isFinite(videoMetadata.width)) {
          uploadForm.set('videoWidth', String(videoMetadata.width));
        }
        if (typeof videoMetadata.height === 'number' && Number.isFinite(videoMetadata.height)) {
          uploadForm.set('videoHeight', String(videoMetadata.height));
        }
        if (
          typeof videoMetadata.durationSeconds === 'number' &&
          Number.isFinite(videoMetadata.durationSeconds)
        ) {
          uploadForm.set('videoDuration', String(videoMetadata.durationSeconds));
        }
      }

      const upload = await fetchAdminGateway<UploadResponse>('/api/upload', {
        method: 'POST',
        body: uploadForm,
      });

      const created = await fetchAdminGateway<GalleryImageResponse>('/api/gallery', {
        method: 'POST',
        body: JSON.stringify({
          url: upload.url,
          mediaType: upload.mediaType ?? input.mediaType,
          alt: deriveAltFromFilename(file.name),
          category: input.category,
          orderIndex: 0,
          author: input.author,
          width: upload.width ?? null,
          height: upload.height ?? null,
          fileSize: upload.fileSize ?? null,
          mimeType: upload.mimeType ?? null,
          uploadSource: input.uploadSource,
          aspectRatio: upload.aspectRatio ?? null,
          aspectLabel: upload.aspectLabel ?? null,
          dominantOrientation: upload.dominantOrientation ?? null,
          contentHash: upload.contentHash ?? null,
          perceptualHash: upload.perceptualHash ?? null,
          automation: upload.automation ?? null,
        }),
      });

      return {
        name: file.name,
        size: file.size,
        lastModified: file.lastModified,
        url: upload.url,
        asset: toPickerAsset(created),
      };
    })
  );

  let processed = 0;
  let failed = 0;

  const items: MediaUploadQueueState['items'] = uploadResults.map((result, index) => {
    if (result.status === 'fulfilled') {
      processed++;
      return {
        name: result.value.name,
        size: result.value.size,
        lastModified: result.value.lastModified,
        status: 'uploaded',
        url: result.value.url,
        asset: result.value.asset,
      };
    }

    failed++;
    const error = result.reason;
    return {
      name: input.files[index].name,
      size: input.files[index].size,
      lastModified: input.files[index].lastModified,
      status: 'failed',
      error: error instanceof Error ? error.message : 'Upload failed.',
    };
  });

  return { processed, failed, items };
}

// Fix 9: concurrent uploads via Promise.allSettled instead of sequential for/of
export async function uploadMediaQueueAction(
  _previousState: MediaUploadQueueState,
  formData: FormData
): Promise<MediaUploadQueueState> {
  await requireSuperAdminSurfaceAccess('media');

  const files = formData
    .getAll('files')
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (!files.length) {
    return { ...initialState, status: 'error', message: 'Select at least one media file.' };
  }

  const categoryRaw = formData.get('category');
  const authorRaw = formData.get('author');
  const mediaType = parseUploadMediaType(formData.get('mediaType'), files);
  const videoMetadata = parseVideoUploadMetadata(formData.get('videoMetadata'));
  const category =
    typeof categoryRaw === 'string' && categoryRaw.trim().length > 0 ? categoryRaw.trim() : null;
  const author =
    typeof authorRaw === 'string' && authorRaw.trim().length > 0 ? authorRaw.trim() : null;
  const { processed, failed, items } = await uploadAndRegisterMediaFiles({
    files,
    mediaType,
    category,
    author,
    uploadSource: 'super-admin-upload-queue',
    videoMetadata,
  });

  revalidateMediaLibraryPaths();

  if (processed === 0) {
    const firstError = getFirstUploadError(items);
    return {
      status: 'error',
      message: firstError
        ? `No assets were uploaded successfully. First error: ${firstError}`
        : 'No assets were uploaded successfully.',
      processed,
      failed,
      items,
    };
  }

  return {
    status: failed ? 'error' : 'success',
    message: buildUploadCompletionMessage({ processed, failed, items }),
    processed,
    failed,
    items,
  };
}

export async function uploadMediaInlineAction(
  _previousState: MediaUploadQueueState,
  formData: FormData
): Promise<MediaUploadQueueState> {
  await requireSuperAdminSurfaceAccess('media');

  const files = formData
    .getAll('files')
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (!files.length) {
    return { ...initialState, status: 'error', message: 'Select at least one media file.' };
  }

  const category = parseOptionalText(formData.get('category'));
  const author = parseOptionalText(formData.get('author'));
  const mediaType = parseUploadMediaType(formData.get('mediaType'), files);
  const videoMetadata = parseVideoUploadMetadata(formData.get('videoMetadata'));
  const { processed, failed, items } = await uploadAndRegisterMediaFiles({
    files,
    mediaType,
    category,
    author,
    uploadSource: 'super-admin-inline-picker',
    videoMetadata,
  });

  revalidateMediaLibraryPaths();

  if (processed === 0) {
    const firstError = getFirstUploadError(items);
    return {
      status: 'error',
      message: firstError
        ? `No assets were uploaded successfully. First error: ${firstError}`
        : 'No assets were uploaded successfully.',
      processed,
      failed,
      items,
    };
  }

  return {
    status: failed ? 'error' : 'success',
    message: buildUploadCompletionMessage({ processed, failed, items }),
    processed,
    failed,
    items,
  };
}

// Fix 1: redirect() moved outside try/catch so NEXT_REDIRECT is never caught
export async function updateMediaReviewAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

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
  await requireSuperAdminSurfaceAccess('media');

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
  await requireSuperAdminSurfaceAccess('media');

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

export async function replaceMediaAssetFileAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageId = parseOptionalText(formData.get('imageId'));
  const file = formData.get('file');

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Asset replace action is missing an asset id.'));
  }

  if (!(file instanceof File) || file.size <= 0) {
    redirect(buildLibraryRedirectPath('error', 'Select a replacement file before saving.'));
  }

  try {
    const uploadForm = new FormData();
    uploadForm.set('file', file);

    const upload = await fetchAdminGateway<UploadResponse>('/api/upload', {
      method: 'POST',
      body: uploadForm,
    });

    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({
        url: upload.url,
        mediaType: upload.mediaType ?? 'IMAGE',
        width: upload.width ?? null,
        height: upload.height ?? null,
        fileSize: upload.fileSize ?? null,
        mimeType: upload.mimeType ?? null,
        uploadSource: 'super-admin-replace-asset',
        aspectRatio: upload.aspectRatio ?? null,
        aspectLabel: upload.aspectLabel ?? null,
        dominantOrientation: upload.dominantOrientation ?? null,
        contentHash: upload.contentHash ?? null,
        perceptualHash: upload.perceptualHash ?? null,
        automation: upload.automation ?? null,
        isDeleted: false,
        deletedAt: null,
      }),
    });

    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Asset replacement failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Asset file replaced and usage preserved.'));
}

// Fix 1: redirect() moved outside try/catch
// Fix 10: PUTs chunked into batches of 10 instead of one flat Promise.all
export async function reorderMediaAssetsAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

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

/** Quick-approve a single asset (sets reviewStatus=approved, heroApproved=true). */
export async function quickApproveMediaAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Quick-approve is missing an asset id.'));
  }

  const currentAutomation = parseJsonRecord(formData.get('currentAutomation')) ?? {};

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({
        automation: {
          ...currentAutomation,
          review: {
            status: 'approved',
            heroApproved: true,
            reviewedAt: new Date().toISOString(),
            source: 'super-admin-quick-approve',
          },
        },
      }),
    });
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Quick-approve failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Asset approved.'));
}

/** Quick-flag a single asset (sets reviewStatus=needs-edit). */
export async function quickFlagMediaAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageId = parseOptionalText(formData.get('imageId'));

  if (!imageId) {
    redirect(buildLibraryRedirectPath('error', 'Quick-flag is missing an asset id.'));
  }

  const currentAutomation = parseJsonRecord(formData.get('currentAutomation')) ?? {};

  try {
    await fetchAdminGateway(`/api/gallery/${imageId}`, {
      method: 'PUT',
      body: JSON.stringify({
        automation: {
          ...currentAutomation,
          review: {
            status: 'needs-edit',
            heroApproved: false,
            reviewedAt: new Date().toISOString(),
            source: 'super-admin-quick-flag',
          },
        },
      }),
    });
    revalidateMediaLibraryPaths();
  } catch (error) {
    const message =
      error instanceof AdminGatewayError ? error.message : 'Quick-flag failed right now.';
    redirect(buildLibraryRedirectPath('error', message));
  }

  redirect(buildLibraryRedirectPath('success', 'Asset flagged for edit.'));
}

/** Batch approve multiple assets by ID. */
export async function batchApproveMediaAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageIds = parseOrderedIds(formData, 'imageId');

  if (imageIds.length === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch approve requires at least one asset.'));
  }

  const reviewedAt = new Date().toISOString();
  const CHUNK_SIZE = 10;
  let failed = 0;

  for (const chunk of chunkArray(imageIds, CHUNK_SIZE)) {
    const results = await Promise.allSettled(
      chunk.map((id) =>
        fetchAdminGateway(`/api/gallery/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            automation: {
              review: {
                status: 'approved',
                heroApproved: true,
                reviewedAt,
                source: 'super-admin-batch-approve',
              },
            },
          }),
        })
      )
    );
    failed += results.filter((r) => r.status === 'rejected').length;
  }

  revalidateMediaLibraryPaths();

  const approved = imageIds.length - failed;
  if (approved === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch approve failed for all selected assets.'));
  }

  redirect(
    buildLibraryRedirectPath(
      failed ? 'error' : 'success',
      failed ? `Approved ${approved} asset(s); ${failed} failed.` : `Approved ${approved} asset(s).`
    )
  );
}

/** Batch flag multiple assets for editing. */
export async function batchFlagMediaAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageIds = parseOrderedIds(formData, 'imageId');

  if (imageIds.length === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch flag requires at least one asset.'));
  }

  const reviewedAt = new Date().toISOString();
  const CHUNK_SIZE = 10;
  let failed = 0;

  for (const chunk of chunkArray(imageIds, CHUNK_SIZE)) {
    const results = await Promise.allSettled(
      chunk.map((id) =>
        fetchAdminGateway(`/api/gallery/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            automation: {
              review: {
                status: 'needs-edit',
                heroApproved: false,
                reviewedAt,
                source: 'super-admin-batch-flag',
              },
            },
          }),
        })
      )
    );
    failed += results.filter((r) => r.status === 'rejected').length;
  }

  revalidateMediaLibraryPaths();

  const flagged = imageIds.length - failed;
  if (flagged === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch flag failed for all selected assets.'));
  }

  redirect(
    buildLibraryRedirectPath(
      failed ? 'error' : 'success',
      failed
        ? `Flagged ${flagged} asset(s); ${failed} failed.`
        : `Flagged ${flagged} asset(s) for edit.`
    )
  );
}

/** Batch archive multiple assets. */
export async function batchArchiveMediaAction(formData: FormData) {
  await requireSuperAdminSurfaceAccess('media');

  const imageIds = parseOrderedIds(formData, 'imageId');

  if (imageIds.length === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch archive requires at least one asset.'));
  }

  const CHUNK_SIZE = 10;
  let failed = 0;

  for (const chunk of chunkArray(imageIds, CHUNK_SIZE)) {
    const results = await Promise.allSettled(
      chunk.map((id) => fetchAdminGateway(`/api/gallery/${id}`, { method: 'DELETE' }))
    );
    failed += results.filter((r) => r.status === 'rejected').length;
  }

  revalidateMediaLibraryPaths();

  const archived = imageIds.length - failed;
  if (archived === 0) {
    redirect(buildLibraryRedirectPath('error', 'Batch archive failed for all selected assets.'));
  }

  redirect(
    buildLibraryRedirectPath(
      failed ? 'error' : 'success',
      failed ? `Archived ${archived} asset(s); ${failed} failed.` : `Archived ${archived} asset(s).`
    )
  );
}
