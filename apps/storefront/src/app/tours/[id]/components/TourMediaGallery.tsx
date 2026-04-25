'use client';

import React, { useMemo, useState } from 'react';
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
}

export function TourMediaGallery({ media, title, uiText }: TourMediaGalleryProps) {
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

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxGridView(false);
      }
      if (event.key === 'ArrowLeft') {
        setLightboxIdx((i) => (i - 1 + (lightboxItems.length || 1)) % (lightboxItems.length || 1));
      }
      if (event.key === 'ArrowRight') {
        setLightboxIdx((i) => (i + 1) % (lightboxItems.length || 1));
      }
      if (event.key === 'g' || event.key === 'G') {
        setLightboxGridView((value) => !value);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxOpen, lightboxItems.length]);

  const openLightbox = (idx: number) => {
    setLightboxIdx(idx);
    setLightboxOpen(true);
  };

  const hasVerticalVideo = Boolean(media.verticalVideo);
  const sideImages = gallery.slice(1, hasVerticalVideo ? 3 : 5);
  const desktopClassName = [
    'tour-media-gallery__desktop hidden md:grid',
    hasVerticalVideo
      ? 'tour-media-gallery__desktop--with-video'
      : sideImages.length > 0
        ? 'tour-media-gallery__desktop--images'
        : 'tour-media-gallery__desktop--single',
  ].join(' ');
  const sideGridClass = hasVerticalVideo
    ? 'tour-media-gallery__side-grid--stack'
    : 'tour-media-gallery__side-grid--quad';

  if (gallery.length === 0 && !hasVerticalVideo) return null;

  return (
    <>
      <section className="tour-media-gallery mb-8">
        <div
          className="tour-media-gallery__mobile flex gap-3 overflow-x-auto pb-2 md:hidden"
          {...gallerySwipe}
        >
          {hasVerticalVideo ? (
            <div className="h-60 w-[46vw] min-w-[168px] shrink-0 overflow-hidden rounded-lg">
              <VerticalVideoRail videoUrl={media.verticalVideo} title={title} uiText={uiText} />
            </div>
          ) : null}
          {gallery.map((img, i) => (
            <button
              type="button"
              key={`${img}-${i}`}
              className="relative h-60 w-[85vw] shrink-0 cursor-pointer overflow-hidden rounded-lg"
              onClick={() => openLightbox(i)}
              aria-label={`Open ${title} photo ${i + 1}`}
            >
              <Image
                src={resolveImage(img)}
                alt={`${title} - ${i + 1}`}
                fill
                sizes="85vw"
                style={{ objectFit: 'cover' }}
              />
            </button>
          ))}
        </div>

        <div className={desktopClassName}>
          {hasVerticalVideo ? (
            <div className="tour-media-gallery__video">
              <VerticalVideoRail videoUrl={media.verticalVideo} title={title} uiText={uiText} />
            </div>
          ) : null}

          {gallery.length > 0 ? (
            <button
              type="button"
              className="tour-media-gallery__tile tour-media-gallery__hero group"
              onClick={() => openLightbox(0)}
              aria-label={`Open ${title} photo 1`}
            >
              <Image
                src={resolveImage(media.hero || gallery[0])}
                alt={title}
                fill
                sizes={hasVerticalVideo ? '(min-width: 1024px) 56vw, 100vw' : '70vw'}
                style={{ objectFit: 'cover' }}
                priority
                className="tour-media-gallery__image"
              />
            </button>
          ) : null}

          {sideImages.length > 0 ? (
            <div className={`tour-media-gallery__side-grid ${sideGridClass}`}>
              {sideImages.map((img, i) => {
                const lightboxIndex = i + 1;
                return (
                  <button
                    type="button"
                    key={`${img}-${lightboxIndex}`}
                    className="tour-media-gallery__tile group"
                    onClick={() => openLightbox(lightboxIndex)}
                    aria-label={`Open ${title} photo ${lightboxIndex + 1}`}
                  >
                    <Image
                      src={resolveImage(img)}
                      alt={`${title} - ${lightboxIndex + 1}`}
                      fill
                      sizes={hasVerticalVideo ? '24vw' : '20vw'}
                      style={{ objectFit: 'cover' }}
                      className="tour-media-gallery__image"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}

          {gallery.length > 1 ? (
            <button
              type="button"
              className="tour-media-gallery__all-button"
              onClick={() => {
                setLightboxIdx(0);
                setLightboxOpen(true);
                setLightboxGridView(true);
              }}
            >
              <LayoutGrid size={14} /> {uiText('seeAllPhotos', 'See all photos')} ({gallery.length})
            </button>
          ) : null}
        </div>
      </section>

      <GalleryLightbox
        open={lightboxOpen}
        items={lightboxItems}
        currentIdx={lightboxIdx}
        gridView={lightboxGridView}
        onClose={() => setLightboxOpen(false)}
        onSetIdx={setLightboxIdx}
        onToggleGrid={() => setLightboxGridView((value) => !value)}
        swipeHandlers={gallerySwipe}
      />
    </>
  );
}
