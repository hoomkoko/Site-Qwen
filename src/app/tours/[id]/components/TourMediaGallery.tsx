'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { Play, LayoutGrid } from 'lucide-react';
import { resolveImage } from './pdpUtils';
import { GalleryLightbox, type LightboxItem } from './GalleryLightbox';
import { VideoModal } from './VideoModal';
import { useTouchSwipe } from '../hooks/useTouchSwipe';
import type { PdpMedia } from '../lib/pdp-view-model';

interface TourMediaGalleryProps {
  media: PdpMedia;
  title: string;
  uiText: (key: string, fallback: string) => string;
}

export function TourMediaGallery({ media, title, uiText }: TourMediaGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [lightboxGridView, setLightboxGridView] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  const gallery = media.gallery;

  const lightboxItems = useMemo<LightboxItem[]>(() => {
    const items: LightboxItem[] = [];
    gallery.forEach((img) => items.push({ src: img, type: 'image' }));
    if (media.videoUrl) items.push({ src: media.videoUrl, type: 'video' });
    if (media.videos?.length) media.videos.forEach((v) => items.push({ src: v, type: 'video' }));
    return items;
  }, [gallery, media.videoUrl, media.videos]);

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

  if (gallery.length === 0 && !media.verticalVideo) return null;

  return (
    <>
      <section className="mb-6 overflow-hidden rounded-2xl">
        {/* Mobile swipeable strip */}
        <div className="flex gap-3 overflow-x-auto pb-2 md:hidden" {...gallerySwipe}>
          {gallery.map((img, i) => (
            <div
              key={i}
              className="relative h-64 w-[85vw] shrink-0 cursor-pointer overflow-hidden rounded-xl"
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
        {(gallery.length > 0 || media.verticalVideo) && (
          <div
            className="relative hidden gap-1 overflow-hidden rounded-2xl md:grid md:h-[340px] lg:h-[420px]"
            style={{
              gridTemplateColumns: media.verticalVideo
                ? '1fr 2fr'
                : gallery.length >= 5
                  ? '3fr 1fr 1fr'
                  : gallery.length >= 3
                    ? '3fr 2fr'
                    : '1fr',
              gridTemplateRows: '1fr 1fr',
            }}
          >
            {/* Hero / main image or vertical video */}
            {media.verticalVideo ? (
              <div
                className="relative row-span-2 cursor-pointer overflow-hidden"
                onClick={() => setVideoModalOpen(true)}
              >
                <video
                  src={media.verticalVideo}
                  className="h-full w-full object-cover"
                  muted
                  loop
                  autoPlay
                  playsInline
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="text-foreground flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg">
                    <Play size={24} />
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="relative row-span-2 cursor-pointer overflow-hidden"
                onClick={() => openLightbox(0)}
              >
                <Image
                  src={resolveImage(media.hero)}
                  alt={title}
                  fill
                  sizes="(min-width:768px) 60vw, 100vw"
                  style={{ objectFit: 'cover' }}
                  priority
                />
              </div>
            )}

            {/* Thumbnails – up to 4 in a 2×2 grid on the right */}
            {(media.verticalVideo ? gallery : gallery.slice(1))
              .slice(0, gallery.length >= 5 ? 4 : gallery.length - 1)
              .map((img, i) => {
                const lbIdx = media.verticalVideo ? i : i + 1;
                const isLast =
                  i ===
                  Math.min((media.verticalVideo ? gallery.length : gallery.length - 1) - 1, 3);
                return (
                  <div
                    key={i}
                    className="relative cursor-pointer overflow-hidden"
                    onClick={() => openLightbox(lbIdx)}
                  >
                    <Image
                      src={resolveImage(img)}
                      alt={`${title} - ${i + 2}`}
                      fill
                      sizes="(min-width:768px) 20vw, 50vw"
                      style={{ objectFit: 'cover' }}
                    />
                    {/* Video badge on first thumbnail */}
                    {i === 0 && media.videoUrl && !media.verticalVideo && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <div className="text-foreground flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow">
                          <Play size={20} />
                        </div>
                      </div>
                    )}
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
                className="text-foreground absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold shadow-md backdrop-blur-sm transition-colors hover:bg-white"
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
        )}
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

      {/* Video Modal */}
      <VideoModal
        open={videoModalOpen}
        videoUrl={media.videoUrl || ''}
        onClose={() => setVideoModalOpen(false)}
      />
    </>
  );
}
