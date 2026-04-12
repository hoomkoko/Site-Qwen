'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';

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

  revalidatePath('/content-media/library');
  revalidatePath('/catalog/tours');
  revalidatePath('/merchandising/homepage');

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
