import { stat } from 'fs/promises';
import { join } from 'path';
import { getUploadDirectoryCandidates } from '@/lib/upload-storage';

const UPLOAD_PREFIX = '/uploads/';
const MEDIA_URL_KEYS = new Set(['url', 'image', 'ogImage', 'imageUrl', 'mediaUrl', 'src']);
const MEDIA_URL_LIST_KEYS = new Set(['images', 'mediaUrls']);

function normalizeAssetUrl(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function normalizeUploadPath(url: string) {
  const trimmed = normalizeAssetUrl(url);
  if (!trimmed.startsWith(UPLOAD_PREFIX)) {
    return '';
  }

  const [pathOnly] = trimmed.split(/[?#]/, 1);
  const relativePath = pathOnly.slice(UPLOAD_PREFIX.length).replace(/^\/+/, '');
  if (relativePath.includes('\\')) {
    return '';
  }

  const normalized = relativePath.replace(/[\\/]+/g, '/');

  if (
    normalized.startsWith('/') ||
    normalized.split('/').some((segment) => segment === '..' || segment === '')
  ) {
    return '';
  }

  return normalized;
}

async function uploadPathExists(relativePath: string) {
  if (!relativePath) {
    return false;
  }

  for (const directory of getUploadDirectoryCandidates()) {
    try {
      await stat(join(directory, relativePath));
      return true;
    } catch {
      // Try the next mirrored upload directory.
    }
  }

  return false;
}

export async function sanitizeLocalUploadAssetUrl(url: string | null | undefined): Promise<string> {
  const normalized = normalizeAssetUrl(url);
  if (!normalized) {
    return '';
  }

  const isLocalUpload = normalized.startsWith(UPLOAD_PREFIX);
  const relativePath = normalizeUploadPath(normalized);
  if (!relativePath) {
    return isLocalUpload ? '' : normalized;
  }

  return (await uploadPathExists(relativePath)) ? normalized : '';
}

export async function filterExistingLocalUploadUrls(urls: string[]) {
  const sanitized = await Promise.all(urls.map((url) => sanitizeLocalUploadAssetUrl(url)));
  return sanitized.filter((url) => url.length > 0);
}

export async function sanitizeUserUploadAvatar<T extends { image?: unknown }>(user: T): Promise<T> {
  if (!('image' in user)) {
    return user;
  }

  return {
    ...user,
    image: await sanitizeLocalUploadAssetUrl(
      typeof user.image === 'string' ? user.image : undefined
    ),
  };
}

async function sanitizeStructuredMedia(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(value.map((item) => sanitizeStructuredMedia(item)));
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  const nextEntries = await Promise.all(
    Object.entries(value).map(async ([key, entryValue]) => {
      if (MEDIA_URL_KEYS.has(key) && typeof entryValue === 'string') {
        return [key, await sanitizeLocalUploadAssetUrl(entryValue)] as const;
      }

      if (MEDIA_URL_LIST_KEYS.has(key) && Array.isArray(entryValue)) {
        return [
          key,
          await filterExistingLocalUploadUrls(
            entryValue.filter((item): item is string => typeof item === 'string')
          ),
        ] as const;
      }

      return [key, await sanitizeStructuredMedia(entryValue)] as const;
    })
  );

  return Object.fromEntries(nextEntries);
}

export async function sanitizePostUploadContent(content: unknown) {
  if (typeof content === 'string') {
    const trimmed = content.trim();
    if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) {
      return content;
    }

    try {
      const parsed = JSON.parse(content) as unknown;
      return sanitizeStructuredMedia(parsed);
    } catch {
      return content;
    }
  }

  return sanitizeStructuredMedia(content);
}

export async function sanitizePostUploadAssets<T extends Record<string, unknown>>(post: T) {
  const nextContent =
    post.content !== undefined ? await sanitizePostUploadContent(post.content) : post.content;

  const nextAuthor =
    post.author && typeof post.author === 'object' && !Array.isArray(post.author)
      ? await sanitizeUserUploadAvatar(post.author as { image?: unknown })
      : post.author;

  return {
    ...post,
    image: await sanitizeLocalUploadAssetUrl(
      typeof post.image === 'string' ? post.image : undefined
    ),
    ogImage: await sanitizeLocalUploadAssetUrl(
      typeof post.ogImage === 'string' ? post.ogImage : undefined
    ),
    content: nextContent,
    author: nextAuthor,
  };
}
