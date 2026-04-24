import {
  getAdminMediaPlayerProps,
  getAdminMediaStillSource,
  isVideoMediaAsset,
  type AdminMediaPreviewSurface,
  type MediaPresentationAsset,
} from '@/lib/media-presentation';

import { MediaImage } from './media-image';

export interface MediaAssetPreviewProps {
  asset: MediaPresentationAsset;
  alt: string;
  surface: AdminMediaPreviewSurface;
  className?: string;
  sizes?: string;
  ariaHidden?: boolean;
  priority?: boolean;
  playback?: 'still' | 'player';
  controls?: boolean;
  muted?: boolean;
  preload?: 'none' | 'metadata' | 'auto';
}

export function MediaAssetPreview({
  asset,
  alt,
  surface,
  className,
  sizes,
  ariaHidden = false,
  priority = false,
  playback = 'still',
  controls = false,
  muted = true,
  preload = 'metadata',
}: MediaAssetPreviewProps) {
  if (playback === 'player' && isVideoMediaAsset(asset)) {
    const player = getAdminMediaPlayerProps(asset, surface);

    return (
      <video
        src={asset.url}
        poster={player.poster}
        className={className}
        controls={controls}
        muted={muted}
        playsInline
        preload={preload}
        aria-hidden={ariaHidden || undefined}
        data-fit={player.objectFit}
      />
    );
  }

  const still = getAdminMediaStillSource(asset, surface);

  return (
    <MediaImage
      src={still.src}
      alt={ariaHidden ? '' : alt}
      width={still.width}
      height={still.height}
      className={className}
      sizes={sizes}
      priority={priority}
      ariaHidden={ariaHidden}
      objectFit={still.objectFit}
    />
  );
}
