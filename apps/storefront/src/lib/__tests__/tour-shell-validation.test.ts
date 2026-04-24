import { describe, expect, it } from 'vitest';

import { createTourSchema } from '@/lib/validations';

describe('createTourSchema', () => {
  it('allows shell-first draft creation without an explicit base price', () => {
    const parsed = createTourSchema.safeParse({
      title: 'Bosphorus Draft Shell',
      status: 'draft',
      categoryId: 'cat_1',
      locationId: 'loc_1',
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) {
      return;
    }

    expect(parsed.data.price).toBe(0);
    expect(parsed.data.capacity).toBe(20);
    expect(parsed.data.pricingType).toBe('PER_PERSON');
  });

  it('accepts relative media asset paths for video fields', () => {
    const parsed = createTourSchema.safeParse({
      title: 'Bosphorus Draft Shell',
      price: 0,
      status: 'draft',
      videoUrl: '/uploads/tours/video.mp4',
      verticalVideo: 'public/uploads/tours/video-vertical.mp4',
    });

    expect(parsed.success).toBe(true);
  });

  it('accepts YouTube and Instagram URLs for tour video fields', () => {
    const parsed = createTourSchema.safeParse({
      title: 'Bosphorus Draft Shell',
      price: 0,
      status: 'draft',
      videoUrl: 'https://www.youtube.com/watch?v=abc123xyz',
      verticalVideo: 'https://www.instagram.com/reel/CxYz123abc/',
    });

    expect(parsed.success).toBe(true);
  });
});
