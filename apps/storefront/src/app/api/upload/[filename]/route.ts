export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { unlink } from 'fs/promises';
import { join, basename } from 'path';

type Params = { params: Promise<{ filename: string }> };

// DELETE /api/upload/[filename] — admin: remove an orphaned upload file
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { filename } = await params;

    // Sanitise: allow only the basename (no path traversal)
    const safe = basename(filename);
    if (safe !== filename || !safe.match(/^[0-9a-f]{32}\.webp$/i)) {
      return errorResponse('Invalid filename', 400);
    }

    const filePath = join(process.cwd(), 'public', 'uploads', safe);
    await unlink(filePath).catch(() => {
      /* already gone — fine */
    });

    return successResponse({ deleted: safe });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'UPLOAD_DELETE_ERROR', { details: { error: String(err) } });
    return errorResponse('Delete failed', 500);
  }
}
