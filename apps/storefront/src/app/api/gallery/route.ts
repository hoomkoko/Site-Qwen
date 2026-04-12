export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, parsePagination } from '@/lib/api-utils';
import { createGallerySchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';
import { attachDuplicateInsights } from '@/lib/media-automation';

function toJsonField(value: Record<string, unknown> | null | undefined) {
  return value ? (value as Prisma.InputJsonValue) : Prisma.DbNull;
}

async function buildAutomationWithDuplicates(input: {
  automation?: Record<string, unknown> | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
}) {
  if (!input.automation && !input.contentHash && !input.perceptualHash) {
    return null;
  }

  const candidates = await prisma.galleryImage.findMany({
    where: { isDeleted: false },
    select: {
      id: true,
      contentHash: true,
      perceptualHash: true,
    },
  });

  return attachDuplicateInsights({
    baseAutomation: input.automation,
    contentHash: input.contentHash,
    perceptualHash: input.perceptualHash,
    candidates,
  });
}

// GET /api/gallery — public list
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const rawCategory = req.nextUrl.searchParams.get('category');
    const category = rawCategory?.trim();
    const includeDeleted = req.nextUrl.searchParams.get('includeDeleted') === '1';
    const deletedOnly = req.nextUrl.searchParams.get('deletedOnly') === '1';

    if (includeDeleted || deletedOnly) {
      await requireAdminCapability('gallery:manage');
    }

    const where: Record<string, unknown> = deletedOnly
      ? { isDeleted: true }
      : includeDeleted
        ? {}
        : { isDeleted: false };

    if (category) {
      where.category = { equals: category, mode: 'insensitive' as const };
    }

    const [images, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: { orderIndex: 'asc' },
        skip,
        take: limit,
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return successResponse({
      images,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log('error', 'GALLERY_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/gallery — admin: add image
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('gallery:manage');
    const body = await req.json();

    const validation = validateBody(createGallerySchema, body);
    if (!validation.success) return validation.response;
    const {
      url,
      alt,
      category,
      orderIndex,
      author,
      width,
      height,
      fileSize,
      mimeType,
      uploadSource,
      aspectRatio,
      aspectLabel,
      dominantOrientation,
      contentHash,
      perceptualHash,
      automation,
    } = validation.data;
    const enrichedAutomation = await buildAutomationWithDuplicates({
      automation: automation ?? null,
      contentHash: contentHash ?? null,
      perceptualHash: perceptualHash ?? null,
    });

    const image = await prisma.$transaction(async (tx) => {
      const created = await tx.galleryImage.create({
        data: {
          url,
          alt: alt || null,
          category: category || null,
          orderIndex,
          author: author || null,
          width: width ?? null,
          height: height ?? null,
          fileSize: fileSize ?? null,
          mimeType: mimeType || null,
          uploadSource: uploadSource || null,
          aspectRatio: aspectRatio ?? null,
          aspectLabel: aspectLabel || null,
          dominantOrientation: dominantOrientation || null,
          contentHash: contentHash || null,
          perceptualHash: perceptualHash || null,
          automation: toJsonField(enrichedAutomation),
        },
      });

      await createCatalogEntityVersion({
        tx,
        entityType: 'GalleryImage',
        entityId: created.id,
        snapshot: created,
        status: 'published',
        createdById: admin.id,
        createdByEmail: admin.email,
        publishedAt: new Date(),
      });

      return created;
    });

    return successResponse(image, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
