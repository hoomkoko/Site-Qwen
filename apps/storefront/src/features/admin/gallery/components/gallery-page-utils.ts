import type { ApiGalleryImage, ApiTour } from '@/lib/api-client';

export type MediaDraft = {
  id: string;
  url: string;
  alt: string;
  category: string;
  author: string;
  orderIndex: string;
};

export type GalleryUploadDateFilter = 'all' | '30d' | '90d' | '365d';

export function emptyDraft(): MediaDraft {
  return {
    id: '',
    url: '',
    alt: '',
    category: '',
    author: '',
    orderIndex: '0',
  };
}

export function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString() : 'N/A';
}

export function getAspectBucket(image: ApiGalleryImage) {
  if (!image.width || !image.height) {
    return 'unknown' as const;
  }

  const ratio = image.width / image.height;
  if (ratio > 1.05) {
    return 'landscape' as const;
  }

  if (ratio < 0.95) {
    return 'portrait' as const;
  }

  return 'square' as const;
}

export function getAspectLabel(image: ApiGalleryImage) {
  switch (getAspectBucket(image)) {
    case 'landscape':
      return 'Landscape';
    case 'portrait':
      return 'Portrait';
    case 'square':
      return 'Square';
    default:
      return 'Unknown ratio';
  }
}

export function matchesUploadWindow(image: ApiGalleryImage, filter: GalleryUploadDateFilter) {
  if (filter === 'all') {
    return true;
  }

  if (!image.createdAt) {
    return false;
  }

  const createdAt = new Date(image.createdAt);
  if (Number.isNaN(createdAt.getTime())) {
    return false;
  }

  const windowDays = filter === '30d' ? 30 : filter === '90d' ? 90 : 365;
  const earliestAllowed = new Date();
  earliestAllowed.setDate(earliestAllowed.getDate() - windowDays);
  return createdAt >= earliestAllowed;
}

export function buildUsageMap(
  images: ApiGalleryImage[],
  homepageImageUrls: string[],
  posts: Array<{ title: string; slug: string; image?: string | null }>,
  tours: ApiTour[]
) {
  const map = new Map<string, string[]>();

  const append = (url: string | null | undefined, label: string) => {
    if (!url) {
      return;
    }

    const entries = map.get(url) ?? [];
    entries.push(label);
    map.set(url, entries);
  };

  homepageImageUrls.forEach((url, index) => append(url, `Homepage hero ${index + 1}`));

  posts.forEach((post) => {
    append(post.image, `Post: ${post.title}`);
  });

  tours.forEach((tour) => {
    append(tour.mainImage ?? tour.image, `Tour cover: ${tour.title}`);
    (tour.gallery ?? []).forEach((url) => append(url, `Tour gallery: ${tour.title}`));
  });

  images.forEach((image) => {
    if (!map.has(image.url)) {
      map.set(image.url, []);
    }
  });

  return map;
}

export const GALLERY_FILTER_DEFAULTS = {
  category: 'all',
  status: 'active',
  usage: 'all',
  alt: 'all',
  uploadDate: 'all',
  aspect: 'all',
};
