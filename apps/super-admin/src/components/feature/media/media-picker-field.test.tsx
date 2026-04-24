// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element */

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

import { MediaPickerField, MediaPickerMultiField, reorderMediaUrls } from './media-picker-field';

const uploadMediaInlineActionMock = vi.mocked(uploadMediaInlineAction);

async function flushUpdates() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('media picker inline upload', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function closeDialog() {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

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

  it('renders a YouTube thumbnail preview and hides inline upload in video mode', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <MediaPickerField
          name="verticalVideo"
          mediaKind="video"
          videoOrientation="vertical"
          allowUpload={false}
          defaultValue="https://www.youtube.com/shorts/tnOuX-OWq-g"
        />
      );
    });

    const preview = container.querySelector('.mpf-preview-img') as HTMLImageElement | null;
    const previewFrame = container.querySelector('.mpf-preview');
    const browseButton = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Browse Library')
    );
    const uploadButton = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Upload')
    );

    expect(preview?.getAttribute('src')).toBe(
      'https://img.youtube.com/vi/tnOuX-OWq-g/hqdefault.jpg'
    );
    expect(previewFrame?.getAttribute('data-aspect')).toBe('vertical');
    expect(container.textContent).toContain('Vertical video');
    expect(container.textContent).toContain('YouTube');
    expect(container.textContent).toContain('YouTube or Instagram link');
    expect(browseButton).toBeTruthy();
    expect(uploadButton).toBeUndefined();
  });

  it('accepts Instagram video URLs and renders an embed preview', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <MediaPickerField
          name="verticalVideo"
          mediaKind="video"
          videoOrientation="vertical"
          allowUpload={false}
          defaultValue="https://www.instagram.com/reel/CxYz123abc/"
        />
      );
    });

    const preview = container.querySelector('.mpf-preview-frame') as HTMLIFrameElement | null;
    const hiddenInput = container.querySelector('input[type="hidden"][name="verticalVideo"]');

    expect(preview?.getAttribute('src')).toBe('https://www.instagram.com/reel/CxYz123abc/embed');
    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      'https://www.instagram.com/reel/CxYz123abc/'
    );
    expect(container.textContent).toContain('Instagram');
    expect(container.textContent).not.toContain('Use a YouTube, Instagram');
  });

  it('clears vertical video immediately and calls the delete action', async () => {
    const deleteAction = vi.fn(async () => ({
      status: 'success' as const,
      message: 'Vertical video URL deleted.',
    }));

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <MediaPickerField
          name="verticalVideo"
          mediaKind="video"
          videoOrientation="vertical"
          allowUpload={false}
          defaultValue="https://www.instagram.com/reel/CxYz123abc/"
          deleteAction={deleteAction}
          deleteActionFields={{ tourId: 'tour-1' }}
        />
      );
    });

    const deleteButton = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Delete'
    );
    const hiddenInput = container.querySelector('input[type="hidden"][name="verticalVideo"]');

    await act(async () => {
      deleteButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await flushUpdates();
    });

    expect((hiddenInput as HTMLInputElement | null)?.value).toBe('');
    expect(deleteAction).toHaveBeenCalledTimes(1);
    const payload = deleteAction.mock.calls[0]?.[0] as FormData;
    expect(payload.get('tourId')).toBe('tour-1');
    expect(payload.get('previousUrl')).toBe('https://www.instagram.com/reel/CxYz123abc/');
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

  it('keeps the media grid inside a dedicated dialog body container', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    const assets = Array.from({ length: 12 }, (_, index) => ({
      id: `asset-${index + 1}`,
      url: `https://cdn.example.com/library-${index + 1}.jpg`,
      alt: `Asset ${index + 1}`,
      category: 'tour-gallery',
      heroReady: true,
      verticalReady: false,
    }));

    await act(async () => {
      root?.render(<MediaPickerMultiField name="gallery" assets={assets} />);
    });

    const browseButton = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Browse Media Library')
    );

    await act(async () => {
      browseButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await flushUpdates();
    });

    const dialog = container.querySelector('.mpf-dialog');
    const dialogBody = container.querySelector('.mpf-dialog-body');
    const dialogHeader = container.querySelector('.mpf-dialog-header');
    const dialogFooter = container.querySelector('.mpf-dialog-footer');
    const assetGrid = container.querySelector('.mpf-asset-grid');

    expect(dialog?.hasAttribute('open')).toBe(true);
    expect(dialogBody).toBeTruthy();
    expect(dialogHeader?.parentElement).toBe(dialog?.firstElementChild);
    expect(dialogBody?.contains(assetGrid)).toBe(true);
    expect(dialogBody?.contains(dialogFooter)).toBe(true);
  });

  it('reorders selected media with deterministic move controls', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <MediaPickerMultiField
          name="gallery"
          assets={[
            {
              id: 'asset-1',
              url: 'https://cdn.example.com/one.jpg',
              alt: 'Hero One',
              category: 'tour-gallery',
              heroReady: true,
              verticalReady: false,
            },
            {
              id: 'asset-2',
              url: 'https://cdn.example.com/two.jpg',
              alt: 'Hero Two',
              category: 'tour-gallery',
              heroReady: true,
              verticalReady: false,
            },
            {
              id: 'asset-3',
              url: 'https://cdn.example.com/three.jpg',
              alt: 'Hero Three',
              category: 'tour-gallery',
              heroReady: true,
              verticalReady: false,
            },
          ]}
          defaultValue={[
            'https://cdn.example.com/one.jpg',
            'https://cdn.example.com/two.jpg',
            'https://cdn.example.com/three.jpg',
          ].join('\n')}
        />
      );
    });

    const hiddenInput = container.querySelector('input[type="hidden"][name="gallery"]');
    const moveEarlierButton = container.querySelector(
      'button[aria-label="Move Hero Two earlier"]'
    ) as HTMLButtonElement | null;
    const moveLaterButton = container.querySelector(
      'button[aria-label="Move Hero One later"]'
    ) as HTMLButtonElement | null;

    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      [
        'https://cdn.example.com/one.jpg',
        'https://cdn.example.com/two.jpg',
        'https://cdn.example.com/three.jpg',
      ].join('\n')
    );

    await act(async () => {
      moveEarlierButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await flushUpdates();
    });

    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      [
        'https://cdn.example.com/two.jpg',
        'https://cdn.example.com/one.jpg',
        'https://cdn.example.com/three.jpg',
      ].join('\n')
    );

    await act(async () => {
      moveLaterButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await flushUpdates();
    });

    expect((hiddenInput as HTMLInputElement | null)?.value).toBe(
      [
        'https://cdn.example.com/two.jpg',
        'https://cdn.example.com/three.jpg',
        'https://cdn.example.com/one.jpg',
      ].join('\n')
    );
  });
});

describe('reorderMediaUrls', () => {
  it('moves an entry while preserving the remaining order', () => {
    expect(reorderMediaUrls(['one', 'two', 'three'], 2, 0)).toEqual(['three', 'one', 'two']);
    expect(reorderMediaUrls(['one', 'two', 'three'], 1, 1)).toEqual(['one', 'two', 'three']);
  });
});
