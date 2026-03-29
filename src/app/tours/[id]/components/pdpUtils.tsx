'use client';
import { Star } from 'lucide-react';

export function humanizeLabel(value: string): string {
  return value.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
}

export function extractYouTubeId(url: string): string {
  try {
    if (url.includes('youtu.be/'))            return url.split('youtu.be/')[1].split('?')[0];
    if (url.includes('youtube.com/shorts/'))  return url.split('youtube.com/shorts/')[1].split('?')[0];
    if (url.includes('youtube.com'))          return new URL(url).searchParams.get('v') || '';
  } catch { /* ignore */ }
  return '';
}

export function getVideoPlatform(url: string): 'youtube' | 'instagram' | 'tiktok' | 'mp4' | 'unknown' {
  if (/youtube\.com|youtu\.be/i.test(url))  return 'youtube';
  if (/instagram\.com/i.test(url))          return 'instagram';
  if (/tiktok\.com/i.test(url))             return 'tiktok';
  if (/\.mp4$/i.test(url))                  return 'mp4';
  return 'unknown';
}

export function getEmbedUrl(url: string): string {
  if (!url) return '';
  try {
    const platform = getVideoPlatform(url);
    if (platform === 'youtube') {
      const vid = extractYouTubeId(url);
      if (vid) return `https://www.youtube.com/embed/${vid}`;
    }
    if (platform === 'instagram') {
      const match = url.match(/\/(reel|p)\/([^/?]+)/);
      if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
    }
    if (platform === 'tiktok') {
      const match = url.match(/\/video\/(\d+)/);
      if (match) return `https://www.tiktok.com/embed/v2/${match[1]}`;
    }
  } catch { /* ignore */ }
  return url;
}

export function resolveImage(url: string | null | undefined, fallback = '/images/placeholder.jpg'): string {
  return (url && url.trim() !== '') ? url : fallback;
}

export function RenderStars({ rating, className, size = 14 }: { rating: number; className: string; size?: number }) {
  const safe    = Number.isFinite(rating) ? rating : 0;
  const rounded = Math.max(0, Math.min(5, Math.round(safe)));
  return (
    <span className={className} aria-label={`${rounded} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} fill={i < rounded ? 'currentColor' : 'none'} strokeWidth={1.9} />
      ))}
    </span>
  );
}
