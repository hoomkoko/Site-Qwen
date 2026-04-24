import { describe, expect, it } from 'vitest';

import { extractYouTubeId, getEmbedUrl, getVideoPlatform } from './pdpUtils';

describe('pdp video helpers', () => {
  it('detects YouTube links, Shorts links, and direct video files', () => {
    expect(getVideoPlatform('https://www.youtube.com/watch?v=abc123xyz')).toBe('youtube');
    expect(getVideoPlatform('https://youtu.be/abc123xyz')).toBe('youtube');
    expect(getVideoPlatform('https://www.instagram.com/reel/CxYz123abc/')).toBe('instagram');
    expect(getVideoPlatform('https://cdn.example.com/video-rail.mp4?cache=1')).toBe('mp4');
  });

  it('extracts YouTube ids from watch, short, and embed URLs', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=abc123xyz')).toBe('abc123xyz');
    expect(extractYouTubeId('https://www.youtube.com/shorts/short987')).toBe('short987');
    expect(extractYouTubeId('https://www.youtube.com/embed/embed456')).toBe('embed456');
  });

  it('builds autoplay-friendly embed URLs for YouTube videos', () => {
    expect(
      getEmbedUrl('https://www.youtube.com/shorts/short987', {
        autoplay: true,
        muted: true,
        loop: true,
      })
    ).toBe(
      'https://www.youtube-nocookie.com/embed/short987?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=short987'
    );
  });

  it('builds embed URLs for Instagram reels', () => {
    expect(getEmbedUrl('https://www.instagram.com/reel/CxYz123abc/')).toBe(
      'https://www.instagram.com/reel/CxYz123abc/embed'
    );
  });
});
