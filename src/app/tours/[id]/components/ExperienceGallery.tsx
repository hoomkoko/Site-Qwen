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

  const img = (i: number) => resolveImage(gallery[i] ?? gallery[0]);

  return (
    <section className="pdp-gallery" aria-label="Photo gallery">

      {/* ── Mobile swipeable strip ── */}
      <div className="pdp-gallery__mobile" {...swipe}>
        {gallery.map((src, i) => (
          <div key={i} className="pdp-gallery__slide" onClick={() => onOpenLightbox(i)}>
            <Image src={resolveImage(src)} alt={`${title} — photo ${i + 1}`} fill sizes="85vw" style={{ objectFit: 'cover' }} />
          </div>
        ))}
      </div>

      {/* ── Desktop 4-column mosaic ── */}
      <div className="pdp-gallery__mosaic">

        {/* Col 1-2: Hero */}
        {verticalVideo ? (
          <div className="pdp-gallery__hero" onClick={onOpenVideo} role="button" tabIndex={0} aria-label="Play video">
            <video src={verticalVideo} muted loop autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div className="pdp-gallery__video-badge"><Play size={24} /></div>
          </div>
        ) : (
          <div className="pdp-gallery__hero" onClick={() => onOpenLightbox(0)} role="button" tabIndex={0} aria-label="View full photo">
            <Image src={img(0)} alt={title} fill sizes="(min-width:768px) 50vw, 100vw" style={{ objectFit: 'cover' }} priority />
          </div>
        )}

        {/* Col 3: Two stacked thumbs */}
        <div className="pdp-gallery__col3">
          <div className="pdp-gallery__thumb" onClick={() => onOpenLightbox(1)} role="button" tabIndex={0} aria-label="View photo 2">
            <Image src={img(1)} alt={`${title} — 2`} fill sizes="(min-width:768px) 25vw, 50vw" style={{ objectFit: 'cover' }} />
            {videoUrl && !verticalVideo && (
              <div className="pdp-gallery__video-badge"><Play size={18} /></div>
            )}
          </div>
          <div className="pdp-gallery__thumb" onClick={() => onOpenLightbox(2)} role="button" tabIndex={0} aria-label="View photo 3">
            <Image src={img(2)} alt={`${title} — 3`} fill sizes="(min-width:768px) 25vw, 50vw" style={{ objectFit: 'cover' }} />
          </div>
        </div>

        {/* Col 4: Full-height + show all button */}
        <div className="pdp-gallery__col4" onClick={() => onOpenLightbox(3)} role="button" tabIndex={0} aria-label="View photo 4">
          <Image src={img(3)} alt={`${title} — 4`} fill sizes="(min-width:768px) 25vw, 50vw" style={{ objectFit: 'cover' }} />
          <button
            className="pdp-gallery__count"
            onClick={(e) => { e.stopPropagation(); onOpenLightbox(0, true); }}
            aria-label={`View all ${lightboxItems.length} photos`}
          >
            <LayoutGrid size={14} />
            {uiText('show_all_photos', 'Show all photos')}
          </button>
        </div>

      </div>
    </section>
  );
}
