// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element */

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ImgHTMLAttributes } from 'react';

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

vi.mock('@/app/(protected)/media/actions', () => ({
  uploadMediaInlineAction: vi.fn(),
}));

import { uploadMediaInlineAction } from '@/app/(protected)/media/actions';

import { MediaPickerField, MediaPickerMultiField } from './media-picker-field';

const uploadMediaInlineActionMock = vi.mocked(uploadMediaInlineAction);

async function flushUpdates() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('media picker inline upload', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    uploadMediaInlineActionMock.mockReset();

    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    root = null;
    container = null;
  });

  it('selects the uploaded asset in the single-value picker', async () => {
    uploadMediaInlineActionMock.mockResolvedValue({
      status: 'success',
      message: 'Uploaded 1 item(s) successfully.',
      processed: 1,
      failed: 0,
      items: [
        {
          name: 'hero.jpg',
          size: 123,
          lastModified: 1,
          status: 'uploaded',
          url: '/uploads/hero.jpg',
          asset: {
            id: 'asset-hero',
            url: 'https://cdn.example.com/uploads/hero.jpg',
            alt: 'Hero upload',
            category: 'tour-hero',
            heroReady: true,
            verticalReady: false,
            needsReview: false,
            duplicateWatch: false,
            usageCount: 0,
            usageReferences: [],
          },
        },
      ],
    });

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<MediaPickerField name="mainImage" />);
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(fileInput).toBeInstanceOf(HTMLInputElement);

    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [new File(['hero'], 'hero.jpg', { type: 'image/jpeg' })],
    });

    await act(async () => {
      fileInput?.dispatchEvent(new Event('change', { bubbles: true }));
      await flushUpdates();
    });

    const hiddenInput = container.querySelector('input[type="hidden"][name="mainImage"]');
    const preview = container.querySelector('.mpf-preview-img') as HTMLImageElement | null;

    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      'https://cdn.example.com/uploads/hero.jpg'
    );
    expect(preview?.getAttribute('src')).toBe('https://cdn.example.com/uploads/hero.jpg');
    expect(container.textContent).toContain('Uploaded 1 item(s) successfully.');
  });

  it('appends uploaded assets in the multi-value picker', async () => {
    uploadMediaInlineActionMock.mockResolvedValue({
      status: 'success',
      message: 'Uploaded 2 item(s) successfully.',
      processed: 2,
      failed: 0,
      items: [
        {
          name: 'gallery-1.jpg',
          size: 123,
          lastModified: 1,
          status: 'uploaded',
          url: '/uploads/gallery-1.jpg',
          asset: {
            id: 'asset-gallery-1',
            url: 'https://cdn.example.com/uploads/gallery-1.jpg',
            alt: 'Gallery upload 1',
            category: 'tour-gallery',
            heroReady: true,
            verticalReady: false,
            needsReview: false,
            duplicateWatch: false,
            usageCount: 0,
            usageReferences: [],
          },
        },
        {
          name: 'gallery-2.jpg',
          size: 456,
          lastModified: 2,
          status: 'uploaded',
          url: '/uploads/gallery-2.jpg',
          asset: {
            id: 'asset-gallery-2',
            url: 'https://cdn.example.com/uploads/gallery-2.jpg',
            alt: 'Gallery upload 2',
            category: 'tour-gallery',
            heroReady: true,
            verticalReady: false,
            needsReview: false,
            duplicateWatch: false,
            usageCount: 0,
            usageReferences: [],
          },
        },
      ],
    });

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <MediaPickerMultiField name="gallery" defaultValue="https://cdn.example.com/existing.jpg" />
      );
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(fileInput).toBeInstanceOf(HTMLInputElement);

    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [
        new File(['gallery-1'], 'gallery-1.jpg', { type: 'image/jpeg' }),
        new File(['gallery-2'], 'gallery-2.jpg', { type: 'image/jpeg' }),
      ],
    });

    await act(async () => {
      fileInput?.dispatchEvent(new Event('change', { bubbles: true }));
      await flushUpdates();
    });

    const hiddenInput = container.querySelector('input[type="hidden"][name="gallery"]');
    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      [
        'https://cdn.example.com/existing.jpg',
        'https://cdn.example.com/uploads/gallery-1.jpg',
        'https://cdn.example.com/uploads/gallery-2.jpg',
      ].join('\n')
    );
  });
});
