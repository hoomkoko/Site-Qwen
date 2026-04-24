'use client';

import Image from 'next/image';
import { Play } from 'lucide-react';
import { useMemo, useState } from 'react';

import { getEmbedUrl, getVideoPlatform, getYouTubeThumbnailUrl } from './pdpUtils';

interface VerticalVideoRailProps {
  videoUrl: string | null;
  title: string;
  uiText: (key: string, fallback: string) => string;
}

export function VerticalVideoRail({ videoUrl, title, uiText }: VerticalVideoRailProps) {
  const [isFrameActive, setIsFrameActive] = useState(false);
  const platform = useMemo(() => getVideoPlatform(videoUrl ?? ''), [videoUrl]);
  const youtubePoster = useMemo(() => {
    return platform === 'youtube' && videoUrl ? getYouTubeThumbnailUrl(videoUrl) : null;
  }, [platform, videoUrl]);

  if (!videoUrl) {
    return null;
  }

  return (
    <aside className="relative h-full min-h-0 overflow-hidden rounded-2xl bg-slate-950 text-white">
      <div className="relative h-full min-h-[280px] bg-black">
        {platform === 'mp4' ? (
          <video
            src={videoUrl}
            className="h-full w-full object-cover"
            muted
            autoPlay
            loop
            playsInline
            preload="metadata"
          />
        ) : isFrameActive ? (
          <iframe
            src={getEmbedUrl(videoUrl, {
              autoplay: true,
              muted: true,
              loop: true,
            })}
            title={`${title} vertical video`}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-950 text-white transition-opacity hover:opacity-95"
            onClick={() => setIsFrameActive(true)}
            aria-label={uiText('play_vertical_video', 'Play vertical video')}
          >
            {youtubePoster ? (
              <Image
                src={youtubePoster}
                alt=""
                fill
                sizes="(min-width: 768px) 236px, 46vw"
                className="object-cover"
                unoptimized
              />
            ) : null}
            <span className="absolute inset-0 bg-black/25" />
            <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/92 text-slate-950 shadow-lg backdrop-blur transition-transform hover:scale-105">
              <Play size={20} fill="currentColor" aria-hidden="true" />
            </span>
          </button>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-4">
          <span className="line-clamp-2 text-[11px] font-medium text-white/88">{title}</span>
        </div>
      </div>
    </aside>
  );
}
