'use client';
import Image from 'next/image';
import { Play, LayoutGrid } from 'lucide-react';
import { resolveImage } from './pdpUtils';
import { useTouchSwipe } from '../hooks/useTouchSwipe';
import type { LightboxItem } from '../hooks/useGalleryLightbox';

interface Props {
  gallery: string[];
  title: string;
  verticalVideo?: string;
  videoUrl?: string;
  lightboxItems: LightboxItem[];
  onOpenLightbox: (idx: number, grid?: boolean) => void;
  onOpenVideo: () => void;
  t: (key: string) => string;
}

export function ExperienceGallery({
  gallery, title, verticalVideo, videoUrl, lightboxItems, onOpenLightbox, onOpenVideo, t,
}: Props) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const swipe = useTouchSwipe(
    () => {/* lightbox handles this */},
    () => {/* lightbox handles this */}
  );

  const mosaic5Plus = gallery.length >= 5;

  return (
    <section className="pdp-gallery" aria-label="Photo gallery">
      {/* Mobile swipeable strip */}
      <div className="pdp-gallery__mobile" {...swipe}>
        {gallery.map((img, i) => (
          <div key={i} className="pdp-gallery__slide" onClick={() => onOpenLightbox(i)}>
            <Image src={resolveImage(img)} alt={`${title} — photo ${i + 1}`} fill sizes="85vw" style={{ objectFit: 'cover' }} />
          </div>
        ))}
      </div>

      {/* Desktop mosaic */}
      <div className={`pdp-gallery__mosaic${verticalVideo ? ' pdp-gallery__mosaic--video' : mosaic5Plus ? ' pdp-gallery__mosaic--4' : ''}`}>
        {/* Hero slot */}
        {verticalVideo ? (
          <div className="pdp-gallery__hero" onClick={onOpenVideo} role="button" tabIndex={0} aria-label="Play video">
            <video src={verticalVideo} muted loop autoPlay playsInline style={{ objectFit: 'cover' }} />
            <div className="pdp-gallery__video-badge"><Play size={24} /></div>
          </div>
        ) : (
          <div className="pdp-gallery__hero" onClick={() => onOpenLightbox(0)} role="button" tabIndex={0} aria-label="View full photo">
            <Image src={resolveImage(gallery[0])} alt={title} fill sizes="(min-width:768px) 55vw, 100vw" style={{ objectFit: 'cover' }} priority />
          </div>
        )}

        {/* Thumbs */}
        {(verticalVideo ? gallery : gallery.slice(1)).slice(0, mosaic5Plus ? 4 : 2).map((img, i) => (
          <div key={i} className="pdp-gallery__thumb" onClick={() => onOpenLightbox(verticalVideo ? i : i + 1)} role="button" tabIndex={0} aria-label={`View photo ${i + 2}`}>
            <Image src={resolveImage(img)} alt={`${title} — ${i + 2}`} fill sizes="(min-width:768px) 25vw, 50vw" style={{ objectFit: 'cover' }} />
            {i === 0 && videoUrl && !verticalVideo && (
              <div className="pdp-gallery__video-badge"><Play size={20} /></div>
            )}
          </div>
        ))}

        {/* View all */}
        {lightboxItems.length > 3 && (
          <button className="pdp-gallery__count" onClick={() => onOpenLightbox(0, true)} aria-label="View all photos">
            <LayoutGrid size={14} /> {lightboxItems.length} {uiText('photos', 'photos')}
          </button>
        )}
      </div>
    </section>
  );
}
