'use client';

import Image from 'next/image';
import { getEmbedUrl } from '@/app/tours/tourUtils';

interface HeroMediaSliderProps {
  images: string[];
  mediaMode?: 'category' | 'custom' | 'video';
  videoUrl?: string;
  currentSlide: number;
  visibleIndexes: number[];
}

function isDirectVideoAsset(url: string) {
  return /\.(mp4|webm|ogg)(?:$|[?#])/i.test(url);
}

function getHeroVideoEmbedUrl(url: string) {
  const embedUrl = getEmbedUrl(url);

  try {
    const parsed = new URL(embedUrl);

    if (parsed.hostname.includes('youtube.com')) {
      const videoId = parsed.pathname.split('/').filter(Boolean).at(-1);
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('mute', '1');
      parsed.searchParams.set('controls', '0');
      parsed.searchParams.set('loop', '1');
      parsed.searchParams.set('playsinline', '1');
      parsed.searchParams.set('rel', '0');
      parsed.searchParams.set('modestbranding', '1');

      if (videoId) {
        parsed.searchParams.set('playlist', videoId);
      }
    }

    return parsed.toString();
  } catch {
    return embedUrl;
  }
}

export function HeroMediaSlider({
  images,
  mediaMode,
  videoUrl,
  currentSlide,
  visibleIndexes,
}: HeroMediaSliderProps) {
  const resolvedVideoUrl = mediaMode === 'video' && videoUrl?.trim() ? videoUrl.trim() : null;
  const posterImage = images.find((image) => image.trim().length > 0);

  return (
    <div
      className="home-hero-media absolute inset-0 -z-3 bg-gradient-to-br from-[#0c2d48] via-[#1a3a5c] to-[#0f3460]"
      aria-hidden="true"
    >
      {resolvedVideoUrl ? (
        isDirectVideoAsset(resolvedVideoUrl) ? (
          <video
            className="absolute inset-0 h-full w-full object-cover object-center"
            src={resolvedVideoUrl}
            poster={posterImage}
            autoPlay
            muted
            loop
            playsInline
            onError={(e) => {
              const el = e.currentTarget;
              el.style.display = 'none';
            }}
          />
        ) : (
          <iframe
            src={getHeroVideoEmbedUrl(resolvedVideoUrl)}
            title="SeaLand homepage hero video"
            className="absolute inset-0 h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )
      ) : null}
      {images.map((image, index) => {
        if (resolvedVideoUrl) return null;
        if (!visibleIndexes.includes(index)) return null;
        return (
          <div
            key={`${image}-${index}`}
            className={`home-hero-media__slide absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-in-out ${
              index === currentSlide ? 'scale-100 opacity-100' : 'scale-[1.025] opacity-0'
            }`}
          >
            <Image
              src={image}
              alt={`SeaLand featured experience ${index + 1}`}
              fill
              priority={index === 0}
              sizes="100vw"
              quality={90}
              className="home-hero-media__image object-cover object-center"
            />
          </div>
        );
      })}
    </div>
  );
}
