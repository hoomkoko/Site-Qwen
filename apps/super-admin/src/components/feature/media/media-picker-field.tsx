'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';

import {
  uploadMediaInlineAction,
  type MediaUploadQueueState,
} from '@/app/(protected)/media/actions';

export interface MediaPickerAsset {
  id: string;
  url: string;
  alt?: string | null;
  category?: string | null;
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

function isVideoUrl(value: string) {
  return /\.(mp4|mov|webm|ogg|m4v)(\?.*)?$/i.test(value);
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

function buildInlineUploadPayload(files: FileList | null, uploadCategory?: string) {
  const payload = new FormData();
  payload.set('category', uploadCategory ?? '');
  payload.set('author', 'Tour studio');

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

export function MediaPickerField({
  name,
  label = 'Image',
  defaultValue = '',
  hint,
  placeholder = 'Paste image URL',
  assets,
  uploadCategory,
  mediaKind = 'image',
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
  const uploadedAssets = useMemo(
    () =>
      uploadState.items
        .filter((item) => item.status === 'uploaded' && item.asset)
        .map((item) => item.asset as MediaPickerAsset),
    [uploadState.items]
  );

  const libraryAssets = useMemo(
    () => dedupeAssets([...(assets ?? []), ...uploadedAssets]),
    [assets, uploadedAssets]
  );
  const visible = useMemo(
    () => filterAssets(libraryAssets, filter, query),
    [libraryAssets, filter, query]
  );
  const selectedAsset = libraryAssets.find((asset) => asset.url === url) ?? null;

  function handleUrlChange(nextUrl: string) {
    setUrl(nextUrl);
    onChange?.();
    onValueChange?.(nextUrl);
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

  function selectAsset(asset: MediaPickerAsset) {
    handleUrlChange(asset.url);
    handleCloseModal();
  }

  function submitInlineUpload(files: FileList | null) {
    if (!files?.length) return;

    const uploadForm = buildInlineUploadPayload(files, uploadCategory);

    startUpload(async () => {
      try {
        const result = await uploadMediaInlineAction(initialUploadState, uploadForm);
        setUploadState(result);
        const [firstUploadedUrl] = uploadedAssetUrls(result);
        if (firstUploadedUrl) {
          handleUrlChange(firstUploadedUrl);
        }
      } catch {
        setUploadState({
          ...initialUploadState,
          status: 'error',
          message: 'Upload failed. Please try again.',
        });
      }
    });
  }

  return (
    <div className="mpf-field">
      <div className="mpf-label">
        <span>{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>

      <input type="hidden" name={name} value={url} />

      {url ? (
        <div className="mpf-preview">
          {isVideoUrl(url) ? (
            <video
              src={url}
              className="mpf-preview-video"
              controls
              playsInline
              preload="metadata"
            />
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
          <button
            type="button"
            className="mpf-clear-btn"
            onClick={() => handleUrlChange('')}
            aria-label="Clear selected image"
          >
            Clear
          </button>
        </div>
      ) : (
        <div className="mpf-preview mpf-preview-empty">
          <span className="mpf-preview-placeholder">No image selected</span>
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
            <strong>Custom URL selected</strong>
            <span>This image is not mapped to the shared media library yet.</span>
          </div>
        </div>
      ) : null}

      <div className="mpf-input-row">
        <input
          type={mediaKind === 'video' ? 'text' : 'url'}
          className="mpf-url-input"
          name={`${name}-url`}
          value={url}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => handleUrlChange(event.target.value)}
        />
        <button type="button" className="mpf-browse-btn" onClick={() => setModalOpen(true)}>
          Browse Library
        </button>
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
                  {isVideoUrl(asset.url) ? (
                    <video
                      src={asset.url}
                      className="mpf-asset-video"
                      muted
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <Image
                      src={asset.url}
                      alt={asset.alt ?? ''}
                      className="mpf-asset-img"
                      unoptimized
                      loading="lazy"
                      width={320}
                      height={180}
                    />
                  )}
                  <span className="mpf-asset-label">{asset.alt?.trim() || asset.id}</span>
                  <AssetFlags asset={asset} />
                </button>
              ))
            )}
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
  const [urls, setUrls] = useState<string[]>(() =>
    defaultValue
      .split('\n')
      .map((value) => value.trim())
      .filter(Boolean)
  );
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
    () => dedupeAssets([...(assets ?? []), ...uploadedAssets]),
    [assets, uploadedAssets]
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
    setUrls(nextUrls);
    onChange?.();
    onValueChange?.(nextUrls);
  }

  const [draggingUrl, setDraggingUrl] = useState<string | null>(null);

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

    const uploadForm = buildInlineUploadPayload(files, uploadCategory);

    startUpload(async () => {
      try {
        const result = await uploadMediaInlineAction(initialUploadState, uploadForm);
        setUploadState(result);
        const nextUploadedUrls = uploadedAssetUrls(result);
        if (nextUploadedUrls.length > 0) {
          updateUrls([...new Set([...urlsRef.current, ...nextUploadedUrls])]);
        }
      } catch {
        setUploadState({
          ...initialUploadState,
          status: 'error',
          message: 'Upload failed. Please try again.',
        });
      }
    });
  }

  function handleDragStart(url: string) {
    setDraggingUrl(url);
  }

  function handleDrop(event: React.DragEvent, targetUrl: string) {
    event.preventDefault();
    if (draggingUrl && draggingUrl !== targetUrl) {
      const fromIndex = urls.indexOf(draggingUrl);
      const toIndex = urls.indexOf(targetUrl);
      if (fromIndex !== -1 && toIndex !== -1) {
        const nextUrls = [...urls];
        const [moved] = nextUrls.splice(fromIndex, 1);
        nextUrls.splice(toIndex, 0, moved);
        updateUrls(nextUrls);
      }
    }
    setDraggingUrl(null);
  }

  function handleDragOver(event: React.DragEvent) {
    event.preventDefault();
  }

  return (
    <div className="mpf-field mpf-field-multi">
      <div className="mpf-label">
        <span>{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>

      <input type="hidden" name={name} value={urls.join('\n')} />

      {urls.length > 0 ? (
        <div className="mpf-multi-chips">
          {urls.map((url) => {
            const asset = libraryAssets.find((entry) => entry.url === url) ?? null;
            return (
              <div
                key={url}
                className={`mpf-multi-chip ${draggingUrl === url ? 'mpf-chip-dragging' : ''}`}
                draggable
                onDragStart={() => handleDragStart(url)}
                onDrop={(event) => handleDrop(event, url)}
                onDragOver={handleDragOver}
                onDragEnd={() => setDraggingUrl(null)}
              >
                {isVideoUrl(url) ? (
                  <video
                    src={url}
                    className="mpf-chip-video"
                    muted
                    playsInline
                    preload="metadata"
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
                <button
                  type="button"
                  className="mpf-chip-remove"
                  onClick={() => removeUrl(url)}
                  aria-label="Remove selected media"
                >
                  Remove
                </button>
                <div className="mpf-chip-meta">
                  <strong>{asset?.alt?.trim() || asset?.id || 'Custom image'}</strong>
                  <span>{asset?.category?.trim() || 'Unmapped asset URL'}</span>
                </div>
                {asset?.needsReview ? (
                  <span className="mpf-chip-badge" data-tone="warning">
                    Review
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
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
                    {isVideoUrl(asset.url) ? (
                      <video
                        src={asset.url}
                        className="mpf-asset-video"
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <Image
                        src={asset.url}
                        alt={asset.alt ?? ''}
                        className="mpf-asset-img"
                        unoptimized
                        loading="lazy"
                        width={320}
                        height={180}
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
      </dialog>
    </div>
  );
}
