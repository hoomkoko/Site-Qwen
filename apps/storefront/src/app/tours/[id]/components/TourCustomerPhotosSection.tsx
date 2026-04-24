'use client';
import Image from 'next/image';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  reviews: any[];
  onOpen: (images: string[], idx: number) => void;
}

export function TourCustomerPhotosSection({ reviews, onOpen }: Props) {
  const photos = reviews
    .flatMap((r) => r.photos?.map((p: any) => p.url) || [])
    .filter(Boolean)
    .slice(0, 10);

  if (!photos.length) return null;

  const visible = photos.slice(0, 5);
  const overflow = photos.length - 5;

  return (
    <div className="mb-7">
      <h3 className="text-foreground mb-3 text-sm font-black">Customer photos</h3>
      <div className="grid h-[220px] grid-cols-4 grid-rows-2 gap-1 overflow-hidden rounded-xl sm:h-[260px]">
        {visible.map((url, i) => (
          <button
            key={i}
            type="button"
            className={[
              'relative cursor-pointer overflow-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none',
              i === 0 ? 'col-span-2 row-span-2' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onOpen(photos, i)}
            aria-label={`Open photo ${i + 1}`}
          >
            <Image
              src={url}
              alt={`Customer photo ${i + 1}`}
              fill
              className="object-cover"
              loading="lazy"
              unoptimized
            />
          </button>
        ))}
        {overflow > 0 && (
          <button
            type="button"
            className="bg-foreground/70 hover:bg-foreground/80 relative flex cursor-pointer items-center justify-center text-sm font-bold text-white transition-colors"
            onClick={() => onOpen(photos, 5)}
            aria-label={`Show ${overflow} more photos`}
          >
            +{overflow}
          </button>
        )}
      </div>
    </div>
  );
}
