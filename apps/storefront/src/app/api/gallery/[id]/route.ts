export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { updateGallerySchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { createCatalogEntityVersion } from '@/features/admin/catalog/lib/catalog-version-store';
import { attachDuplicateInsights } from '@/lib/media-automation';

type Params = { params: Promise<{ id: string }> };

function toJsonField(value: Record<string, unknown> | null | undefined) {
  return value ? (value as Prisma.InputJsonValue) : Prisma.DbNull;
}

async function buildAutomationWithDuplicates(input: {
  imageId: string;
  automation?: Record<string, unknown> | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
}) {
  if (!input.automation && !input.contentHash && !input.perceptualHash) {
    return null;
  }

  const candidates = await prisma.galleryImage.findMany({
    where: {
      isDeleted: false,
      id: { not: input.imageId },
    },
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

async function findUsageReferences(url: string) {
  const [posts, tours, homepageSettings] = await Promise.all([
    prisma.post.findMany({
      where: { image: url },
      select: { title: true },
    }),
    prisma.tour.findMany({
      where: {
        OR: [
          { mainImage: url },
          { images: { has: url } },
          { sideImages: { has: url } },
          { gallery: { has: url } },
        ],
      },
      select: {
        title: true,
        mainImage: true,
        images: true,
        sideImages: true,
        gallery: true,
      },
    }),
    prisma.siteSetting.findMany({
      where: {
        key: { in: ['hero_image_urls', 'homepage_draft_snapshot'] },
        value: { contains: url },
      },
      select: { key: true, value: true },
    }),
  ]);

  const usage = new Set<string>();

  posts.forEach((post) => {
    usage.add(`Post: ${post.title}`);
  });

  tours.forEach((tour) => {
    if (tour.mainImage === url || tour.images?.includes(url) || tour.sideImages?.includes(url)) {
      usage.add(`Tour cover: ${tour.title}`);
    }

    if (tour.gallery?.includes(url)) {
      usage.add(`Tour gallery: ${tour.title}`);
    }
  });

  homepageSettings.forEach((setting) => {
    try {
      const parsed = JSON.parse(setting.value);

      if (setting.key === 'hero_image_urls' && Array.isArray(parsed)) {
        parsed.forEach((imageUrl, index) => {
          if (imageUrl === url) {
            usage.add(`Homepage hero ${index + 1}`);
          }
        });
        return;
      }

      const draftHeroUrls =
        parsed && typeof parsed === 'object' && parsed.hero && typeof parsed.hero === 'object'
          ? (parsed.hero as { imageUrls?: unknown }).imageUrls
          : null;

      if (Array.isArray(draftHeroUrls)) {
        draftHeroUrls.forEach((imageUrl, index) => {
          if (imageUrl === url) {
            usage.add(`Homepage draft hero ${index + 1}`);
          }
        });
        return;
      }

      if (setting.value.includes(url)) {
        usage.add('Homepage draft');
      }
    } catch {
      if (setting.value.includes(url)) {
        usage.add(setting.key === 'hero_image_urls' ? 'Homepage hero' : 'Homepage draft');
      }
    }
  });

  return Array.from(usage);
}

// PUT /api/gallery/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('gallery:manage');
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) return errorResponse('Image not found', 404);

    const validation = validateBody(updateGallerySchema, body);
    if (!validation.success) return validation.response;
    const data = validation.data;
    const enrichedAutomation = await buildAutomationWithDuplicates({
      imageId: id,
      automation:
        data.automation !== undefined
          ? (data.automation as Record<string, unknown> | null)
          : ((existing.automation as Record<string, unknown> | null | undefined) ?? null),
      contentHash:
        data.contentHash !== undefined ? data.contentHash : (existing.contentHash ?? null),
      perceptualHash:
        data.perceptualHash !== undefined ? data.perceptualHash : (existing.perceptualHash ?? null),
    });

    const image = await prisma.$transaction(async (tx) => {
      const updated = await tx.galleryImage.update({
        where: { id },
        data: {
          url: data.url ?? existing.url,
          mediaType: data.mediaType !== undefined ? data.mediaType : existing.mediaType,
          alt: data.alt !== undefined ? data.alt : existing.alt,
          category: data.category !== undefined ? data.category : existing.category,
          orderIndex: data.orderIndex ?? existing.orderIndex,
          author: data.author !== undefined ? data.author : existing.author,
          width: data.width !== undefined ? data.width : existing.width,
          height: data.height !== undefined ? data.height : existing.height,
          fileSize: data.fileSize !== undefined ? data.fileSize : existing.fileSize,
          mimeType: data.mimeType !== undefined ? data.mimeType : existing.mimeType,
          uploadSource: data.uploadSource !== undefined ? data.uploadSource : existing.uploadSource,
          aspectRatio: data.aspectRatio !== undefined ? data.aspectRatio : existing.aspectRatio,
          aspectLabel: data.aspectLabel !== undefined ? data.aspectLabel : existing.aspectLabel,
          dominantOrientation:
            data.dominantOrientation !== undefined
              ? data.dominantOrientation
              : existing.dominantOrientation,
          contentHash: data.contentHash !== undefined ? data.contentHash : existing.contentHash,
          perceptualHash:
            data.perceptualHash !== undefined ? data.perceptualHash : existing.perceptualHash,
          automation: toJsonField(enrichedAutomation),
          isDeleted: data.isDeleted !== undefined ? data.isDeleted : existing.isDeleted,
          deletedAt:
            data.isDeleted === false
              ? null
              : data.deletedAt !== undefined
                ? data.deletedAt
                  ? new Date(data.deletedAt)
                  : null
                : existing.deletedAt,
        },
      });

      await createCatalogEntityVersion({
        tx,
        entityType: 'GalleryImage',
        entityId: id,
        snapshot: updated,
        before: existing,
        status: updated.isDeleted ? 'archived' : 'published',
        createdById: admin.id,
        createdByEmail: admin.email,
        publishedAt: updated.isDeleted ? null : new Date(),
      });

      return updated;
    });

    return successResponse(image);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/gallery/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('gallery:manage');
    const { id } = await params;
    const forceDelete = req.nextUrl.searchParams.get('force') === '1';
    const hardDelete = req.nextUrl.searchParams.get('hard') === '1';

    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) return errorResponse('Image not found', 404);

    const usage = await findUsageReferences(existing.url);
    if (hardDelete && usage.length > 0 && !forceDelete) {
      return NextResponse.json(
        {
          error: 'Media is still referenced and requires confirmation before deletion.',
          usage,
        },
        { status: 409 }
      );
    }

    if (!hardDelete) {
      const archived = await prisma.$transaction(async (tx) => {
        const updated = await tx.galleryImage.update({
          where: { id },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
          },
        });

        await createCatalogEntityVersion({
          tx,
          entityType: 'GalleryImage',
          entityId: id,
          snapshot: updated,
          before: existing,
          status: 'archived',
          changeNote: 'Media archived in catalog workspace.',
          createdById: admin.id,
          createdByEmail: admin.email,
        });

        return updated;
      });

      await logAudit({
        userId: admin.id,
        userEmail: admin.email ?? '',
        action: 'ARCHIVE_GALLERY_IMAGE',
        targetType: 'GalleryImage',
        targetId: id,
        metadata: { forced: forceDelete, usage },
        ip: getClientIp(req),
      });
      log('info', 'ADMIN_ACTION', {
        userId: admin.id,
        ip: getClientIp(req),
        details: { action: 'ARCHIVE_GALLERY_IMAGE', targetId: id },
      });

      return successResponse({ message: 'Image archived', image: archived });
    }

    // Delete physical file for uploads only (fotolar/ are shared, leave them)
    if (existing.url.startsWith('/uploads/')) {
      const filePath = join(process.cwd(), 'public', existing.url);
      await unlink(filePath).catch(() => {
        /* already missing — ignore */
      });
    }

    await prisma.$transaction(async (tx) => {
      await createCatalogEntityVersion({
        tx,
        entityType: 'GalleryImage',
        entityId: id,
        snapshot: { ...existing, isDeleted: true, deletedAt: new Date().toISOString() },
        before: existing,
        status: 'archived',
        changeNote: 'Media permanently deleted from the library.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      await tx.galleryImage.delete({ where: { id } });
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'PURGE_GALLERY_IMAGE',
      targetType: 'GalleryImage',
      targetId: id,
      metadata: { forced: forceDelete, usage, hardDelete: true },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'PURGE_GALLERY_IMAGE', targetId: id },
    });

    return successResponse({ message: 'Image deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
