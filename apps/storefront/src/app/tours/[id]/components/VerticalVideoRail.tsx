'use client';

import React, { useMemo } from 'react';

import { getEmbedUrl, getVideoPlatform } from './pdpUtils';

interface VerticalVideoRailProps {
  videoUrl: string | null;
  title: string;
  uiText: (key: string, fallback: string) => string;
}

export function VerticalVideoRail({ videoUrl, title, uiText }: VerticalVideoRailProps) {
  const platform = useMemo(() => getVideoPlatform(videoUrl ?? ''), [videoUrl]);

  if (!videoUrl) {
    return null;
  }

  return (
    <aside className="relative h-full min-h-0 overflow-hidden rounded-2xl bg-slate-950 text-white">
      <span className="absolute top-3 left-3 z-10 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-black/48 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/88 uppercase backdrop-blur">
        {uiText('vertical_video', 'Vertical video')}
      </span>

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
        ) : (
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
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-4">
          <span className="line-clamp-2 text-[11px] font-medium text-white/88">{title}</span>
        </div>
      </div>
    </aside>
  );
}
