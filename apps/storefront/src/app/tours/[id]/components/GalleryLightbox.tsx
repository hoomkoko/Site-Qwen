'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, LayoutGrid, PlayCircle } from 'lucide-react';
import { getVideoPlatform, getEmbedUrl } from './pdpUtils';

export interface LightboxItem {
  src: string;
  type: 'image' | 'video';
}

interface GalleryLightboxProps {
  open: boolean;
  items: LightboxItem[];
  currentIdx: number;
  gridView: boolean;
  onClose: () => void;
  onSetIdx: (idx: number) => void;
  onToggleGrid: () => void;
  swipeHandlers: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
  };
}

export function GalleryLightbox({
  open,
  items,
  currentIdx,
  gridView,
  onClose,
  onSetIdx,
  onToggleGrid,
  swipeHandlers,
}: GalleryLightboxProps) {
  if (!open || typeof document === 'undefined') return null;

  const prev = () => onSetIdx((currentIdx - 1 + items.length) % items.length);
  const next = () => onSetIdx((currentIdx + 1) % items.length);

  return createPortal(
    <div
      className={`fixed inset-0 z-[10001] flex flex-col bg-black/95 ${gridView ? 'overflow-y-auto' : ''}`}
    >
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <span className="font-ui text-sm font-semibold text-white/80">
          {gridView ? `${items.length} items` : `${currentIdx + 1} / ${items.length}`}
        </span>
        <div className="flex items-center gap-2">
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            onClick={onToggleGrid}
            title={gridView ? 'Single view' : 'Grid view'}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {gridView ? (
        <div className="flex-1 overflow-y-auto px-4 pb-16">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item, i) => (
              <div
                key={i}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg"
                onClick={() => {
                  onSetIdx(i);
                  onToggleGrid();
                }}
              >
                {item.type === 'video' ? (
                  <div className="flex h-full w-full items-center justify-center bg-gray-800">
                    <PlayCircle size={40} style={{ color: 'white', opacity: 0.8 }} />
                  </div>
                ) : (
                  <Image src={item.src} alt="" fill style={{ objectFit: 'cover' }} loading="lazy" />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="flex flex-1 items-center justify-center"
          onClick={onClose}
          {...swipeHandlers}
        >
          <button
            className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 md:left-4"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
          >
            <ChevronLeft size={24} />
          </button>

          <div
            className="flex items-center justify-center [&>iframe]:aspect-video [&>iframe]:w-full [&>iframe]:max-w-4xl [&>iframe]:rounded-xl [&>video]:max-h-[80vh] [&>video]:max-w-[85vw] [&>video]:rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const item = items[currentIdx];
              if (!item) return null;
              if (item.type === 'video') {
                const platform = getVideoPlatform(item.src);
                if (platform === 'mp4') return <video src={item.src} controls autoPlay />;
                return (
                  <iframe
                    src={getEmbedUrl(item.src)}
                    title="Video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                );
              }
              return (
                <div
                  style={{
                    position: 'relative',
                    maxWidth: '85vw',
                    maxHeight: '80vh',
                    width: '85vw',
                    height: '80vh',
                  }}
                >
                  <Image src={item.src} alt="" fill style={{ objectFit: 'contain' }} unoptimized />
                </div>
              );
            })()}
          </div>

          <button
            className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 md:right-4"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      {/* Keyboard hints */}
      <div className="flex shrink-0 items-center justify-center gap-4 pt-1 pb-3">
        {[
          { key: '<->', label: 'Navigate' },
          { key: 'G', label: 'Grid' },
          { key: 'Esc', label: 'Close' },
        ].map((h) => (
          <span key={h.key} className="flex items-center gap-1.5 text-xs text-white/40">
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">{h.key}</kbd>
            {h.label}
          </span>
        ))}
      </div>
    </div>,
    document.body
  );
}
