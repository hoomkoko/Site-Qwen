'use client';

import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';

import {
  uploadMediaInlineAction,
  type MediaUploadQueueState,
} from '@/app/(protected)/media/actions';
import { MediaAssetPreview } from '@/components/ui';
import { collectClientVideoUploadMetadata } from '@/lib/client-video-upload-metadata';

export interface MediaPickerAsset {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  mimeType?: string | null;
  alt?: string | null;
  category?: string | null;
  width?: number | null;
  height?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  automation?: Record<string, unknown> | null;
  heroReady: boolean;
  verticalReady: boolean;
  needsReview?: boolean;
  duplicateWatch?: boolean;
  usageCount?: number;
  usageReferences?: string[];
}

interface MediaPickerFieldProps {
  name: string;
  label?: string;
  defaultValue?: string;
  hint?: string;
  placeholder?: string;
  assets?: MediaPickerAsset[];
  uploadCategory?: string;
  mediaKind?: 'image' | 'video';
  videoOrientation?: 'horizontal' | 'vertical';
  allowUpload?: boolean;
  deleteAction?: (formData: FormData) => Promise<{ status: 'success' | 'error'; message: string }>;
  deleteActionFields?: Record<string, string>;
  onChange?: () => void;
  onValueChange?: (value: string) => void;
}

interface MediaPickerMultiFieldProps {
  name: string;
  label?: string;
  defaultValue?: string;
  hint?: string;
  assets?: MediaPickerAsset[];
  uploadCategory?: string;
  mediaKind?: 'image' | 'video';
  onChange?: () => void;
  onValueChange?: (value: string[]) => void;
}

type PickerFilter =
  | 'all'
  | 'hero-ready'
  | 'vertical-ready'
  | 'needs-review'
  | 'in-use'
  | 'duplicate-watch';

function assetKey(asset: Pick<MediaPickerAsset, 'id' | 'url'>) {
  return `${asset.id}::${asset.url}`;
}

function dedupeAssets(assets: MediaPickerAsset[]) {
  const seen = new Set<string>();
  return assets.filter((asset) => {
    const key = assetKey(asset);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const initialUploadState: MediaUploadQueueState = {
  status: 'idle',
  message: '',
  processed: 0,
  failed: 0,
  items: [],
};

function formatUploadActionError(error: unknown) {
  const message = error instanceof Error ? error.message : '';

  if (/body exceeded|body size|413|payload too large/i.test(message)) {
    return 'The upload is larger than the admin request limit. Try fewer files or a smaller file.';
  }

  return message || 'Upload failed. Please try again.';
}

function isVideoUrl(value: string) {
  return /\.(mp4|mov|webm|ogg|m4v)(\?.*)?$/i.test(value);
}

function normalizeYouTubeVideoId(candidate: string | null | undefined) {
  const value = candidate?.trim();

  if (!value) {
    return null;
  }

  const match = value.match(/^[A-Za-z0-9_-]{6,}$/);
  return match ? match[0] : null;
}

function getYouTubeVideoId(value: string) {
  try {
    const parsed = new URL(value.trim());
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      return normalizeYouTubeVideoId(parsed.pathname.split('/').filter(Boolean)[0]);
    }

    if (!host.endsWith('youtube.com')) {
      return null;
    }

    const directParam = normalizeYouTubeVideoId(parsed.searchParams.get('v'));
    if (directParam) {
      return directParam;
    }

    const pathSegments = parsed.pathname.split('/').filter(Boolean);
    if (pathSegments.length < 2) {
      return null;
    }

    if (['embed', 'shorts', 'live'].includes(pathSegments[0] ?? '')) {
      return normalizeYouTubeVideoId(pathSegments[1]);
    }

    return null;
  } catch {
    return null;
  }
}

function getYouTubeThumbnailUrl(value: string) {
  const videoId = getYouTubeVideoId(value);
  return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null;
}

function getVideoUrlPlatform(value: string) {
  try {
    const parsed = new URL(value.trim());
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (
      host === 'youtu.be' ||
      host.endsWith('youtube.com') ||
      host.endsWith('youtube-nocookie.com')
    ) {
      return getYouTubeVideoId(value) ? ('youtube' as const) : null;
    }

    if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
      return /\/(reel|p|tv)\//i.test(parsed.pathname) ? ('instagram' as const) : null;
    }
  } catch {
    return null;
  }

  return null;
}

function getInstagramEmbedUrl(value: string) {
  try {
    const parsed = new URL(value.trim());
    const match = parsed.pathname.match(/\/(reel|p|tv)\/([^/?#]+)/i);

    if (!match) {
      return null;
    }

    return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
  } catch {
    return null;
  }
}

function isVideoAsset(asset: MediaPickerAsset) {
  const category = asset.category?.toLowerCase() ?? '';
  return (
    asset.mediaType === 'VIDEO' ||
    asset.mimeType?.toLowerCase().startsWith('video/') ||
    isVideoUrl(asset.url) ||
    category.includes('video')
  );
}

function matchesMediaKind(asset: MediaPickerAsset, mediaKind: 'image' | 'video') {
  return mediaKind === 'video' ? isVideoAsset(asset) : !isVideoAsset(asset);
}

function filterAssets(
  assets: MediaPickerAsset[],
  filter: PickerFilter,
  query: string
): MediaPickerAsset[] {
  return assets.filter((asset) => {
    if (filter === 'hero-ready' && !asset.heroReady) return false;
    if (filter === 'vertical-ready' && !asset.verticalReady) return false;
    if (filter === 'needs-review' && !asset.needsReview) return false;
    if (filter === 'in-use' && (asset.usageCount ?? 0) === 0) return false;
    if (filter === 'duplicate-watch' && !asset.duplicateWatch) return false;
    if (!query) return true;

    const haystack = [
      asset.id,
      asset.alt ?? '',
      asset.category ?? '',
      ...(asset.usageReferences ?? []),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query.toLowerCase());
  });
}

function buildInlineUploadPayload(
  files: FileList | null,
  uploadCategory?: string,
  mediaKind: 'image' | 'video' = 'image'
) {
  const payload = new FormData();
  payload.set('category', uploadCategory ?? '');
  payload.set('author', 'Tour studio');
  payload.set('mediaType', mediaKind);

  Array.from(files ?? []).forEach((file) => {
    if (file.size > 0) {
      payload.append('files', file);
    }
  });

  return payload;
}

function uploadedAssetUrls(uploadState: MediaUploadQueueState) {
  return uploadState.items
    .filter((item) => item.status === 'uploaded')
    .map((item) => item.asset?.url ?? item.url ?? '')
    .filter((url): url is string => url.trim().length > 0);
}

function normalizeMediaUrls(values: string[]) {
  const seen = new Set<string>();

  return values
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
    .filter((value) => {
      if (seen.has(value)) {
        return false;
      }

      seen.add(value);
      return true;
    });
}

function parseMediaUrls(value: string) {
  return normalizeMediaUrls(value.split('\n'));
}

export function reorderMediaUrls(urls: string[], fromIndex: number, toIndex: number) {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= urls.length ||
    toIndex >= urls.length
  ) {
    return urls;
  }

  const nextUrls = [...urls];
  const [movedUrl] = nextUrls.splice(fromIndex, 1);

  if (!movedUrl) {
    return urls;
  }

  nextUrls.splice(toIndex, 0, movedUrl);
  return nextUrls;
}

function getAssetDisplayLabel(asset: MediaPickerAsset | null, fallbackUrl: string) {
  return asset?.alt?.trim() || asset?.id || fallbackUrl;
}

function AssetFlags({ asset }: { asset: MediaPickerAsset }) {
  return (
    <div className="mpf-asset-flags">
      <span className="mpf-asset-flag" data-tone={asset.heroReady ? 'ready' : 'watch'}>
        {asset.heroReady ? 'Hero-ready' : 'Hero watch'}
      </span>
      <span className="mpf-asset-flag" data-tone={asset.verticalReady ? 'ready' : 'watch'}>
        {asset.verticalReady ? 'Vertical-ready' : 'Vertical watch'}
      </span>
      {asset.needsReview ? (
        <span className="mpf-asset-flag" data-tone="warning">
          Needs review
        </span>
      ) : null}
      {asset.duplicateWatch ? (
        <span className="mpf-asset-flag" data-tone="warning">
          Duplicate watch
        </span>
      ) : null}
      {(asset.usageCount ?? 0) > 0 ? (
        <span className="mpf-asset-flag" data-tone="neutral">
          {asset.usageCount} use{asset.usageCount === 1 ? '' : 's'}
        </span>
      ) : null}
    </div>
  );
}

function DragHandleIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="5" cy="4" r="1.1" fill="currentColor" />
      <circle cx="11" cy="4" r="1.1" fill="currentColor" />
      <circle cx="5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="11" cy="8" r="1.1" fill="currentColor" />
      <circle cx="5" cy="12" r="1.1" fill="currentColor" />
      <circle cx="11" cy="12" r="1.1" fill="currentColor" />
    </svg>
  );
}

function MoveUpIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M4.25 9.75 8 6l3.75 3.75"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function MoveDownIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M4.25 6.25 8 10l3.75-3.75"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="m5 5 6 6M11 5l-6 6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function MediaPickerField({
  name,
  label = 'Image',
  defaultValue = '',
  hint,
  placeholder = 'Paste image URL',
  assets,
  uploadCategory,
  mediaKind = 'image',
  videoOrientation = 'horizontal',
  allowUpload = true,
  deleteAction,
  deleteActionFields,
  onChange,
  onValueChange,
}: MediaPickerFieldProps) {
  const [url, setUrl] = useState(defaultValue);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [uploadState, setUploadState] = useState(initialUploadState);
  const [isUploading, startUpload] = useTransition();
  const [deleteState, setDeleteState] = useState<{
    status: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const uploadedAssets = useMemo(
    () =>
      uploadState.items
        .filter((item) => item.status === 'uploaded' && item.asset)
        .map((item) => item.asset as MediaPickerAsset),
    [uploadState.items]
  );

  const libraryAssets = useMemo(
    () =>
      dedupeAssets([...(assets ?? []), ...uploadedAssets]).filter((asset) =>
        matchesMediaKind(asset, mediaKind)
      ),
    [assets, mediaKind, uploadedAssets]
  );
  const visible = useMemo(
    () => filterAssets(libraryAssets, filter, query),
    [libraryAssets, filter, query]
  );
  const selectedAsset = libraryAssets.find((asset) => asset.url === url) ?? null;
  const videoPlatform = mediaKind === 'video' ? getVideoUrlPlatform(url) : null;
  const youtubeThumbnailUrl = mediaKind === 'video' ? getYouTubeThumbnailUrl(url) : null;
  const instagramEmbedUrl =
    mediaKind === 'video' && videoPlatform === 'instagram' ? getInstagramEmbedUrl(url) : null;
  const hasSupportedVideoUrl =
    mediaKind !== 'video' ||
    !url.trim() ||
    Boolean(selectedAsset) ||
    Boolean(videoPlatform) ||
    isVideoUrl(url);
  const videoSourceLabel =
    videoPlatform === 'youtube'
      ? 'YouTube'
      : videoPlatform === 'instagram'
        ? 'Instagram'
        : selectedAsset
          ? 'Library video'
          : 'Video URL';
  const previewLabel =
    mediaKind === 'video'
      ? videoOrientation === 'vertical'
        ? 'Vertical video'
        : 'Horizontal video'
      : 'Selected image';

  function handleUrlChange(nextUrl: string) {
    setUrl(nextUrl);
    onChange?.();
    onValueChange?.(nextUrl);
  }

  const urlInput = (
    <input
      type={mediaKind === 'video' ? 'text' : 'url'}
      className="mpf-url-input"
      name={`${name}-url`}
      value={url}
      placeholder={placeholder}
      autoComplete="off"
      aria-label={mediaKind === 'video' ? `${label} YouTube or Instagram link` : label}
      aria-invalid={!hasSupportedVideoUrl || undefined}
      onChange={(event) => handleUrlChange(event.target.value)}
    />
  );

  function resetDialogFilters() {
    setQuery('');
    setFilter('all');
  }

  function handleCloseModal() {
    setModalOpen(false);
    resetDialogFilters();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (modalOpen) {
      if (!dialog.open) dialog.showModal();
      dialog.focus();
      return;
    }

    if (dialog.open) dialog.close();
  }, [modalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      setModalOpen(false);
      resetDialogFilters();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  function selectAsset(asset: MediaPickerAsset) {
    handleUrlChange(asset.url);
    handleCloseModal();
  }

  function submitInlineUpload(files: FileList | null) {
    if (!files?.length) return;

    const uploadForm = buildInlineUploadPayload(files, uploadCategory, mediaKind);

    startUpload(async () => {
      try {
        if (mediaKind === 'video') {
          const metadata = await collectClientVideoUploadMetadata(Array.from(files));
          uploadForm.set('videoMetadata', JSON.stringify(metadata));
        }
        const result = await uploadMediaInlineAction(initialUploadState, uploadForm);
        setUploadState(result);
        const [firstUploadedUrl] = uploadedAssetUrls(result);
        if (firstUploadedUrl) {
          handleUrlChange(firstUploadedUrl);
        }
      } catch (error) {
        setUploadState({
          ...initialUploadState,
          status: 'error',
          failed: files.length,
          message: formatUploadActionError(error),
        });
      }
    });
  }

  function runDeleteAction() {
    if (!url) return;

    const previousUrl = url;
    handleUrlChange('');
    setDeleteState(null);

    if (!deleteAction) {
      return;
    }

    startDelete(async () => {
      const payload = new FormData();
      Object.entries(deleteActionFields ?? {}).forEach(([key, value]) => payload.set(key, value));
      payload.set('field', name);
      payload.set('previousUrl', previousUrl);

      try {
        const result = await deleteAction(payload);
        setDeleteState(result);
        if (result.status === 'error') {
          handleUrlChange(previousUrl);
        }
      } catch {
        setDeleteState({
          status: 'error',
          message: 'Video URL could not be deleted. Please try again.',
        });
        handleUrlChange(previousUrl);
      }
    });
  }

  return (
    <div
      className="mpf-field"
      data-media-kind={mediaKind}
      data-video-orientation={mediaKind === 'video' ? videoOrientation : undefined}
    >
      <div className="mpf-label">
        <span>{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>

      <input type="hidden" name={name} value={url} />

      {url ? (
        <div
          className="mpf-preview"
          data-aspect={mediaKind === 'video' ? videoOrientation : 'horizontal'}
        >
          {mediaKind === 'video' && youtubeThumbnailUrl ? (
            <Image
              src={youtubeThumbnailUrl}
              alt={`${previewLabel} thumbnail`}
              className="mpf-preview-img"
              unoptimized
              loading="lazy"
              width={720}
              height={videoOrientation === 'vertical' ? 1280 : 405}
            />
          ) : mediaKind === 'video' && instagramEmbedUrl ? (
            <iframe
              src={instagramEmbedUrl}
              className="mpf-preview-frame"
              title={`${previewLabel} Instagram preview`}
              loading="lazy"
              allow="autoplay; encrypted-media; picture-in-picture; web-share"
            />
          ) : mediaKind === 'video' && (selectedAsset || isVideoUrl(url)) ? (
            selectedAsset ? (
              <MediaAssetPreview
                asset={selectedAsset}
                alt={previewLabel}
                className="mpf-preview-video"
                surface="picker-preview"
                playback="player"
                controls
              />
            ) : (
              <video
                src={url}
                className="mpf-preview-video"
                controls
                playsInline
                preload="metadata"
              />
            )
          ) : mediaKind === 'video' ? (
            <div className="mpf-preview-external">
              <strong>{videoSourceLabel}</strong>
              <span>Paste a supported video URL to preview it here.</span>
            </div>
          ) : (
            <Image
              src={url}
              alt="Selected media"
              className="mpf-preview-img"
              unoptimized
              loading="lazy"
              width={1280}
              height={720}
            />
          )}
          {mediaKind === 'video' ? (
            <div className="mpf-preview-badges">
              <span className="mpf-preview-badge">{previewLabel}</span>
              <span className="mpf-preview-badge" data-tone="neutral">
                {videoSourceLabel}
              </span>
            </div>
          ) : null}
          <button
            type="button"
            className="mpf-clear-btn"
            onClick={deleteAction ? runDeleteAction : () => handleUrlChange('')}
            aria-label={`${deleteAction ? 'Delete' : 'Clear'} selected ${mediaKind}`}
            disabled={isDeleting}
          >
            {deleteAction ? 'Delete' : 'Clear'}
          </button>
        </div>
      ) : (
        <div
          className="mpf-preview mpf-preview-empty"
          data-aspect={mediaKind === 'video' ? videoOrientation : 'horizontal'}
        >
          <span className="mpf-preview-placeholder">
            {mediaKind === 'video'
              ? `No ${previewLabel.toLowerCase()} selected`
              : 'No image selected'}
          </span>
        </div>
      )}

      {selectedAsset ? (
        <div className="mpf-selection-note">
          <div>
            <strong>{selectedAsset.alt?.trim() || selectedAsset.id}</strong>
            <span>{selectedAsset.category?.trim() || 'Uncategorized'}</span>
          </div>
          <AssetFlags asset={selectedAsset} />
        </div>
      ) : url ? (
        <div className="mpf-selection-note" data-tone="warning">
          <div>
            <strong>
              {mediaKind === 'video' && youtubeThumbnailUrl
                ? 'Custom YouTube link selected'
                : mediaKind === 'video' && videoPlatform === 'instagram'
                  ? 'Custom Instagram link selected'
                  : 'Custom URL selected'}
            </strong>
            <span>
              {mediaKind === 'video'
                ? 'This video is not mapped to the shared media library yet.'
                : 'This image is not mapped to the shared media library yet.'}
            </span>
          </div>
        </div>
      ) : null}

      <div className="mpf-input-row" data-media-kind={mediaKind}>
        {mediaKind === 'video' ? (
          <label className="mpf-video-url-option">
            <span>YouTube or Instagram link</span>
            {urlInput}
          </label>
        ) : (
          urlInput
        )}
        {mediaKind === 'video' && deleteAction ? (
          <button
            type="button"
            className="mpf-delete-btn"
            onClick={runDeleteAction}
            disabled={!url || isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        ) : null}
        <button type="button" className="mpf-browse-btn" onClick={() => setModalOpen(true)}>
          Browse Library
        </button>
        {allowUpload ? (
          <div className="mpf-inline-upload-form">
            <input
              ref={uploadInputRef}
              type="file"
              name="files"
              accept={mediaKind === 'video' ? 'video/*' : 'image/*'}
              className="mpf-upload-input"
              onChange={(event) => {
                submitInlineUpload(event.currentTarget.files);
                event.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              className="mpf-browse-btn"
              onClick={() => uploadInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        ) : null}
      </div>
      {!hasSupportedVideoUrl ? (
        <p className="form-alert form-alert-error">
          Use a YouTube, Instagram, or shared library video URL.
        </p>
      ) : null}
      {uploadState.status !== 'idle' && uploadState.message ? (
        <p className={`form-alert form-alert-${uploadState.status}`}>{uploadState.message}</p>
      ) : null}
      {deleteState ? (
        <p className={`form-alert form-alert-${deleteState.status}`}>{deleteState.message}</p>
      ) : null}

      <dialog
        ref={dialogRef}
        className="mpf-dialog"
        aria-label="Browse media assets"
        onClick={(event) => {
          if (event.target === event.currentTarget) handleCloseModal();
        }}
      >
        <div className="mpf-dialog-inner">
          <div className="mpf-dialog-header">
            <strong className="mpf-dialog-title">Browse media</strong>
            <button
              type="button"
              className="mpf-dialog-close"
              onClick={handleCloseModal}
              aria-label="Close media picker"
            >
              Close
            </button>
          </div>

          <div className="mpf-dialog-body">
            <div className="mpf-dialog-note">
              <div>
                <strong>Shared library only</strong>
                <span>
                  Use this compact picker for selection. Open Media Library for uploads, review, and
                  replacements.
                </span>
              </div>
              <a className="control-secondary-link" href="/media?tab=upload">
                Open Media Library
              </a>
            </div>

            <div className="mpf-dialog-toolbar">
              <input
                type="search"
                className="mpf-search"
                name={`${name}-media-search`}
                placeholder="Search alt, id, category, usage..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
                aria-label="Search media"
              />
              <select
                className="mpf-filter-select"
                name={`${name}-media-filter`}
                value={filter}
                onChange={(event) => setFilter(event.target.value as PickerFilter)}
                aria-label="Filter media"
              >
                <option value="all">All active</option>
                <option value="hero-ready">Hero-ready</option>
                <option value="vertical-ready">Vertical-ready</option>
                <option value="needs-review">Needs review</option>
                <option value="in-use">In use</option>
                <option value="duplicate-watch">Duplicate watch</option>
              </select>
            </div>

            <div className="mpf-asset-grid">
              {visible.length === 0 ? (
                <div className="mpf-empty">No assets match this filter.</div>
              ) : (
                visible.slice(0, 80).map((asset) => (
                  <button
                    key={assetKey(asset)}
                    type="button"
                    className="mpf-asset-btn"
                    data-selected={url === asset.url ? 'true' : 'false'}
                    onClick={() => selectAsset(asset)}
                    title={asset.alt ?? asset.id}
                  >
                    {mediaKind === 'video' || isVideoUrl(asset.url) ? (
                      <MediaAssetPreview
                        asset={asset}
                        alt={asset.alt ?? ''}
                        className="mpf-asset-video"
                        surface="picker-grid"
                      />
                    ) : (
                      <MediaAssetPreview
                        asset={asset}
                        alt={asset.alt ?? ''}
                        className="mpf-asset-img"
                        sizes="(max-width: 1024px) 50vw, 160px"
                        surface="picker-grid"
                      />
                    )}
                    <span className="mpf-asset-label">{asset.alt?.trim() || asset.id}</span>
                    <AssetFlags asset={asset} />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function MediaPickerMultiField({
  name,
  label = 'Gallery images',
  defaultValue = '',
  hint,
  assets,
  uploadCategory,
  mediaKind = 'image',
  onChange,
  onValueChange,
}: MediaPickerMultiFieldProps) {
  const [urls, setUrls] = useState<string[]>(() => parseMediaUrls(defaultValue));
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef(urls);
  const [uploadState, setUploadState] = useState(initialUploadState);
  const [isUploading, startUpload] = useTransition();
  const uploadedAssets = useMemo(
    () =>
      uploadState.items
        .filter((item) => item.status === 'uploaded' && item.asset)
        .map((item) => item.asset as MediaPickerAsset),
    [uploadState.items]
  );

  const libraryAssets = useMemo(
    () =>
      dedupeAssets([...(assets ?? []), ...uploadedAssets]).filter((asset) =>
        matchesMediaKind(asset, mediaKind)
      ),
    [assets, mediaKind, uploadedAssets]
  );
  const visible = useMemo(
    () => filterAssets(libraryAssets, filter, query),
    [libraryAssets, filter, query]
  );
  const selectedCount = urls.length;

  useEffect(() => {
    urlsRef.current = urls;
  }, [urls]);

  function updateUrls(nextUrls: string[]) {
    const normalized = normalizeMediaUrls(nextUrls);
    setUrls(normalized);
    onChange?.();
    onValueChange?.(normalized);
  }

  function resetDialogFilters() {
    setQuery('');
    setFilter('all');
  }

  function handleCloseModal() {
    setModalOpen(false);
    resetDialogFilters();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (modalOpen) {
      if (!dialog.open) dialog.showModal();
      dialog.focus();
      return;
    }

    if (dialog.open) dialog.close();
  }, [modalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      setModalOpen(false);
      resetDialogFilters();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  function toggleAsset(asset: MediaPickerAsset) {
    if (urls.includes(asset.url)) {
      updateUrls(urls.filter((value) => value !== asset.url));
      return;
    }

    updateUrls([...urls, asset.url]);
  }

  function removeUrl(targetUrl: string) {
    updateUrls(urls.filter((value) => value !== targetUrl));
  }

  function submitInlineUpload(files: FileList | null) {
    if (!files?.length) return;

    const uploadForm = buildInlineUploadPayload(files, uploadCategory, mediaKind);

    startUpload(async () => {
      try {
        if (mediaKind === 'video') {
          const metadata = await collectClientVideoUploadMetadata(Array.from(files));
          uploadForm.set('videoMetadata', JSON.stringify(metadata));
        }
        const result = await uploadMediaInlineAction(initialUploadState, uploadForm);
        setUploadState(result);
        const nextUploadedUrls = uploadedAssetUrls(result);
        if (nextUploadedUrls.length > 0) {
          updateUrls([...urlsRef.current, ...nextUploadedUrls]);
        }
      } catch (error) {
        setUploadState({
          ...initialUploadState,
          status: 'error',
          failed: files.length,
          message: formatUploadActionError(error),
        });
      }
    });
  }

  function moveUrl(fromIndex: number, toIndex: number) {
    updateUrls(reorderMediaUrls(urls, fromIndex, toIndex));
  }

  function handleMoveEarlier(index: number) {
    if (index > 0) {
      moveUrl(index, index - 1);
    }
  }

  function handleMoveLater(index: number) {
    if (index < urls.length - 1) {
      moveUrl(index, index + 1);
    }
  }

  function handleDragEnd(result: DropResult) {
    const { source, destination } = result;

    if (!destination) {
      return;
    }

    if (source.index === destination.index) {
      return;
    }

    moveUrl(source.index, destination.index);
  }

  return (
    <div className="mpf-field mpf-field-multi">
      <div className="mpf-label">
        <span>{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>

      <input type="hidden" name={name} value={urls.join('\n')} />

      {urls.length > 0 ? (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId={`${name}-selected-media`}>
            {(dropProvided) => (
              <div
                ref={dropProvided.innerRef}
                className="mpf-multi-chips"
                {...dropProvided.droppableProps}
              >
                {urls.map((url, index) => {
                  const asset = libraryAssets.find((entry) => entry.url === url) ?? null;
                  const assetLabel = getAssetDisplayLabel(asset, url);

                  return (
                    <Draggable key={url} draggableId={url} index={index}>
                      {(dragProvided, dragSnapshot) => (
                        <div
                          ref={dragProvided.innerRef}
                          className="mpf-multi-chip"
                          data-dragging={dragSnapshot.isDragging ? 'true' : 'false'}
                          {...dragProvided.draggableProps}
                        >
                          <div className="mpf-chip-order">{index + 1}</div>
                          <button
                            type="button"
                            className="mpf-chip-handle"
                            aria-label={`Drag to reorder ${assetLabel}`}
                            title={`Drag to reorder ${assetLabel}`}
                            {...dragProvided.dragHandleProps}
                          >
                            <DragHandleIcon />
                          </button>
                          {(asset ? isVideoAsset(asset) : isVideoUrl(url)) ? (
                            asset ? (
                              <MediaAssetPreview
                                asset={asset}
                                alt={assetLabel}
                                className="mpf-chip-video"
                                sizes="84px"
                                surface="picker-chip"
                              />
                            ) : (
                              <video
                                src={url}
                                className="mpf-chip-video"
                                muted
                                playsInline
                                preload="metadata"
                              />
                            )
                          ) : asset ? (
                            <MediaAssetPreview
                              asset={asset}
                              alt=""
                              className="mpf-chip-thumb"
                              sizes="84px"
                              surface="picker-chip"
                            />
                          ) : (
                            <Image
                              src={url}
                              alt=""
                              className="mpf-chip-thumb"
                              unoptimized
                              loading="lazy"
                              width={144}
                              height={108}
                            />
                          )}
                          <div className="mpf-chip-meta">
                            <div className="mpf-chip-meta-copy">
                              <strong>{assetLabel}</strong>
                              <span>{asset?.category?.trim() || 'Unmapped asset URL'}</span>
                            </div>
                            {asset?.needsReview ? (
                              <span className="mpf-chip-badge" data-tone="warning">
                                Review
                              </span>
                            ) : null}
                          </div>
                          <div className="mpf-chip-actions">
                            <button
                              type="button"
                              className="mpf-chip-icon-btn"
                              onClick={() => handleMoveEarlier(index)}
                              aria-label={`Move ${assetLabel} earlier`}
                              title={`Move ${assetLabel} earlier`}
                              disabled={index === 0}
                            >
                              <MoveUpIcon />
                            </button>
                            <button
                              type="button"
                              className="mpf-chip-icon-btn"
                              onClick={() => handleMoveLater(index)}
                              aria-label={`Move ${assetLabel} later`}
                              title={`Move ${assetLabel} later`}
                              disabled={index === urls.length - 1}
                            >
                              <MoveDownIcon />
                            </button>
                            <button
                              type="button"
                              className="mpf-chip-icon-btn"
                              onClick={() => removeUrl(url)}
                              aria-label={`Remove ${assetLabel}`}
                              title={`Remove ${assetLabel}`}
                            >
                              <RemoveIcon />
                            </button>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {dropProvided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      ) : null}

      <button
        type="button"
        className="mpf-browse-btn mpf-browse-btn-multi"
        onClick={() => setModalOpen(true)}
      >
        {selectedCount === 0
          ? 'Browse Media Library'
          : `Browse Media Library (${selectedCount} selected)`}
      </button>
      <div className="mpf-inline-upload-form">
        <input
          ref={uploadInputRef}
          type="file"
          name="files"
          accept={mediaKind === 'video' ? 'video/*' : 'image/*'}
          multiple
          className="mpf-upload-input"
          onChange={(event) => {
            submitInlineUpload(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
        />
        <button
          type="button"
          className="mpf-browse-btn mpf-browse-btn-multi"
          onClick={() => uploadInputRef.current?.click()}
          disabled={isUploading}
        >
          {isUploading ? 'Uploading...' : 'Upload'}
        </button>
      </div>
      {uploadState.status !== 'idle' && uploadState.message ? (
        <p className={`form-alert form-alert-${uploadState.status}`}>{uploadState.message}</p>
      ) : null}

      <dialog
        ref={dialogRef}
        className="mpf-dialog"
        aria-label="Browse media assets"
        onClick={(event) => {
          if (event.target === event.currentTarget) handleCloseModal();
        }}
      >
        <div className="mpf-dialog-inner">
          <div className="mpf-dialog-header">
            <strong className="mpf-dialog-title">
              Browse media
              {selectedCount > 0 ? (
                <span className="mpf-dialog-count">{selectedCount} selected</span>
              ) : null}
            </strong>
            <button
              type="button"
              className="mpf-dialog-close"
              onClick={handleCloseModal}
              aria-label="Close media picker"
            >
              Close
            </button>
          </div>

          <div className="mpf-dialog-body">
            <div className="mpf-dialog-note">
              <div>
                <strong>Shared library only</strong>
                <span>
                  Use this compact picker for selection. Open Media Library for uploads, review, and
                  replacements.
                </span>
              </div>
              <a className="control-secondary-link" href="/media?tab=upload">
                Open Media Library
              </a>
            </div>

            <div className="mpf-dialog-toolbar">
              <input
                type="search"
                className="mpf-search"
                name={`${name}-media-search`}
                placeholder="Search alt, id, category, usage..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
                aria-label="Search media"
              />
              <select
                className="mpf-filter-select"
                name={`${name}-media-filter`}
                value={filter}
                onChange={(event) => setFilter(event.target.value as PickerFilter)}
                aria-label="Filter media"
              >
                <option value="all">All active</option>
                <option value="hero-ready">Hero-ready</option>
                <option value="vertical-ready">Vertical-ready</option>
                <option value="needs-review">Needs review</option>
                <option value="in-use">In use</option>
                <option value="duplicate-watch">Duplicate watch</option>
              </select>
            </div>

            <div className="mpf-asset-grid">
              {visible.length === 0 ? (
                <div className="mpf-empty">No assets match this filter.</div>
              ) : (
                visible.slice(0, 80).map((asset) => {
                  const selected = urls.includes(asset.url);
                  return (
                    <button
                      key={assetKey(asset)}
                      type="button"
                      className="mpf-asset-btn"
                      data-selected={selected ? 'true' : 'false'}
                      onClick={() => toggleAsset(asset)}
                      title={asset.alt ?? asset.id}
                    >
                      {isVideoAsset(asset) ? (
                        <MediaAssetPreview
                          asset={asset}
                          alt={asset.alt ?? ''}
                          className="mpf-asset-video"
                          surface="picker-grid"
                        />
                      ) : (
                        <MediaAssetPreview
                          asset={asset}
                          alt={asset.alt ?? ''}
                          className="mpf-asset-img"
                          sizes="(max-width: 1024px) 50vw, 160px"
                          surface="picker-grid"
                        />
                      )}
                      {selected ? <span className="mpf-asset-selected-mark">Selected</span> : null}
                      <span className="mpf-asset-label">{asset.alt?.trim() || asset.id}</span>
                      <AssetFlags asset={asset} />
                    </button>
                  );
                })
              )}
            </div>

            <div className="mpf-dialog-footer">
              <button
                type="button"
                className="control-primary-link"
                onClick={() => setModalOpen(false)}
              >
                Done ({selectedCount} selected)
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
