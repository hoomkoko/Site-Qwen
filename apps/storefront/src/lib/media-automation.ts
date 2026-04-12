import { createHash } from 'crypto';

import sharp from 'sharp';

export interface MediaAutomationPayload {
  aspectRatio: number | null;
  aspectLabel: string | null;
  dominantOrientation: string | null;
  contentHash: string | null;
  perceptualHash: string | null;
  automation: Record<string, unknown> | null;
}

export interface DuplicateCandidateRecord {
  id: string;
  contentHash?: string | null;
  perceptualHash?: string | null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeAspectRatio(width?: number | null, height?: number | null) {
  if (!width || !height || width <= 0 || height <= 0) {
    return null;
  }

  return Number((width / height).toFixed(4));
}

function deriveOrientation(aspectRatio: number | null) {
  if (aspectRatio === null) {
    return null;
  }

  if (aspectRatio > 1.05) {
    return 'landscape';
  }

  if (aspectRatio < 0.95) {
    return 'portrait';
  }

  return 'square';
}

function deriveAspectLabel(aspectRatio: number | null) {
  if (aspectRatio === null) {
    return null;
  }

  if (aspectRatio >= 2.2) {
    return 'panorama';
  }

  if (aspectRatio >= 1.55) {
    return 'hero-landscape';
  }

  if (aspectRatio >= 1.15) {
    return 'landscape';
  }

  if (aspectRatio >= 0.9) {
    return 'square';
  }

  if (aspectRatio >= 0.7) {
    return 'portrait';
  }

  return 'vertical';
}

function isHeroSuitable(
  width?: number | null,
  height?: number | null,
  aspectRatio: number | null = null
) {
  return Boolean(
    width &&
    height &&
    width >= 1400 &&
    height >= 800 &&
    aspectRatio !== null &&
    aspectRatio >= 1.35 &&
    aspectRatio <= 2.4
  );
}

function isVerticalSuitable(
  width?: number | null,
  height?: number | null,
  aspectRatio: number | null = null
) {
  return Boolean(
    width && height && width >= 800 && height >= 1400 && aspectRatio !== null && aspectRatio <= 0.8
  );
}

function deriveQualityScore(params: {
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  aspectRatio: number | null;
}) {
  const { width, height, fileSize, aspectRatio } = params;
  let score = 48;

  if ((width ?? 0) >= 1600) score += 18;
  else if ((width ?? 0) >= 1200) score += 12;
  else if ((width ?? 0) >= 900) score += 6;

  if ((height ?? 0) >= 1200) score += 14;
  else if ((height ?? 0) >= 800) score += 10;
  else if ((height ?? 0) >= 600) score += 4;

  if (fileSize && fileSize > 0) {
    if (fileSize <= 900_000) score += 10;
    else if (fileSize <= 2_000_000) score += 6;
    else if (fileSize > 4_000_000) score -= 6;
  }

  if (aspectRatio !== null && aspectRatio >= 1.2 && aspectRatio <= 2.2) {
    score += 6;
  }

  return clamp(Math.round(score), 10, 100);
}

function deriveWarnings(params: {
  width?: number | null;
  height?: number | null;
  aspectRatio: number | null;
  qualityScore: number;
}) {
  const { width, height, aspectRatio, qualityScore } = params;
  const warnings: string[] = [];

  if ((width ?? 0) < 1200 || (height ?? 0) < 800) {
    warnings.push('resolution-low');
  }

  if (aspectRatio !== null && aspectRatio > 2.6) {
    warnings.push('crop-risk-panorama');
  }

  if (aspectRatio !== null && aspectRatio < 0.55) {
    warnings.push('crop-risk-extreme-vertical');
  }

  if (qualityScore < 65) {
    warnings.push('quality-review');
  }

  return warnings;
}

async function computePerceptualHash(buffer: Buffer) {
  const pixels = await sharp(buffer).grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();

  let bits = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = pixels[row * 9 + col] ?? 0;
      const right = pixels[row * 9 + col + 1] ?? 0;
      bits += left > right ? '1' : '0';
    }
  }

  let hash = '';
  for (let index = 0; index < bits.length; index += 4) {
    const chunk = bits.slice(index, index + 4);
    hash += Number.parseInt(chunk, 2).toString(16);
  }

  return hash;
}

export async function analyzeImageAutomation(params: {
  buffer: Buffer;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
}) {
  const aspectRatio = normalizeAspectRatio(params.width, params.height);
  const aspectLabel = deriveAspectLabel(aspectRatio);
  const dominantOrientation = deriveOrientation(aspectRatio);
  const contentHash = createHash('sha256').update(params.buffer).digest('hex');
  const perceptualHash = await computePerceptualHash(params.buffer);
  const qualityScore = deriveQualityScore({
    width: params.width,
    height: params.height,
    fileSize: params.fileSize,
    aspectRatio,
  });
  const heroSuitable = isHeroSuitable(params.width, params.height, aspectRatio);
  const verticalSuitable = isVerticalSuitable(params.width, params.height, aspectRatio);
  const warnings = deriveWarnings({
    width: params.width,
    height: params.height,
    aspectRatio,
    qualityScore,
  });

  return {
    aspectRatio,
    aspectLabel,
    dominantOrientation,
    contentHash,
    perceptualHash,
    automation: {
      analyzedAt: new Date().toISOString(),
      analysisVersion: 'image-automation-v1',
      heroSuitable,
      verticalSuitable,
      qualityScore,
      warnings,
      mimeType: params.mimeType ?? null,
    } satisfies Record<string, unknown>,
  } satisfies MediaAutomationPayload;
}

export function hammingDistanceHex(left: string, right: string) {
  if (left.length !== right.length) {
    return Number.POSITIVE_INFINITY;
  }

  let distance = 0;
  for (let index = 0; index < left.length; index++) {
    const lhs = Number.parseInt(left[index] ?? '0', 16);
    const rhs = Number.parseInt(right[index] ?? '0', 16);
    const xor = lhs ^ rhs;
    distance += xor.toString(2).replaceAll('0', '').length;
  }

  return distance;
}

export function attachDuplicateInsights(params: {
  baseAutomation: Record<string, unknown> | null | undefined;
  contentHash?: string | null;
  perceptualHash?: string | null;
  candidates: DuplicateCandidateRecord[];
}) {
  const perceptualHash = params.perceptualHash ?? null;
  const warnings = Array.isArray(params.baseAutomation?.warnings)
    ? params.baseAutomation.warnings.filter((value): value is string => typeof value === 'string')
    : [];

  const exactMatch =
    params.contentHash && params.contentHash.length > 0
      ? (params.candidates.find((candidate) => candidate.contentHash === params.contentHash) ??
        null)
      : null;

  const perceptualMatches =
    perceptualHash && perceptualHash.length > 0
      ? params.candidates.filter((candidate) => {
          if (!candidate.perceptualHash) {
            return false;
          }

          return hammingDistanceHex(candidate.perceptualHash, perceptualHash) <= 6;
        })
      : [];

  const duplicateCandidateIds = [
    ...new Set([
      ...(exactMatch ? [exactMatch.id] : []),
      ...perceptualMatches.map((candidate) => candidate.id),
    ]),
  ].slice(0, 5);

  const duplicateOfId = exactMatch?.id ?? perceptualMatches[0]?.id ?? null;
  const duplicateConfidence = exactMatch ? 'exact' : perceptualMatches.length ? 'probable' : null;

  if (duplicateConfidence === 'exact') {
    warnings.push('duplicate-exact');
  } else if (duplicateConfidence === 'probable') {
    warnings.push('duplicate-probable');
  }

  return {
    ...params.baseAutomation,
    duplicateOfId,
    duplicateCandidateIds,
    duplicateConfidence,
    warnings: [...new Set(warnings)],
  } satisfies Record<string, unknown>;
}
