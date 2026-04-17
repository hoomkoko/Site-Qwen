'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';

import {
  uploadMediaInlineAction,
  type MediaUploadQueueState,
} from '@/app/(protected)/content-media/library/actions';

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
  onChange?: () => void;
  onValueChange?: (value: string) => void;
}

interface MediaPickerMultiFieldProps {
  name: string;
  label?: string;
  defaultValue?: string;
  hint?: string;
  assets?: MediaPickerAsset[];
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

const initialUploadState: MediaUploadQueueState = {
  status: 'idle',
  message: '',
  processed: 0,
  failed: 0,
  items: [],
};

function assetKey(asset: Pick<MediaPickerAsset, 'id' | 'url'>) {
  return `${asset.id}::${asset.url}`;
}

function fileSignature(file: File) {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function uploadItemSignature(item: { name: string; size: number; lastModified: number }) {
  return `${item.name}::${item.size}::${item.lastModified}`;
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

function syncInputFiles(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;

  const transfer = new DataTransfer();
  files.forEach((file) => transfer.items.add(file));
  input.files = transfer.files;
}

function useInlineUpload() {
  const [state, formAction] = useActionState(uploadMediaInlineAction, initialUploadState);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadedSignatures = useMemo(
    () =>
      new Set(
        state.items
          .filter((item) => item.status === 'uploaded')
          .map((item) => uploadItemSignature(item))
      ),
    [state.items]
  );
  const uploadedAssets = useMemo(
    () =>
      dedupeAssets(
        state.items
          .map((item) => item.asset)
          .filter((asset): asset is NonNullable<typeof asset> => Boolean(asset))
      ),
    [state.items]
  );
  const visibleQueuedFiles = useMemo(
    () => queuedFiles.filter((file) => !uploadedSignatures.has(fileSignature(file))),
    [queuedFiles, uploadedSignatures]
  );

  useEffect(() => {
    syncInputFiles(fileInputRef.current, visibleQueuedFiles);
  }, [visibleQueuedFiles]);

  function removeQueuedFile(target: File) {
    setQueuedFiles((current) =>
      current.filter((file) => fileSignature(file) !== fileSignature(target))
    );
  }

  function queueFiles(nextFiles: FileList | null) {
    const incoming = nextFiles ? Array.from(nextFiles).filter((file) => file.size > 0) : [];
    setQueuedFiles((current) => {
      const bySignature = new Map<string, File>();
      const activeCurrent = current.filter((file) => !uploadedSignatures.has(fileSignature(file)));
      [...activeCurrent, ...incoming].forEach((file) => bySignature.set(fileSignature(file), file));
      return [...bySignature.values()];
    });
  }

  return {
    state,
    formAction,
    queuedFiles: visibleQueuedFiles,
    uploadedAssets,
    fileInputRef,
    queueFiles,
    removeQueuedFile,
  };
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

function UploadQueue({
  queuedFiles,
  onRemove,
}: {
  queuedFiles: File[];
  onRemove: (file: File) => void;
}) {
  if (queuedFiles.length === 0) return null;

  return (
    <div className="mpf-upload-queue">
      {queuedFiles.map((file) => (
        <div key={fileSignature(file)} className="mpf-upload-row">
          <div className="mpf-upload-copy">
            <strong>{file.name}</strong>
            <span>{Math.max(1, Math.round(file.size / 1024))} KB</span>
          </div>
          <button type="button" className="mpf-upload-remove" onClick={() => onRemove(file)}>
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}

function UploadPanel({
  formAction,
  state,
  queuedFiles,
  fileInputRef,
  queueFiles,
  removeQueuedFile,
}: {
  formAction: (payload: FormData) => void;
  state: MediaUploadQueueState;
  queuedFiles: File[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  queueFiles: (files: FileList | null) => void;
  removeQueuedFile: (file: File) => void;
}) {
  return (
    <div className="mpf-upload-panel">
      <div className="mpf-upload-head">
        <strong>Upload into shared library</strong>
        <span>
          New uploads appear here immediately and remain reusable across tours and homepage.
        </span>
      </div>
      <form action={formAction} className="mpf-upload-form">
        <input
          ref={fileInputRef}
          type="file"
          name="files"
          accept="image/*"
          multiple
          onChange={(event) => queueFiles(event.currentTarget.files)}
        />
        <div className="mpf-upload-actions">
          <button type="submit" className="mpf-browse-btn" disabled={queuedFiles.length === 0}>
            {queuedFiles.length === 0
              ? 'Queue files first'
              : `Upload ${queuedFiles.length} file(s)`}
          </button>
          <a className="control-secondary-link" href="/content-media/library?tab=upload">
            Open full media workspace
          </a>
        </div>
      </form>
      <UploadQueue queuedFiles={queuedFiles} onRemove={removeQueuedFile} />
      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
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
  onChange,
  onValueChange,
}: MediaPickerFieldProps) {
  const [url, setUrl] = useState(defaultValue);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const upload = useInlineUpload();

  const libraryAssets = useMemo(
    () => dedupeAssets([...(upload.uploadedAssets ?? []), ...(assets ?? [])]),
    [assets, upload.uploadedAssets]
  );
  const visible = useMemo(
    () => filterAssets(libraryAssets, filter, query),
    [libraryAssets, filter, query]
  );
  const selectedAsset = libraryAssets.find((asset) => asset.url === url) ?? null;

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

  function handleUrlChange(nextUrl: string) {
    setUrl(nextUrl);
    onChange?.();
    onValueChange?.(nextUrl);
  }

  function selectAsset(asset: MediaPickerAsset) {
    handleUrlChange(asset.url);
    handleCloseModal();
  }

  return (
    <div className="mpf-field">
      <label className="mpf-label">
        <span>{label}</span>
        {hint ? <p className="field-hint">{hint}</p> : null}
      </label>

      <input type="hidden" name={name} value={url} />

      {url ? (
        <div className="mpf-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Selected media" className="mpf-preview-img" />
          <button
            type="button"
            className="mpf-clear-btn"
            onClick={() => handleUrlChange('')}
            aria-label="Clear selected image"
          >
            x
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
          type="url"
          className="mpf-url-input"
          value={url}
          placeholder={placeholder}
          onChange={(event) => handleUrlChange(event.target.value)}
        />
        <button type="button" className="mpf-browse-btn" onClick={() => setModalOpen(true)}>
          Browse
        </button>
      </div>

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
              aria-label="Close"
            >
              x
            </button>
          </div>

          <div className="mpf-dialog-toolbar">
            <input
              type="search"
              className="mpf-search"
              placeholder="Search alt, id, category, usage..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
            <select
              className="mpf-filter-select"
              value={filter}
              onChange={(event) => setFilter(event.target.value as PickerFilter)}
            >
              <option value="all">All active</option>
              <option value="hero-ready">Hero-ready</option>
              <option value="vertical-ready">Vertical-ready</option>
              <option value="needs-review">Needs review</option>
              <option value="in-use">In use</option>
              <option value="duplicate-watch">Duplicate watch</option>
            </select>
          </div>

          <UploadPanel
            formAction={upload.formAction}
            state={upload.state}
            queuedFiles={upload.queuedFiles}
            fileInputRef={upload.fileInputRef}
            queueFiles={upload.queueFiles}
            removeQueuedFile={upload.removeQueuedFile}
          />

          <div className="mpf-asset-grid">
            {visible.length === 0 ? (
              <div className="mpf-empty">No assets match this filter.</div>
            ) : (
              visible.slice(0, 120).map((asset) => (
                <button
                  key={assetKey(asset)}
                  type="button"
                  className="mpf-asset-btn"
                  data-selected={url === asset.url ? 'true' : 'false'}
                  onClick={() => selectAsset(asset)}
                  title={asset.alt ?? asset.id}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.url} alt={asset.alt ?? ''} className="mpf-asset-img" />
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
  const upload = useInlineUpload();

  const libraryAssets = useMemo(
    () => dedupeAssets([...(upload.uploadedAssets ?? []), ...(assets ?? [])]),
    [assets, upload.uploadedAssets]
  );
  const visible = useMemo(
    () => filterAssets(libraryAssets, filter, query),
    [libraryAssets, filter, query]
  );
  const selectedCount = urls.length;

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

  function updateUrls(nextUrls: string[]) {
    setUrls(nextUrls);
    onChange?.();
    onValueChange?.(nextUrls);
  }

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

  return (
    <div className="mpf-field mpf-field-multi">
      <label className="mpf-label">
        <span>{label}</span>
        {hint ? <p className="field-hint">{hint}</p> : null}
      </label>

      <input type="hidden" name={name} value={urls.join('\n')} />

      {urls.length > 0 ? (
        <div className="mpf-multi-chips">
          {urls.map((url) => {
            const asset = libraryAssets.find((entry) => entry.url === url) ?? null;
            return (
              <div key={url} className="mpf-multi-chip">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="mpf-chip-thumb" />
                <button
                  type="button"
                  className="mpf-chip-remove"
                  onClick={() => removeUrl(url)}
                  aria-label="Remove"
                >
                  x
                </button>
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
        {selectedCount === 0 ? 'Browse media' : `Browse media (${selectedCount} selected)`}
      </button>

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
              aria-label="Close"
            >
              x
            </button>
          </div>

          <div className="mpf-dialog-toolbar">
            <input
              type="search"
              className="mpf-search"
              placeholder="Search alt, id, category, usage..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
            <select
              className="mpf-filter-select"
              value={filter}
              onChange={(event) => setFilter(event.target.value as PickerFilter)}
            >
              <option value="all">All active</option>
              <option value="hero-ready">Hero-ready</option>
              <option value="vertical-ready">Vertical-ready</option>
              <option value="needs-review">Needs review</option>
              <option value="in-use">In use</option>
              <option value="duplicate-watch">Duplicate watch</option>
            </select>
          </div>

          <UploadPanel
            formAction={upload.formAction}
            state={upload.state}
            queuedFiles={upload.queuedFiles}
            fileInputRef={upload.fileInputRef}
            queueFiles={upload.queueFiles}
            removeQueuedFile={upload.removeQueuedFile}
          />

          <div className="mpf-asset-grid">
            {visible.length === 0 ? (
              <div className="mpf-empty">No assets match this filter.</div>
            ) : (
              visible.slice(0, 120).map((asset) => {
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.url} alt={asset.alt ?? ''} className="mpf-asset-img" />
                    {selected ? <span className="mpf-asset-selected-mark">OK</span> : null}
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
