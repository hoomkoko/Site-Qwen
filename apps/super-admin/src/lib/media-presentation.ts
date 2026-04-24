export interface MediaPresentationAsset {
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK' | string | null;
  mimeType?: string | null;
  width?: number | null;
  height?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  automation?: Record<string, unknown> | null;
}

export type AdminMediaPreviewSurface =
  | 'browser-card'
  | 'inspector'
  | 'crop-preview'
  | 'review-card'
  | 'reorder-thumb'
  | 'picker-grid'
  | 'picker-chip'
  | 'picker-preview'
  | 'duplicate-card'
  | 'parity-card';

type MediaObjectFit = 'cover' | 'contain';

interface MediaDerivativeRecord {
  url: string;
  width: number | null;
  height: number | null;
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function encodeSvg(value: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value)}`;
}

function getAutomationRecord(asset: MediaPresentationAsset) {
  return asRecord(asset.automation);
}

function getDerivativeRecord(asset: MediaPresentationAsset, key: 'selector' | 'card' | 'detail') {
  const derivatives = asRecord(getAutomationRecord(asset)?.derivatives);
  const derivative = asRecord(derivatives?.[key]);

  if (!derivative) {
    return null;
  }

  const url = asString(derivative.url);
  if (!url) {
    return null;
  }

  return {
    url: resolveAssetRelativeUrl(url, asset),
    width: asNumber(derivative.width),
    height: asNumber(derivative.height),
  } satisfies MediaDerivativeRecord;
}

function getPosterRecord(asset: MediaPresentationAsset) {
  const automation = getAutomationRecord(asset);
  const poster =
    asRecord(automation?.poster) ?? asRecord(asRecord(automation?.derivatives)?.poster);

  if (!poster) {
    return null;
  }

  const url = asString(poster.url);
  if (!url) {
    return null;
  }

  return {
    url: resolveAssetRelativeUrl(url, asset),
    width: asNumber(poster.width),
    height: asNumber(poster.height),
  } satisfies MediaDerivativeRecord;
}

function resolveAssetRelativeUrl(url: string, asset: MediaPresentationAsset) {
  const normalized = url.trim();
  if (!normalized) {
    return normalized;
  }

  if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(normalized)) {
    return normalized;
  }

  if (!normalized.startsWith('/')) {
    return normalized;
  }

  try {
    const origin = new URL(asset.url).origin;
    return `${origin}${normalized}`;
  } catch {
    return normalized;
  }
}

function getDerivedOrientation(asset: MediaPresentationAsset) {
  if (asset.dominantOrientation) {
    return asset.dominantOrientation;
  }

  const width = asset.width ?? null;
  const height = asset.height ?? null;

  if (!width || !height) {
    return null;
  }

  const aspectRatio = width / height;
  if (aspectRatio > 1.05) {
    return 'landscape';
  }
  if (aspectRatio < 0.95) {
    return 'portrait';
  }
  return 'square';
}

function needsContainFit(asset: MediaPresentationAsset, surface: AdminMediaPreviewSurface) {
  if (surface === 'crop-preview') {
    return false;
  }

  const aspectLabel = asset.aspectLabel ?? null;
  const orientation = getDerivedOrientation(asset);
  const isVideo = isVideoMediaAsset(asset);

  if (aspectLabel === 'panorama') {
    return true;
  }

  if (surface === 'inspector' || surface === 'picker-preview') {
    return orientation === 'portrait';
  }

  if (orientation === 'portrait') {
    return true;
  }

  if (isVideo && aspectLabel === 'vertical') {
    return true;
  }

  return false;
}

function getPreferredDerivativeKey(surface: AdminMediaPreviewSurface) {
  if (
    surface === 'reorder-thumb' ||
    surface === 'picker-grid' ||
    surface === 'picker-chip' ||
    surface === 'parity-card'
  ) {
    return 'selector' as const;
  }

  if (surface === 'browser-card' || surface === 'review-card' || surface === 'duplicate-card') {
    return 'card' as const;
  }

  return 'detail' as const;
}

function buildFallbackVideoPoster(asset: MediaPresentationAsset) {
  const width = Math.max(960, Math.round(asset.width ?? 1280));
  const height = Math.max(540, Math.round(asset.height ?? 720));
  const badgeLabel = (asset.aspectLabel ?? getDerivedOrientation(asset) ?? 'video')
    .replaceAll('-', ' ')
    .toUpperCase();

  return encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
      <defs>
        <linearGradient id="admin-video-fallback" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#17344b" />
          <stop offset="52%" stop-color="#0c1f30" />
          <stop offset="100%" stop-color="#050d16" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" rx="28" fill="url(#admin-video-fallback)" />
      <rect x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.44)}" height="10" rx="5" fill="#8dc8ff" fill-opacity="0.6" />
      <circle cx="${Math.round(width / 2)}" cy="${Math.round(height / 2)}" r="${Math.round(
        Math.min(width, height) * 0.13
      )}" fill="#ffffff" fill-opacity="0.16" stroke="#d8f0ff" stroke-opacity="0.24" stroke-width="${Math.max(
        4,
        Math.round(Math.min(width, height) * 0.008)
      )}" />
      <polygon points="${Math.round(width / 2 - width * 0.024)},${Math.round(
        height / 2 - height * 0.048
      )} ${Math.round(width / 2 - width * 0.024)},${Math.round(
        height / 2 + height * 0.048
      )} ${Math.round(width / 2 + width * 0.05)},${Math.round(height / 2)}" fill="#ffffff" fill-opacity="0.92" />
      <text x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.8)}" fill="#ffffff" fill-opacity="0.92" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${Math.max(
        20,
        Math.round(width * 0.032)
      )}" font-weight="700" letter-spacing="1.8">VIDEO</text>
      <text x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.88)}" fill="#d6e7f3" fill-opacity="0.88" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${Math.max(
        14,
        Math.round(width * 0.016)
      )}" font-weight="600" letter-spacing="1.2">${badgeLabel}</text>
    </svg>
  `);
}

export function isVideoMediaAsset(asset: MediaPresentationAsset) {
  return (
    asset.mediaType === 'VIDEO' ||
    asset.mimeType?.toLowerCase().startsWith('video/') ||
    /\.(mp4|mov|webm|ogg|ogv|m4v)(\?.*)?$/i.test(asset.url)
  );
}

export function getAdminMediaStillSource(
  asset: MediaPresentationAsset,
  surface: AdminMediaPreviewSurface
) {
  const objectFit: MediaObjectFit = needsContainFit(asset, surface) ? 'contain' : 'cover';

  if (isVideoMediaAsset(asset)) {
    const poster = getPosterRecord(asset);
    return {
      src: poster?.url ?? buildFallbackVideoPoster(asset),
      width: poster?.width ?? asset.width ?? 1280,
      height: poster?.height ?? asset.height ?? 720,
      objectFit,
    };
  }

  const derivative = getDerivativeRecord(asset, getPreferredDerivativeKey(surface));
  return {
    src: derivative?.url ?? asset.url,
    width: derivative?.width ?? asset.width ?? null,
    height: derivative?.height ?? asset.height ?? null,
    objectFit,
  };
}

export function getAdminMediaPlayerProps(
  asset: MediaPresentationAsset,
  surface: AdminMediaPreviewSurface
) {
  return {
    poster: getPosterRecord(asset)?.url ?? buildFallbackVideoPoster(asset),
    objectFit: needsContainFit(asset, surface) ? ('contain' as const) : ('cover' as const),
  };
}
