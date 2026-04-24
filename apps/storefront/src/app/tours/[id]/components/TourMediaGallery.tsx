'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { LayoutGrid } from 'lucide-react';
import { resolveImage } from './pdpUtils';
import { GalleryLightbox, type LightboxItem } from './GalleryLightbox';
import { VerticalVideoRail } from './VerticalVideoRail';
import { useTouchSwipe } from '../hooks/useTouchSwipe';
import type { PdpMedia } from '../lib/pdp-view-model';

interface TourMediaGalleryProps {
  media: PdpMedia;
  title: string;
  uiText: (key: string, fallback: string) => string;
  className?: string;
}

export function TourMediaGallery({ media, title, uiText, className = '' }: TourMediaGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [lightboxGridView, setLightboxGridView] = useState(false);

  const gallery = media.gallery;

  const lightboxItems = useMemo<LightboxItem[]>(() => {
    return gallery.map((img) => ({ src: img, type: 'image' as const }));
  }, [gallery]);

  const gallerySwipe = useTouchSwipe(
    () => setLightboxIdx((i) => (i + 1) % (lightboxItems.length || 1)),
    () => setLightboxIdx((i) => (i - 1 + (lightboxItems.length || 1)) % (lightboxItems.length || 1))
  );

  // Keyboard navigation for lightbox
  React.useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxGridView(false);
      }
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i - 1 + (lightboxItems.length || 1)) % (lightboxItems.length || 1));
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % (lightboxItems.length || 1));
      if (e.key === 'g' || e.key === 'G') setLightboxGridView((v) => !v);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxOpen, lightboxItems.length]);

  const openLightbox = (idx: number) => {
    setLightboxIdx(idx);
    setLightboxOpen(true);
  };

  const hasVerticalVideo = Boolean(media.verticalVideo);
  const showVideoRail = hasVerticalVideo && gallery.length === 0;

  if (gallery.length === 0 && !hasVerticalVideo) return null;

  return (
    <>
      <section className={`gyg-media-gallery overflow-hidden rounded-xl ${className}`}>
        {/* Mobile swipeable strip */}
        <div className="flex gap-2 overflow-x-auto pb-2 md:hidden" {...gallerySwipe}>
          {showVideoRail ? (
            <div className="h-60 w-[46vw] min-w-[168px] shrink-0 overflow-hidden rounded-lg">
              <VerticalVideoRail videoUrl={media.verticalVideo} title={title} uiText={uiText} />
            </div>
          ) : null}
          {gallery.map((img, i) => (
            <div
              key={i}
              className="relative h-60 w-[85vw] shrink-0 cursor-pointer overflow-hidden rounded-lg"
              onClick={() => openLightbox(i)}
            >
              <Image
                src={resolveImage(img)}
                alt={`${title} - ${i + 1}`}
                fill
                sizes="85vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
          ))}
        </div>

        {/* Desktop GYG-style grid: hero left + 2×2 thumbnails right */}
        <div
          className="hidden gap-1.5 overflow-hidden rounded-xl md:grid md:h-[318px] lg:h-[330px] xl:h-[340px]"
          style={{
            gridTemplateColumns: showVideoRail
              ? 'clamp(168px, 18vw, 236px) minmax(0, 1fr)'
              : 'minmax(0, 1fr)',
          }}
        >
          {showVideoRail ? (
            <VerticalVideoRail videoUrl={media.verticalVideo} title={title} uiText={uiText} />
          ) : null}

          {gallery.length > 0 ? (
            <div
              className="relative grid min-w-0 gap-1 overflow-hidden"
              style={{
                gridTemplateColumns:
                  gallery.length >= 5 ? '3fr 1fr 1fr' : gallery.length >= 3 ? '3fr 2fr' : '1fr',
                gridTemplateRows: '1fr 1fr',
              }}
            >
              <div
                className="group relative row-span-2 cursor-pointer overflow-hidden"
                onClick={() => openLightbox(0)}
              >
                <Image
                  src={resolveImage(media.hero || gallery[0])}
                  alt={title}
                  fill
                  sizes="(min-width:768px) 60vw, 100vw"
                  style={{ objectFit: 'cover' }}
                  priority
                  className="transition-transform duration-700 group-hover:scale-[1.025]"
                />
              </div>

              {/* Thumbnails – up to 4 in a 2×2 grid on the right */}
              {gallery
                .slice(1)
                .slice(0, gallery.length >= 5 ? 4 : gallery.length - 1)
                .map((img, i) => {
                  const lbIdx = i + 1;
                  const isLast = i === Math.min(gallery.length - 2, 3);
                  return (
                    <div
                      key={i}
                      className="group relative cursor-pointer overflow-hidden"
                      onClick={() => openLightbox(lbIdx)}
                    >
                      <Image
                        src={resolveImage(img)}
                        alt={`${title} - ${i + 2}`}
                        fill
                        sizes="(min-width:768px) 20vw, 50vw"
                        style={{ objectFit: 'cover' }}
                        className="transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                      {/* "See all photos" overlay on last visible thumbnail */}
                      {isLast && gallery.length > 5 && (
                        <button
                          className="absolute inset-0 flex items-center justify-center bg-black/40 text-white transition-colors hover:bg-black/50"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxIdx(0);
                            setLightboxOpen(true);
                            setLightboxGridView(true);
                          }}
                        >
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-4 py-2 text-sm font-semibold text-gray-900 shadow-md backdrop-blur-sm">
                            <LayoutGrid size={14} />
                            {uiText('seeAllPhotos', 'See all photos')} ({gallery.length})
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}

              {/* Floating "See all photos" button when 4–5 images (no overlay) */}
              {gallery.length >= 4 && gallery.length <= 5 && (
                <button
                  className="text-foreground absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-sm font-semibold shadow-md backdrop-blur-sm transition-colors hover:bg-white"
                  onClick={() => {
                    setLightboxIdx(0);
                    setLightboxOpen(true);
                    setLightboxGridView(true);
                  }}
                >
                  <LayoutGrid size={14} /> {gallery.length} {uiText('photos', 'photos')}
                </button>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {/* Lightbox */}
      <GalleryLightbox
        open={lightboxOpen}
        items={lightboxItems}
        currentIdx={lightboxIdx}
        gridView={lightboxGridView}
        onClose={() => setLightboxOpen(false)}
        onSetIdx={setLightboxIdx}
        onToggleGrid={() => setLightboxGridView((v) => !v)}
        swipeHandlers={gallerySwipe}
      />
    </>
  );
}
