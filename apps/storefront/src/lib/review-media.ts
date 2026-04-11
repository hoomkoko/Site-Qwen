import { mkdir, writeFile } from 'fs/promises';
import { randomBytes } from 'crypto';
import { join } from 'path';
import sharp from 'sharp';

const REVIEW_UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'reviews');
const DATA_URL_REGEX = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function persistReviewPhotos(inputs: string[]) {
  const uniqueInputs = Array.from(new Set(inputs.filter(Boolean))).slice(0, 3);
  if (!uniqueInputs.length) return [];

  await mkdir(REVIEW_UPLOAD_DIR, { recursive: true });

  const uploadedUrls = await Promise.all(
    uniqueInputs.map(async (input) => {
      if (input.startsWith('/uploads/')) return input;

      const match = DATA_URL_REGEX.exec(input);
      if (!match) {
        throw new Error('Unsupported review photo format');
      }

      const mimeType = match[1].toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        throw new Error('Unsupported review photo type');
      }

      const buffer = Buffer.from(match[2], 'base64');
      const filename = `${randomBytes(16).toString('hex')}.webp`;
      const outputPath = join(REVIEW_UPLOAD_DIR, filename);
      const optimized = await sharp(buffer)
        .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      await writeFile(outputPath, optimized);
      return `/uploads/reviews/${filename}`;
    })
  );

  return uploadedUrls;
}

/**
 * Persist multipart form-data File objects as optimized WebP images.
 * Validates MIME type and file size before processing.
 */
export async function persistReviewPhotoFiles(files: File[]): Promise<string[]> {
  if (!files.length) return [];

  await mkdir(REVIEW_UPLOAD_DIR, { recursive: true });

  const uploadedUrls = await Promise.all(
    files.map(async (file) => {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        throw new Error(
          `Desteklenmeyen dosya tipi: ${file.type}. JPEG, PNG, WebP veya AVIF yükleyin.`
        );
      }
      if (file.size > MAX_FILE_SIZE) {
        throw new Error(`Dosya boyutu çok büyük: ${file.name}. Maksimum 5 MB.`);
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${randomBytes(16).toString('hex')}.webp`;
      const outputPath = join(REVIEW_UPLOAD_DIR, filename);

      const optimized = await sharp(buffer)
        .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      await writeFile(outputPath, optimized);
      return `/uploads/reviews/${filename}`;
    })
  );

  return uploadedUrls;
}
