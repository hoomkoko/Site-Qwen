import type { ApiGalleryImage, ApiTour } from '@/lib/api-client';

export type AdminMediaPickerCategory =
  | 'all'
  | 'tours'
  | 'homepage'
  | 'blog'
  | 'uploads'
  | 'uncategorized';

export const ADMIN_MEDIA_PICKER_CATEGORIES: Array<{
  id: AdminMediaPickerCategory;
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'tours', label: 'Tours' },
  { id: 'homepage', label: 'Homepage' },
  { id: 'blog', label: 'Blog' },
  { id: 'uploads', label: 'Uploads' },
  { id: 'uncategorized', label: 'Uncategorized' },
];

type UsagePost = {
  title?: string | null;
  image?: string | null;
};

function getImageKey(image: ApiGalleryImage) {
  return image.id || image.url;
}

function appendUsage(map: Map<string, string[]>, url: string | null | undefined, label: string) {
  if (!url) {
    return;
  }

  const current = map.get(url) ?? [];
  current.push(label);
  map.set(url, current);
}

function dedupe(values: string[]) {
  return Array.from(new Set(values));
}

export function mergeGalleryImages(primary: ApiGalleryImage[], secondary: ApiGalleryImage[]) {
  const map = new Map<string, ApiGalleryImage>();

  [...secondary, ...primary].forEach((image) => {
    map.set(getImageKey(image), image);
  });

  return Array.from(map.values());
}

export function buildAdminMediaUsageMap(
  images: ApiGalleryImage[],
  homepageImageUrls: string[],
  posts: UsagePost[],
  tours: ApiTour[]
) {
  const map = new Map<string, string[]>();

  images.forEach((image) => {
    if (Array.isArray(image.usage) && image.usage.length > 0) {
      map.set(
        image.url,
        dedupe(image.usage.filter((value): value is string => typeof value === 'string'))
      );
      return;
    }

    map.set(image.url, []);
  });

  homepageImageUrls.forEach((url, index) => appendUsage(map, url, `Homepage hero ${index + 1}`));

  posts.forEach((post) => {
    appendUsage(map, post.image, `Post: ${post.title || 'Untitled post'}`);
  });

  tours.forEach((tour) => {
    appendUsage(map, tour.mainImage ?? tour.image, `Tour cover: ${tour.title}`);
    (tour.gallery ?? []).forEach((url) => appendUsage(map, url, `Tour gallery: ${tour.title}`));
  });

  map.forEach((values, key) => {
    map.set(key, dedupe(values.filter(Boolean)));
  });

  return map;
}

function matchesCategoryTokens(image: ApiGalleryImage, tokens: string[]) {
  const category = image.category?.trim().toLowerCase() ?? '';
  return tokens.some((token) => category.includes(token));
}

export function matchesAdminMediaPickerCategory(
  image: ApiGalleryImage,
  category: AdminMediaPickerCategory
) {
  switch (category) {
    case 'all':
      return true;
    case 'tours':
      return matchesCategoryTokens(image, ['tour', 'experience', 'activity']);
    case 'homepage':
      return matchesCategoryTokens(image, ['home', 'hero', 'landing']);
    case 'blog':
      return matchesCategoryTokens(image, ['blog', 'post', 'article']);
    case 'uploads':
      return matchesCategoryTokens(image, ['upload', 'library', 'media']);
    case 'uncategorized':
      return !(image.category?.trim() ?? '');
    default:
      return true;
  }
}

export function filterAdminMediaImages(
  images: ApiGalleryImage[],
  query: string,
  category: AdminMediaPickerCategory
) {
  const normalized = query.trim().toLowerCase();

  return images.filter((image) => {
    if (!matchesAdminMediaPickerCategory(image, category)) {
      return false;
    }

    if (!normalized) {
      return true;
    }

    return [image.alt, image.category, image.author, image.url].some((value) =>
      String(value ?? '')
        .toLowerCase()
        .includes(normalized)
    );
  });
}

export function formatAdminMediaFileSize(value?: number | null) {
  if (!value || value <= 0) {
    return 'Unknown';
  }

  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${Math.round(value / 1024)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatAdminMediaDimensions(image: ApiGalleryImage) {
  if (!image.width || !image.height) {
    return 'Unknown';
  }

  return `${image.width} x ${image.height}`;
}
