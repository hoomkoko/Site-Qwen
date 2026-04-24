'use client';
import { Star } from 'lucide-react';

export function humanizeLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

export function extractYouTubeId(url: string): string {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    if (hostname === 'youtu.be' || hostname.endsWith('.youtu.be')) {
      return parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    }

    if (parsed.pathname.includes('/shorts/')) {
      return parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
    }

    if (parsed.pathname.includes('/embed/')) {
      return parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
    }

    if (
      hostname === 'youtube.com' ||
      hostname.endsWith('.youtube.com') ||
      hostname === 'youtube-nocookie.com' ||
      hostname.endsWith('.youtube-nocookie.com')
    ) {
      return parsed.searchParams.get('v') || '';
    }
  } catch {
    /* ignore */
  }
  return '';
}

export function getVideoPlatform(
  url: string
): 'youtube' | 'instagram' | 'tiktok' | 'mp4' | 'unknown' {
  if (/youtube(?:-nocookie)?\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/instagram\.com/i.test(url)) return 'instagram';
  if (/tiktok\.com/i.test(url)) return 'tiktok';
  if (/\.(mp4|mov|webm|ogg|m4v)(\?.*)?$/i.test(url)) return 'mp4';
  return 'unknown';
}

function appendEmbedParams(
  url: string,
  params: Record<string, string | number | boolean | null | undefined>
) {
  try {
    const parsed = new URL(url);

    Object.entries(params).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) {
        return;
      }

      parsed.searchParams.set(key, value === true ? '1' : String(value));
    });

    return parsed.toString();
  } catch {
    return url;
  }
}

export function getEmbedUrl(
  url: string,
  options?: {
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
  }
): string {
  if (!url) return '';
  try {
    const platform = getVideoPlatform(url);
    if (platform === 'youtube') {
      const vid = extractYouTubeId(url);
      if (vid) {
        return appendEmbedParams(`https://www.youtube-nocookie.com/embed/${vid}`, {
          autoplay: options?.autoplay,
          mute: options?.muted,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          loop: options?.loop,
          playlist: options?.loop ? vid : undefined,
        });
      }
    }
    if (platform === 'instagram') {
      const match = url.match(/\/(reel|p|tv)\/([^/?]+)/);
      if (match) {
        return appendEmbedParams(`https://www.instagram.com/${match[1]}/${match[2]}/embed`, {
          autoplay: options?.autoplay,
        });
      }
    }
    if (platform === 'tiktok') {
      const match = url.match(/\/video\/(\d+)/);
      if (match) {
        return appendEmbedParams(`https://www.tiktok.com/embed/v2/${match[1]}`, {
          autoplay: options?.autoplay,
        });
      }
    }
  } catch {
    /* ignore */
  }
  return url;
}

export function getYouTubeThumbnailUrl(url: string): string | null {
  const videoId = extractYouTubeId(url);
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

export function resolveImage(
  url: string | null | undefined,
  fallback = '/images/placeholder.jpg'
): string {
  return url && url.trim() !== '' ? url : fallback;
}

export function RenderStars({
  rating,
  className,
  size = 14,
}: {
  rating: number;
  className: string;
  size?: number;
}) {
  const safe = Number.isFinite(rating) ? rating : 0;
  const rounded = Math.max(0, Math.min(5, Math.round(safe)));
  return (
    <span className={className} aria-label={`${rounded} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} fill={i < rounded ? 'currentColor' : 'none'} strokeWidth={1.9} />
      ))}
    </span>
  );
}
