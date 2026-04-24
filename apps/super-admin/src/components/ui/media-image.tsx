import Image from 'next/image';

const FALLBACK_WIDTH = 1200;
const FALLBACK_HEIGHT = 800;

function normalizeDimension(value: number | null | undefined, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }

  return Math.round(value);
}

export interface MediaImageProps {
  src: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
  ariaHidden?: boolean;
  objectFit?: 'cover' | 'contain';
}

export function MediaImage({
  src,
  alt,
  width,
  height,
  className,
  sizes = '(max-width: 768px) 100vw, 33vw',
  priority = false,
  ariaHidden = false,
  objectFit = 'cover',
}: MediaImageProps) {
  const normalizedWidth = normalizeDimension(width, FALLBACK_WIDTH);
  const normalizedHeight = normalizeDimension(height, FALLBACK_HEIGHT);

  return (
    <Image
      src={src}
      alt={ariaHidden ? '' : alt}
      width={normalizedWidth}
      height={normalizedHeight}
      sizes={sizes}
      priority={priority}
      className={className}
      aria-hidden={ariaHidden || undefined}
      style={{
        width: '100%',
        height: '100%',
        objectFit,
      }}
    />
  );
}
