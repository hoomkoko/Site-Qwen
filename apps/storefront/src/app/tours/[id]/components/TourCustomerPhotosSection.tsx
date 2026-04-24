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

  const visible = photos.slice(0, 9);
  const overflow = photos.length - 9;

  return (
    <div className="mb-8">
      <h3 className="text-foreground mb-4 text-base font-black">From recent reviews</h3>
      <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visible.map((url, i) => (
          <button
            key={i}
            type="button"
            className="relative h-24 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none"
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
            className="bg-muted text-muted-foreground hover:bg-muted/70 flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sm font-bold transition-colors"
            onClick={() => onOpen(photos, 9)}
            aria-label={`Show ${overflow} more photos`}
          >
            +{overflow}
          </button>
        )}
      </div>
    </div>
  );
}
