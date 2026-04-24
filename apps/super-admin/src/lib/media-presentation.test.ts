import { describe, expect, it } from 'vitest';

import { getAdminMediaPlayerProps, getAdminMediaStillSource } from './media-presentation';

describe('media presentation URL resolution', () => {
  it('resolves relative image derivative URLs against the asset origin', () => {
    const still = getAdminMediaStillSource(
      {
        url: 'https://sitesealandtrip.duckdns.org/uploads/source.webp',
        mediaType: 'IMAGE',
        automation: {
          derivatives: {
            card: {
              url: '/uploads/derivatives/source-card.webp',
              width: 560,
              height: 420,
            },
          },
        },
      },
      'browser-card'
    );

    expect(still.src).toBe(
      'https://sitesealandtrip.duckdns.org/uploads/derivatives/source-card.webp'
    );
  });

  it('resolves relative video poster URLs against the asset origin', () => {
    const player = getAdminMediaPlayerProps(
      {
        url: 'https://sitesealandtrip.duckdns.org/uploads/source.mp4',
        mediaType: 'VIDEO',
        automation: {
          poster: {
            url: '/uploads/derivatives/source-poster.webp',
            width: 1600,
            height: 900,
          },
        },
      },
      'inspector'
    );

    expect(player.poster).toBe(
      'https://sitesealandtrip.duckdns.org/uploads/derivatives/source-poster.webp'
    );
  });
});
