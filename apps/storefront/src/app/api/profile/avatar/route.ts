export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomBytes } from 'crypto';
import sharp from 'sharp';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) return errorResponse('No file provided', 400);
    if (!ALLOWED_TYPES.includes(file.type)) return errorResponse('Invalid file type', 400);
    if (file.size > MAX_FILE_SIZE) return errorResponse('File too large. Max 5MB', 400);

    const buffer = Buffer.from(await file.arrayBuffer());
    const hash = randomBytes(16).toString('hex');
    const outputFilename = `avatar-${hash}.webp`;

    await mkdir(UPLOAD_DIR, { recursive: true });

    const optimized = await sharp(buffer)
      .resize(256, 256, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer();

    await writeFile(join(UPLOAD_DIR, outputFilename), optimized);

    const url = `/uploads/${outputFilename}`;

    await prisma.user.update({
      where: { id: user.id },
      data: { image: url },
    });

    return successResponse({ url }, 200);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Upload failed', 500);
  }
}
