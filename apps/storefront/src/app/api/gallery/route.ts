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

type UsageAggregate = {
  references: Set<string>;
  surfaces: Set<string>;
};

function pushUsage(
  usageByUrl: Map<string, UsageAggregate>,
  url: string,
  surface: string,
  reference: string
) {
  if (!url || !usageByUrl.has(url)) {
    return;
  }

  const usage = usageByUrl.get(url)!;
  usage.surfaces.add(surface);
  usage.references.add(reference);
}

async function buildUsageMap(urls: string[]) {
  const usageByUrl = new Map<string, UsageAggregate>();
  urls.forEach((url) => {
    usageByUrl.set(url, { references: new Set<string>(), surfaces: new Set<string>() });
  });

  if (!urls.length) {
    return usageByUrl;
  }

  const [posts, tours, settings] = await Promise.all([
    prisma.post.findMany({
      where: { image: { in: urls } },
      select: { image: true, title: true },
    }),
    prisma.tour.findMany({
      where: {
        OR: [
          { mainImage: { in: urls } },
          { images: { hasSome: urls } },
          { sideImages: { hasSome: urls } },
          { gallery: { hasSome: urls } },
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
      },
      select: { key: true, value: true },
    }),
  ]);

  posts.forEach((post) => {
    if (post.image) {
      pushUsage(usageByUrl, post.image, 'post', `Post: ${post.title}`);
    }
  });

  tours.forEach((tour) => {
    if (tour.mainImage) {
      pushUsage(usageByUrl, tour.mainImage, 'tour-cover', `Tour cover: ${tour.title}`);
    }

    (tour.images ?? []).forEach((url) => {
      pushUsage(usageByUrl, url, 'tour-side-image', `Tour side image: ${tour.title}`);
    });

    (tour.sideImages ?? []).forEach((url) => {
      pushUsage(usageByUrl, url, 'tour-side-image', `Tour side image: ${tour.title}`);
    });

    (tour.gallery ?? []).forEach((url) => {
      pushUsage(usageByUrl, url, 'tour-gallery', `Tour gallery: ${tour.title}`);
    });
  });

  settings.forEach((setting) => {
    if (setting.key === 'hero_image_urls') {
      try {
        const parsed = JSON.parse(setting.value);
        if (Array.isArray(parsed)) {
          parsed.forEach((url) => {
            if (typeof url === 'string') {
              pushUsage(usageByUrl, url, 'homepage', 'Homepage hero image');
            }
          });
        }
      } catch {
        /* ignore malformed setting */
      }
      return;
    }

    if (setting.key === 'homepage_draft_snapshot') {
      try {
        const parsed = JSON.parse(setting.value);
        const heroUrls =
          parsed && typeof parsed === 'object' && parsed.hero && typeof parsed.hero === 'object'
            ? (parsed.hero as { imageUrls?: unknown }).imageUrls
            : null;

        if (Array.isArray(heroUrls)) {
          heroUrls.forEach((url) => {
            if (typeof url === 'string') {
              pushUsage(usageByUrl, url, 'homepage', 'Homepage draft hero image');
            }
          });
        }
      } catch {
        /* ignore malformed setting */
      }
    }
  });

  return usageByUrl;
}

// GET /api/gallery — public list
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const rawCategory = req.nextUrl.searchParams.get('category');
    const category = rawCategory?.trim();
    const includeDeleted = req.nextUrl.searchParams.get('includeDeleted') === '1';
    const deletedOnly = req.nextUrl.searchParams.get('deletedOnly') === '1';
    const includeUsage = req.nextUrl.searchParams.get('includeUsage') === '1';

    if (includeDeleted || deletedOnly || includeUsage) {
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
    const usageByUrl = includeUsage
      ? await buildUsageMap([...new Set(images.map((image) => image.url).filter(Boolean))])
      : new Map<string, UsageAggregate>();
    const imagesWithUsage = images.map((image) => {
      const usage = usageByUrl.get(image.url);

      return {
        ...image,
        usageCount: usage ? usage.references.size : 0,
        usageReferences: usage ? [...usage.references].slice(0, 20) : [],
        usageSurfaces: usage ? [...usage.surfaces] : [],
      };
    });

    return successResponse({
      images: imagesWithUsage,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log('error', 'GALLERY_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/gallery — admin: add shared media asset
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('gallery:manage');
    const body = await req.json();

    const validation = validateBody(createGallerySchema, body);
    if (!validation.success) return validation.response;
    const {
      url,
      mediaType,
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
          mediaType,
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
