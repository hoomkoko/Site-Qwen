// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

import { TourMediaGallery } from './TourMediaGallery';
import { TourPageHeader } from './TourPageHeader';
import { VideoModal } from './VideoModal';

function VideoFlowHarness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TourPageHeader
        identity={{
          id: 'tour-1',
          slug: 'tour-1',
          title: 'Bosphorus Sunset Cruise',
          subtitle: 'Golden hour on the water',
          categoryName: 'Cruises',
          locationName: 'Istanbul',
        }}
        trust={{
          rating: 4.8,
          reviewCount: 12,
          bookingCountLabel: null,
          badges: ['Best seller'],
          likelyToSellOut: false,
        }}
        pricing={{
          fromPrice: 90,
          originalFromPrice: null,
          otaPrice: null,
          discountPct: 0,
          pricingType: 'PER_PERSON',
          isGroupPackage: false,
          customTag: null,
          adultPrice: 90,
          childPrice: 0,
          infantPrice: 0,
          basePrice: 90,
          adultDiscount: 0,
          childDiscount: 0,
          infantDiscount: 0,
          basePriceDiscount: 0,
        }}
        media={{
          hero: null,
          gallery: [],
          videoUrl: 'https://youtu.be/abc123xyz',
          verticalVideo: null,
          videos: [],
        }}
        summary={{
          cancellationLabel: null,
          reserveNowPayLater: false,
          durationLabel: null,
          guideLabel: null,
          ticketTypeLabel: null,
          confirmationLabel: null,
          pickupLabel: null,
          accessibilityLabel: null,
        }}
        wishlisted={false}
        onToggleWishlist={() => {}}
        onShareClick={() => {}}
        onVideoClick={() => setOpen(true)}
        uiText={(_key, fallback) => fallback}
      />
      <VideoModal
        open={open}
        videoUrl="https://youtu.be/abc123xyz"
        onClose={() => setOpen(false)}
      />
    </>
  );
}

describe('tour video flow', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    root = null;
    container = null;
    document.body.innerHTML = '';
  });

  it('opens the central video modal from the Watch Video header action', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<VideoFlowHarness />);
    });

    const watchButton = Array.from(container.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Watch Video')
    );

    expect(watchButton).toBeInstanceOf(HTMLButtonElement);

    await act(async () => {
      watchButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const iframe = document.body.querySelector('iframe[title="Tour Video"]');
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toContain('/embed/abc123xyz');

    const closeButton = document.body.querySelector(
      'button[aria-label="Close video modal"]'
    ) as HTMLButtonElement | null;

    await act(async () => {
      closeButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(document.body.querySelector('iframe[title="Tour Video"]')).toBeNull();
  });

  it('renders the vertical video as a lazy poster without the storefront label', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <TourMediaGallery
          title="Bosphorus Sunset Cruise"
          uiText={(_key, fallback) => fallback}
          media={{
            hero: 'https://cdn.example.com/hero.jpg',
            gallery: [
              'https://cdn.example.com/hero.jpg',
              'https://cdn.example.com/gallery-1.jpg',
              'https://cdn.example.com/gallery-2.jpg',
            ],
            videoUrl: 'https://youtu.be/horizontal123',
            verticalVideo: 'https://www.youtube.com/shorts/short987',
            videos: [],
          }}
        />
      );
    });

    expect(container.querySelector('aside iframe')).toBeNull();
    expect(container.textContent).not.toContain('Vertical video');
    expect(container.textContent).not.toContain('Minimize');

    const playButton = container.querySelector(
      'aside button[aria-label="Play vertical video"]'
    ) as HTMLButtonElement | null;
    expect(playButton).toBeTruthy();

    await act(async () => {
      playButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const verticalIframe = container.querySelector(
      'aside iframe[title="Bosphorus Sunset Cruise vertical video"]'
    );

    expect(verticalIframe).toBeTruthy();
    expect(verticalIframe?.getAttribute('src')).toContain('/embed/short987');
    expect(verticalIframe?.getAttribute('src')).toContain('youtube-nocookie.com');
    expect(verticalIframe?.getAttribute('src')).toContain('autoplay=1');
    expect(verticalIframe?.getAttribute('src')).toContain('mute=1');
    expect(verticalIframe?.getAttribute('src')).toContain('loop=1');
  });
});
