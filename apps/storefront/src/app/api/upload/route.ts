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
import { randomBytes } from 'crypto';
import { extname } from 'path';
import sharp from 'sharp';

import {
  createImageDerivatives,
  createVideoPosterDerivative,
  deriveMediaShapeMetadata,
} from '@/lib/media-derivatives';
import { analyzeImageAutomation } from '@/lib/media-automation';
import { writeUploadFile } from '@/lib/upload-storage';

const MAX_IMAGE_FILE_SIZE = 25 * 1024 * 1024; // 25MB
const MAX_VIDEO_FILE_SIZE = 250 * 1024 * 1024; // 250MB
const GENERIC_UPLOAD_TYPES = ['', 'application/octet-stream', 'binary/octet-stream'];
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/tiff',
];
const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/ogg',
];
const ALLOWED_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
];
const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.ogv'];

type UploadMediaType = 'IMAGE' | 'VIDEO';

function parseRequestedMediaType(formData: FormData, file: File): UploadMediaType {
  const requested = formData.get('mediaType');

  if (typeof requested === 'string' && requested.trim().toLowerCase() === 'video') {
    return 'VIDEO';
  }

  if (file.type.toLowerCase().startsWith('video/')) {
    return 'VIDEO';
  }

  return 'IMAGE';
}

function normalizeUploadExtension(fileName: string) {
  return extname(fileName || '').toLowerCase();
}

function parseOptionalPositiveNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function hasCompatibleUploadType(input: {
  fileType: string;
  mediaType: UploadMediaType;
  extension: string;
  allowedTypes: string[];
  allowedExtensions: string[];
}) {
  const fileType = input.fileType.toLowerCase();

  if (input.allowedTypes.includes(fileType)) {
    return true;
  }

  if (!input.allowedExtensions.includes(input.extension)) {
    return false;
  }

  if (GENERIC_UPLOAD_TYPES.includes(fileType)) {
    return true;
  }

  return input.mediaType === 'IMAGE'
    ? fileType.startsWith('image/')
    : fileType.startsWith('video/');
}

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

    const mediaType = parseRequestedMediaType(formData, file);
    const extension = normalizeUploadExtension(file.name);
    const allowedTypes = mediaType === 'VIDEO' ? ALLOWED_VIDEO_TYPES : ALLOWED_IMAGE_TYPES;
    const allowedExtensions =
      mediaType === 'VIDEO' ? ALLOWED_VIDEO_EXTENSIONS : ALLOWED_IMAGE_EXTENSIONS;
    const maxFileSize = mediaType === 'VIDEO' ? MAX_VIDEO_FILE_SIZE : MAX_IMAGE_FILE_SIZE;
    const allowedTypeMessage =
      mediaType === 'VIDEO'
        ? 'Invalid file type. Allowed videos: MP4, WebM, MOV, M4V, OGG'
        : 'Invalid file type. Allowed images: JPEG, PNG, WebP, AVIF, GIF, HEIC, TIFF';
    const allowedExtensionMessage =
      mediaType === 'VIDEO'
        ? 'Invalid file extension. Allowed: mp4, webm, mov, m4v, ogg, ogv'
        : 'Invalid file extension. Allowed: jpg, jpeg, png, webp, avif, gif, heic, heif, tif, tiff';

    if (!extension || !allowedExtensions.includes(extension)) {
      const response = errorResponse(allowedExtensionMessage, 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileName: file.name },
      });
      return withTraceHeaders(response, trace);
    }

    if (
      !hasCompatibleUploadType({
        fileType: file.type,
        mediaType,
        extension,
        allowedTypes,
        allowedExtensions,
      })
    ) {
      const response = errorResponse(allowedTypeMessage, 400);
      logApiTrace(trace, {
        event: 'UPLOAD_ERROR',
        statusCode: 400,
        level: 'warn',
        details: { fileType: file.type, fileName: file.name },
      });
      return withTraceHeaders(response, trace);
    }

    if (file.size > maxFileSize) {
      const response = errorResponse(
        mediaType === 'VIDEO'
          ? 'File too large. Maximum 250MB allowed for videos'
          : 'File too large. Maximum 25MB allowed for images',
        400
      );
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

    if (mediaType === 'VIDEO') {
      const outputFilename = `${hash}${extension}`;
      const width = parseOptionalPositiveNumber(formData.get('videoWidth'));
      const height = parseOptionalPositiveNumber(formData.get('videoHeight'));
      const durationSeconds = parseOptionalPositiveNumber(formData.get('videoDuration'));
      const shape = deriveMediaShapeMetadata({ width, height });
      await writeUploadFile(outputFilename, buffer);
      const poster = await createVideoPosterDerivative({
        baseFilename: outputFilename,
        width,
        height,
        durationSeconds,
        aspectLabel: shape.aspectLabel,
        dominantOrientation: shape.dominantOrientation,
      });

      const response = successResponse(
        {
          url: `/uploads/${outputFilename}`,
          filename: outputFilename,
          mediaType,
          width,
          height,
          fileSize: buffer.length,
          mimeType: file.type,
          uploadSource: 'admin-video-upload',
          aspectRatio: shape.aspectRatio,
          aspectLabel: shape.aspectLabel,
          dominantOrientation: shape.dominantOrientation,
          contentHash: null,
          perceptualHash: null,
          automation: {
            analyzedAt: new Date().toISOString(),
            analysisVersion: 'video-upload-v2',
            mediaType,
            durationSeconds,
            heroSuitable: Boolean(
              width &&
              height &&
              shape.aspectRatio !== null &&
              width >= 1400 &&
              height >= 800 &&
              shape.aspectRatio >= 1.35 &&
              shape.aspectRatio <= 2.4
            ),
            verticalSuitable: Boolean(
              width &&
              height &&
              shape.aspectRatio !== null &&
              width >= 800 &&
              height >= 1400 &&
              shape.aspectRatio <= 0.8
            ),
            poster,
            warnings: [],
          },
        },
        201
      );
      logApiTrace(trace, {
        event: 'UPLOAD_SUCCESS',
        statusCode: 201,
        details: {
          fileName: file.name,
          outputFilename,
          mediaType,
          fileSize: buffer.length,
        },
      });
      return withTraceHeaders(response, trace);
    }

    const outputFilename = `${hash}.webp`;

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
      const response = errorResponse(
        'The image could not be decoded. Try JPEG, PNG, WebP, AVIF, GIF, HEIC, or TIFF.',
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

    await writeUploadFile(outputFilename, optimized);

    const url = `/uploads/${outputFilename}`;
    const derivatives = await createImageDerivatives({
      buffer: optimized,
      baseFilename: outputFilename,
    });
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
        mediaType,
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
        automation: {
          ...automation.automation,
          derivatives,
        },
      },
      201
    );
    logApiTrace(trace, {
      event: 'UPLOAD_SUCCESS',
      statusCode: 201,
      details: {
        fileName: file.name,
        outputFilename,
        mediaType,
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
