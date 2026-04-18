import type { Prisma, PrismaClient } from '@/generated/prisma';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

function normalizeAssetUrl(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function isGalleryBackedUploadUrl(url: string) {
  return url.startsWith('/uploads/');
}

async function getActiveGalleryUrlSet(tx: PrismaScope, urls: string[]) {
  const candidates = [...new Set(urls.map((url) => normalizeAssetUrl(url)).filter(Boolean))].filter(
    isGalleryBackedUploadUrl
  );

  if (candidates.length === 0) {
    return new Set<string>();
  }

  const activeImages = await tx.galleryImage.findMany({
    where: {
      isDeleted: false,
      url: { in: candidates },
    },
    select: { url: true },
  });

  return new Set(activeImages.map((image) => image.url));
}

export async function filterActiveGalleryAssetUrls(tx: PrismaScope, urls: string[]) {
  const normalized = urls.map((url) => normalizeAssetUrl(url)).filter(Boolean);
  const activeGalleryUrls = await getActiveGalleryUrlSet(tx, normalized);

  return normalized.filter((url) => !isGalleryBackedUploadUrl(url) || activeGalleryUrls.has(url));
}

export async function sanitizeGalleryAssetUrl(
  tx: PrismaScope,
  url: string | null | undefined
): Promise<string> {
  const normalized = normalizeAssetUrl(url);

  if (!normalized) {
    return '';
  }

  if (!isGalleryBackedUploadUrl(normalized)) {
    return normalized;
  }

  const activeGalleryUrls = await getActiveGalleryUrlSet(tx, [normalized]);
  return activeGalleryUrls.has(normalized) ? normalized : '';
}

export async function sanitizeHomepageBlocksGalleryAssets(
  tx: PrismaScope,
  blocks: Array<Record<string, unknown>>
) {
  const candidateUrls: string[] = [];

  for (const block of blocks) {
    const content =
      block.content && typeof block.content === 'object' && !Array.isArray(block.content)
        ? (block.content as Record<string, unknown>)
        : null;

    if (!content) {
      continue;
    }

    if (typeof content.mediaUrl === 'string') {
      candidateUrls.push(content.mediaUrl);
    }

    if (Array.isArray(content.mediaUrls)) {
      candidateUrls.push(
        ...content.mediaUrls.filter((value): value is string => typeof value === 'string')
      );
    }
  }

  const activeGalleryUrls = await getActiveGalleryUrlSet(tx, candidateUrls);

  return blocks.map((block) => {
    const content =
      block.content && typeof block.content === 'object' && !Array.isArray(block.content)
        ? (block.content as Record<string, unknown>)
        : null;

    if (!content) {
      return block;
    }

    const nextContent: Record<string, unknown> = { ...content };

    if (typeof content.mediaUrl === 'string') {
      const url = normalizeAssetUrl(content.mediaUrl);
      nextContent.mediaUrl =
        !url || !isGalleryBackedUploadUrl(url) || activeGalleryUrls.has(url) ? url : '';
    }

    if (Array.isArray(content.mediaUrls)) {
      nextContent.mediaUrls = content.mediaUrls
        .filter((value): value is string => typeof value === 'string')
        .map((value) => normalizeAssetUrl(value))
        .filter(
          (url) => url.length > 0 && (!isGalleryBackedUploadUrl(url) || activeGalleryUrls.has(url))
        );
    }

    return {
      ...block,
      content: nextContent,
    };
  });
}

export async function sanitizeTourGalleryMediaSnapshot<T extends Record<string, unknown>>(
  tx: PrismaScope,
  snapshot: T
) {
  const candidateUrls = [
    typeof snapshot.mainImage === 'string' ? snapshot.mainImage : '',
    ...(Array.isArray(snapshot.sideImages)
      ? snapshot.sideImages.filter((value): value is string => typeof value === 'string')
      : []),
    ...(Array.isArray(snapshot.images)
      ? snapshot.images.filter((value): value is string => typeof value === 'string')
      : []),
    ...(Array.isArray(snapshot.gallery)
      ? snapshot.gallery.filter((value): value is string => typeof value === 'string')
      : []),
  ];

  const activeGalleryUrls = await getActiveGalleryUrlSet(tx, candidateUrls);
  const keep = (value: unknown) => {
    const url = normalizeAssetUrl(value);
    return url.length > 0 && (!isGalleryBackedUploadUrl(url) || activeGalleryUrls.has(url));
  };

  return {
    ...snapshot,
    mainImage: keep(snapshot.mainImage) ? normalizeAssetUrl(snapshot.mainImage) : null,
    sideImages: Array.isArray(snapshot.sideImages)
      ? snapshot.sideImages.filter(keep).map(normalizeAssetUrl)
      : [],
    images: Array.isArray(snapshot.images)
      ? snapshot.images.filter(keep).map(normalizeAssetUrl)
      : [],
    gallery: Array.isArray(snapshot.gallery)
      ? snapshot.gallery.filter(keep).map(normalizeAssetUrl)
      : [],
  };
}
