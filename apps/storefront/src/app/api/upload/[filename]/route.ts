export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { deleteUploadFile, sanitizeUploadFilename } from '@/lib/upload-storage';

type Params = { params: Promise<{ filename: string }> };

// DELETE /api/upload/[filename] - admin: remove an orphaned upload file
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('gallery:manage');
    const { filename } = await params;

    const safe = sanitizeUploadFilename(filename);
    if (safe !== filename || !safe.match(/^[0-9a-f]{32}\.(webp|mp4|webm|mov|m4v|ogg|ogv)$/i)) {
      return errorResponse('Invalid filename', 400);
    }

    await deleteUploadFile(safe);
    return successResponse({ deleted: safe });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'UPLOAD_DELETE_ERROR', { details: { error: String(err) } });
    return errorResponse('Delete failed', 500);
  }
}
