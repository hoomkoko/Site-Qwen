export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomBytes } from 'crypto';
import sharp from 'sharp';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'];

// POST /api/upload — admin: upload image file
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return errorResponse('No file provided', 400);
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return errorResponse('Invalid file type. Allowed: JPEG, PNG, WebP, AVIF, GIF', 400);
    }

    // Validate file extension alongside MIME type
    const ext = (file.name || '').toLowerCase().split('.').pop();
    if (!ext || !ALLOWED_EXTENSIONS.includes(`.${ext}`)) {
      return errorResponse('Invalid file extension. Allowed: jpg, jpeg, png, webp, avif, gif', 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      return errorResponse('File too large. Maximum 10MB allowed', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate unique filename with hash
    const hash = randomBytes(16).toString('hex');
    const outputFilename = `${hash}.webp`;

    // Ensure upload directory exists
    await mkdir(UPLOAD_DIR, { recursive: true });

    // Optimize with sharp: resize if too large, convert to WebP
    let optimized: Buffer;
    let optimizedMetadata: sharp.Metadata;
    try {
      const pipeline = sharp(buffer)
        .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 });
      optimized = await pipeline.toBuffer();
      optimizedMetadata = await sharp(optimized).metadata();
    } catch {
      return errorResponse('Invalid or corrupt image file', 400);
    }

    await writeFile(join(UPLOAD_DIR, outputFilename), optimized);

    const url = `/uploads/${outputFilename}`;

    return successResponse(
      {
        url,
        filename: outputFilename,
        width: optimizedMetadata.width,
        height: optimizedMetadata.height,
        fileSize: optimized.length,
        mimeType: 'image/webp',
        uploadSource: 'admin-upload',
      },
      201
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'UPLOAD_ERROR', { details: { error: String(err) } });
    return errorResponse('Upload failed', 500);
  }
}
