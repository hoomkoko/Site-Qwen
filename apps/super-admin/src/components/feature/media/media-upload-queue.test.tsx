// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/app/(protected)/media/actions', () => ({
  uploadMediaQueueAction: vi.fn(),
}));

import { MediaUploadQueue } from './media-upload-queue';

describe('MediaUploadQueue', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

    class MockDataTransfer {
      items = {
        add: vi.fn(),
      };

      files = [] as unknown as FileList;
    }

    vi.stubGlobal('DataTransfer', MockDataTransfer);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    vi.unstubAllGlobals();
    container?.remove();
    container = null;
    root = null;
  });

  it('uses a custom trigger and updates its staged-file summary', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<MediaUploadQueue />);
    });

    const trigger = container.querySelector('.muq-file-trigger');
    const fileInput = container.querySelector('input[type="file"][name="files"]');

    expect(container.textContent).toContain('Add Image');
    expect(container.textContent).toContain('Add Video');
    expect(trigger?.textContent).toContain('Choose files to upload');
    expect(fileInput?.className).toContain('mpf-upload-input');
    expect(fileInput?.getAttribute('accept')).toBe('image/*');

    Object.defineProperty(fileInput as HTMLInputElement, 'files', {
      configurable: true,
      value: [
        new File(['hero'], 'hero.jpg', { type: 'image/jpeg' }),
        new File(['gallery'], 'gallery.jpg', { type: 'image/jpeg' }),
      ],
    });

    await act(async () => {
      fileInput?.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(trigger?.textContent).toContain('2 files staged');
    expect(container.textContent).toContain('hero.jpg');
    expect(container.textContent).toContain('gallery.jpg');

    const videoModeButton = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Add Video')
    );

    await act(async () => {
      videoModeButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const videoInput = container.querySelector('input[type="file"][name="files"]');
    const mediaTypeInput = container.querySelector('input[type="hidden"][name="mediaType"]');

    expect(videoInput?.getAttribute('accept')).toBe('video/*');
    expect((mediaTypeInput as HTMLInputElement | null)?.value).toBe('video');
    expect(container.textContent).toContain('Batch video ingestion');
    expect(container.textContent).not.toContain('hero.jpg');
  });
});
