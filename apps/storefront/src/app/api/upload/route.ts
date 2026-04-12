export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  logApiTrace,
  startRequestTrace,
  successResponse,
  withTraceHeaders,
} from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomBytes } from 'crypto';
import sharp from 'sharp';

import { analyzeImageAutomation } from '@/lib/media-automation';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'];

// POST /api/upload — admin: upload image file
export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/upload');
  try {
    await requireAdminCapability('gallery:manage');

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      const response = errorResponse('No file provided', 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: 'No file provided',
      });
      return withTraceHeaders(response, trace);
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      const response = errorResponse('Invalid file type. Allowed: JPEG, PNG, WebP, AVIF, GIF', 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileType: file.type },
      });
      return withTraceHeaders(response, trace);
    }

    // Validate file extension alongside MIME type
    const ext = (file.name || '').toLowerCase().split('.').pop();
    if (!ext || !ALLOWED_EXTENSIONS.includes(`.${ext}`)) {
      const response = errorResponse(
        'Invalid file extension. Allowed: jpg, jpeg, png, webp, avif, gif',
        400
      );
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileName: file.name },
      });
      return withTraceHeaders(response, trace);
    }

    if (file.size > MAX_FILE_SIZE) {
      const response = errorResponse('File too large. Maximum 10MB allowed', 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileSize: file.size },
      });
      return withTraceHeaders(response, trace);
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
      const response = errorResponse('Invalid or corrupt image file', 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileName: file.name },
      });
      return withTraceHeaders(response, trace);
    }

    await writeFile(join(UPLOAD_DIR, outputFilename), optimized);

    const url = `/uploads/${outputFilename}`;
    const automation = await analyzeImageAutomation({
      buffer: optimized,
      width: optimizedMetadata.width ?? null,
      height: optimizedMetadata.height ?? null,
      fileSize: optimized.length,
      mimeType: 'image/webp',
    });

    const response = successResponse(
      {
        url,
        filename: outputFilename,
        width: optimizedMetadata.width,
        height: optimizedMetadata.height,
        fileSize: optimized.length,
        mimeType: 'image/webp',
        uploadSource: 'admin-upload',
        aspectRatio: automation.aspectRatio,
        aspectLabel: automation.aspectLabel,
        dominantOrientation: automation.dominantOrientation,
        contentHash: automation.contentHash,
        perceptualHash: automation.perceptualHash,
        automation: automation.automation,
      },
      201
    );
    logApiTrace(trace, {
      event: 'UPLOAD_SUCCESS',
      statusCode: 201,
      details: {
        fileName: file.name,
        outputFilename,
        width: optimizedMetadata.width,
        height: optimizedMetadata.height,
      },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      const response = errorResponse(err.message, err.status);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: err.status,
        level: 'warn',
        details: err.message,
      });
      return withTraceHeaders(response, trace);
    }
    log('error', 'UPLOAD_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, {
      event: 'UPLOAD_ERROR',
      statusCode: 500,
      level: 'error',
      details: String(err),
    });
    return withTraceHeaders(errorResponse('Upload failed', 500), trace);
  }
}
