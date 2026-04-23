'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, Play, X } from 'lucide-react';

import { getEmbedUrl, getVideoPlatform } from './pdpUtils';

interface VerticalVideoRailProps {
  videoUrl: string | null;
  title: string;
  uiText: (key: string, fallback: string) => string;
}

export function VerticalVideoRail({ videoUrl, title, uiText }: VerticalVideoRailProps) {
  const [collapsed, setCollapsed] = useState(false);
  const platform = useMemo(() => getVideoPlatform(videoUrl ?? ''), [videoUrl]);

  if (!videoUrl) {
    return null;
  }

  if (collapsed) {
    return (
      <button
        type="button"
        className="fixed top-28 left-4 z-30 hidden items-center gap-2 rounded-full border border-white/70 bg-white/92 px-3 py-2 text-sm font-semibold text-slate-900 shadow-lg backdrop-blur xl:inline-flex"
        onClick={() => setCollapsed(false)}
      >
        <Play size={14} />
        {uiText('vertical_video', 'Video')}
      </button>
    );
  }

  return (
    <aside className="fixed top-28 left-4 z-30 hidden w-28 flex-col gap-2 xl:flex">
      <div className="overflow-hidden rounded-2xl border border-white/60 bg-slate-950 text-white shadow-[0_20px_45px_rgba(15,23,42,0.28)]">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
          <span className="truncate text-[11px] font-semibold tracking-wide text-white/80 uppercase">
            {uiText('vertical_video', 'Vertical video')}
          </span>
          <button
            type="button"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/18"
            aria-label={uiText('hide_vertical_video', 'Hide vertical video')}
            onClick={() => setCollapsed(true)}
          >
            <X size={14} />
          </button>
        </div>

        <div className="relative aspect-[9/16] bg-black">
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
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-4">
            <span className="line-clamp-2 text-[11px] font-medium text-white/88">{title}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="inline-flex items-center justify-center gap-1 rounded-full border border-slate-200/80 bg-white/92 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur transition-colors hover:bg-white"
        onClick={() => setCollapsed(true)}
      >
        <ChevronLeft size={12} />
        {uiText('minimize', 'Minimize')}
      </button>
    </aside>
  );
}
