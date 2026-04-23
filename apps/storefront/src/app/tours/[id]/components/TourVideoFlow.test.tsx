// @vitest-environment jsdom

import React, { useState } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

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
});
