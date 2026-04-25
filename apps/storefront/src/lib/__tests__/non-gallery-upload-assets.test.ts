import { describe, expect, it } from 'vitest';
import { sanitizeLocalUploadAssetUrl } from '@/lib/non-gallery-upload-assets';

describe('sanitizeLocalUploadAssetUrl', () => {
  it('rejects traversal and malformed local upload paths before filesystem access', async () => {
    await expect(sanitizeLocalUploadAssetUrl('/uploads/../../secret.txt')).resolves.toBe('');
    await expect(sanitizeLocalUploadAssetUrl('/uploads/folder\\secret.webp')).resolves.toBe('');
    await expect(sanitizeLocalUploadAssetUrl('/uploads/folder//secret.webp')).resolves.toBe('');
  });

  it('leaves non-local remote media URLs alone', async () => {
    await expect(
      sanitizeLocalUploadAssetUrl('https://www.sealandtrip.com/media/hero.webp')
    ).resolves.toBe('https://www.sealandtrip.com/media/hero.webp');
  });
});
