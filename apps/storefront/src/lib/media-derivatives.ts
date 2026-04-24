import sharp from 'sharp';

import { writeUploadFile } from '@/lib/upload-storage';

const IMAGE_DERIVATIVE_PRESETS = [
  {
    key: 'selector',
    maxWidth: 240,
    maxHeight: 240,
    quality: 70,
    purpose: 'Compact media pickers, chips, and queue selectors.',
  },
  {
    key: 'card',
    maxWidth: 560,
    maxHeight: 420,
    quality: 76,
    purpose: 'Gallery grids, review cards, and reorder boards.',
  },
  {
    key: 'detail',
    maxWidth: 1120,
    maxHeight: 1120,
    quality: 82,
    purpose: 'Inspector previews and large admin detail surfaces.',
  },
] as const;

export type ImageDerivativeKey = (typeof IMAGE_DERIVATIVE_PRESETS)[number]['key'];

export interface StoredMediaDerivative {
  key: ImageDerivativeKey | 'poster';
  url: string;
  width: number | null;
  height: number | null;
  fileSize: number;
  mimeType: 'image/webp';
  purpose: string;
  maxWidth?: number;
  maxHeight?: number;
  generated: true;
}

export interface MediaShapeMetadata {
  aspectRatio: number | null;
  aspectLabel: string | null;
  dominantOrientation: string | null;
}

function normalizeDimension(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

function buildDerivativeFilename(baseFilename: string, suffix: string) {
  const extensionIndex = baseFilename.lastIndexOf('.');
  const stem = extensionIndex >= 0 ? baseFilename.slice(0, extensionIndex) : baseFilename;
  return `${stem}-${suffix}.webp`;
}

function formatDurationLabel(durationSeconds: number | null) {
  if (durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return null;
  }

  const totalSeconds = Math.max(0, Math.round(durationSeconds));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}:${String(remainingMinutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function escapeSvgText(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function deriveMediaShapeMetadata(input: {
  width?: number | null;
  height?: number | null;
}): MediaShapeMetadata {
  const width = normalizeDimension(input.width);
  const height = normalizeDimension(input.height);

  if (!width || !height) {
    return {
      aspectRatio: null,
      aspectLabel: null,
      dominantOrientation: null,
    };
  }

  const aspectRatio = Number((width / height).toFixed(4));

  let aspectLabel: string;
  if (aspectRatio >= 2.2) {
    aspectLabel = 'panorama';
  } else if (aspectRatio >= 1.55) {
    aspectLabel = 'hero-landscape';
  } else if (aspectRatio >= 1.15) {
    aspectLabel = 'landscape';
  } else if (aspectRatio >= 0.9) {
    aspectLabel = 'square';
  } else if (aspectRatio >= 0.7) {
    aspectLabel = 'portrait';
  } else {
    aspectLabel = 'vertical';
  }

  const dominantOrientation =
    aspectRatio > 1.05 ? 'landscape' : aspectRatio < 0.95 ? 'portrait' : 'square';

  return {
    aspectRatio,
    aspectLabel,
    dominantOrientation,
  };
}

export async function createImageDerivatives(input: { buffer: Buffer; baseFilename: string }) {
  const entries = await Promise.all(
    IMAGE_DERIVATIVE_PRESETS.map(async (preset) => {
      const derivativeBuffer = await sharp(input.buffer)
        .resize(preset.maxWidth, preset.maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: preset.quality })
        .toBuffer();

      const derivativeMetadata = await sharp(derivativeBuffer).metadata();
      const filename = buildDerivativeFilename(input.baseFilename, preset.key);
      await writeUploadFile(filename, derivativeBuffer, 'derivatives');

      return [
        preset.key,
        {
          key: preset.key,
          url: `/uploads/derivatives/${filename}`,
          width: normalizeDimension(derivativeMetadata.width),
          height: normalizeDimension(derivativeMetadata.height),
          fileSize: derivativeBuffer.length,
          mimeType: 'image/webp' as const,
          purpose: preset.purpose,
          maxWidth: preset.maxWidth,
          maxHeight: preset.maxHeight,
          generated: true as const,
        },
      ] as const;
    })
  );

  return Object.fromEntries(entries) as Record<ImageDerivativeKey, StoredMediaDerivative>;
}

export async function createVideoPosterDerivative(input: {
  baseFilename: string;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
}) {
  const width = normalizeDimension(input.width) ?? 1600;
  const height = normalizeDimension(input.height) ?? 900;
  const durationLabel = formatDurationLabel(input.durationSeconds ?? null);
  const badgeLabel = input.aspectLabel
    ? input.aspectLabel.replaceAll('-', ' ').toUpperCase()
    : input.dominantOrientation
      ? input.dominantOrientation.toUpperCase()
      : 'VIDEO';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
      <defs>
        <linearGradient id="media-poster-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#14324b" />
          <stop offset="48%" stop-color="#0d2234" />
          <stop offset="100%" stop-color="#050d17" />
        </linearGradient>
        <linearGradient id="media-poster-accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#89c7ff" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#d6efff" stop-opacity="0.12" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" rx="28" fill="url(#media-poster-sheen)" />
      <rect x="0" y="${Math.round(height * 0.62)}" width="${width}" height="${Math.round(height * 0.38)}" fill="#02060d" fill-opacity="0.36" />
      <rect x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.12)}" width="${Math.round(width * 0.46)}" height="10" rx="5" fill="url(#media-poster-accent)" />
      <circle cx="${Math.round(width / 2)}" cy="${Math.round(height / 2)}" r="${Math.round(Math.min(width, height) * 0.13)}" fill="#ffffff" fill-opacity="0.14" stroke="#d7f0ff" stroke-opacity="0.24" stroke-width="${Math.max(4, Math.round(Math.min(width, height) * 0.008))}" />
      <polygon points="${Math.round(width / 2 - width * 0.025)},${Math.round(height / 2 - height * 0.05)} ${Math.round(width / 2 - width * 0.025)},${Math.round(height / 2 + height * 0.05)} ${Math.round(width / 2 + width * 0.055)},${Math.round(height / 2)}" fill="#ffffff" fill-opacity="0.92" />
      <text x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.78)}" fill="#ffffff" fill-opacity="0.92" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${Math.max(24, Math.round(width * 0.038))}" font-weight="700" letter-spacing="1.8">VIDEO PREVIEW</text>
      <text x="${Math.round(width * 0.07)}" y="${Math.round(height * 0.86)}" fill="#d6e6f2" fill-opacity="0.9" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${Math.max(16, Math.round(width * 0.02))}" font-weight="600" letter-spacing="1.2">${escapeSvgText(badgeLabel)}</text>
      ${durationLabel ? `<text x="${Math.round(width * 0.93)}" y="${Math.round(height * 0.12)}" text-anchor="end" fill="#ffffff" fill-opacity="0.92" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${Math.max(16, Math.round(width * 0.018))}" font-weight="700">${escapeSvgText(durationLabel)}</text>` : ''}
    </svg>
  `;

  const posterBuffer = await sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer();
  const posterMetadata = await sharp(posterBuffer).metadata();
  const filename = buildDerivativeFilename(input.baseFilename, 'poster');
  await writeUploadFile(filename, posterBuffer, 'derivatives');

  return {
    key: 'poster' as const,
    url: `/uploads/derivatives/${filename}`,
    width: normalizeDimension(posterMetadata.width),
    height: normalizeDimension(posterMetadata.height),
    fileSize: posterBuffer.length,
    mimeType: 'image/webp' as const,
    purpose: 'Video poster preview for dense admin media surfaces.',
    generated: true as const,
  } satisfies StoredMediaDerivative;
}
