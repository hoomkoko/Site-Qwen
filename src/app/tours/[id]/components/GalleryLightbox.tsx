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
    <div className={`pdp-lightbox${gridView ? 'pdp-lightbox--grid' : ''}`}>
      <div className="pdp-lightbox__top">
        <span className="pdp-lightbox__counter">
          {gridView ? `${items.length} items` : `${currentIdx + 1} / ${items.length}`}
        </span>
        <div className="pdp-lightbox__top-actions">
          <button
            className="pdp-lightbox__btn"
            onClick={onToggleGrid}
            title={gridView ? 'Single view' : 'Grid view'}
          >
            <LayoutGrid size={18} />
          </button>
          <button className="pdp-lightbox__btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
      </div>

      {gridView ? (
        <div className="pdp-lightbox__grid">
          <div className="pdp-lightbox__grid-inner">
            {items.map((item, i) => (
              <div
                key={i}
                className="pdp-lightbox__grid-item"
                onClick={() => {
                  onSetIdx(i);
                  onToggleGrid();
                }}
              >
                {item.type === 'video' ? (
                  <div className="pdp-lightbox__grid-placeholder">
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
        <div className="pdp-lightbox__main" onClick={onClose} {...swipeHandlers}>
          <button
            className="pdp-lightbox__nav pdp-lightbox__nav--prev"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
          >
            <ChevronLeft size={24} />
          </button>

          <div className="pdp-lightbox__media" onClick={(e) => e.stopPropagation()}>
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
            className="pdp-lightbox__nav pdp-lightbox__nav--next"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      <div className="pdp-lightbox__hints">
        {[
          { key: '<->', label: 'Navigate' },
          { key: 'G', label: 'Grid' },
          { key: 'Esc', label: 'Close' },
        ].map((h) => (
          <span key={h.key} className="pdp-lightbox__hint">
            <kbd>{h.key}</kbd>
            {h.label}
          </span>
        ))}
      </div>
    </div>,
    document.body
  );
}
