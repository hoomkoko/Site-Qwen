'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';

import {
  uploadMediaQueueAction,
  type MediaUploadQueueState,
} from '@/app/(protected)/media/actions';
import { collectClientVideoUploadMetadata } from '@/lib/client-video-upload-metadata';
import { formatFileSize } from '@/lib/format-helpers';

const initialState: MediaUploadQueueState = {
  status: 'idle',
  message: '',
  processed: 0,
  failed: 0,
  items: [],
};

type MediaUploadMode = 'image' | 'video';

const uploadModeConfig: Record<
  MediaUploadMode,
  {
    eyebrow: string;
    title: string;
    accept: string;
    emptyCopy: string;
    readyCopy: string;
    categoryPlaceholder: string;
  }
> = {
  image: {
    eyebrow: 'Image upload',
    title: 'Batch image ingestion',
    accept: 'image/*',
    emptyCopy: 'Images only. Multiple selection supported.',
    readyCopy: 'Select more images to extend this batch.',
    categoryPlaceholder: 'homepage-hero, pdp-gallery...',
  },
  video: {
    eyebrow: 'Video upload',
    title: 'Batch video ingestion',
    accept: 'video/*',
    emptyCopy: 'Videos only. MP4, WebM, MOV, M4V, and OGG supported.',
    readyCopy: 'Select more videos to extend this batch.',
    categoryPlaceholder: 'tour-vertical-video, tour-horizontal-video...',
  },
};

function fileSignature(file: File) {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function itemSignature(item: { name: string; size: number; lastModified: number }) {
  return `${item.name}::${item.size}::${item.lastModified}`;
}

function syncInputFiles(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  if (typeof DataTransfer === 'undefined') return;

  const transfer = new DataTransfer();
  files.forEach((file) => transfer.items.add(file));

  try {
    input.files = transfer.files;
  } catch {
    // jsdom and some non-browser environments do not expose a writable FileList.
  }
}

function formatUploadActionError(error: unknown) {
  const message = error instanceof Error ? error.message : '';

  if (/body exceeded|body size|413|payload too large/i.test(message)) {
    return 'The upload is larger than the admin request limit. Try fewer files or a smaller file.';
  }

  return message || 'Upload failed. Please try again.';
}

function MediaUploadQueueForm({ mediaType }: { mediaType: MediaUploadMode }) {
  const [state, setState] = useState(initialState);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, startUpload] = useTransition();
  const config = uploadModeConfig[mediaType];
  const uploadedSignatures = useMemo(
    () =>
      new Set(
        state.items.filter((item) => item.status === 'uploaded').map((item) => itemSignature(item))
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

  const queueSummary = useMemo(
    () => ({
      total: visibleQueuedFiles.length,
      bytes: visibleQueuedFiles.reduce((sum, file) => sum + file.size, 0),
    }),
    [visibleQueuedFiles]
  );

  function queueFiles(nextFiles: FileList | null) {
    const incoming = nextFiles ? Array.from(nextFiles).filter((file) => file.size > 0) : [];
    setQueuedFiles((current) => {
      const bySignature = new Map<string, File>();
      const activeCurrent = current.filter((file) => !uploadedSignatures.has(fileSignature(file)));
      [...activeCurrent, ...incoming].forEach((file) => bySignature.set(fileSignature(file), file));
      return [...bySignature.values()];
    });
  }

  function removeQueuedFile(target: File) {
    setQueuedFiles((current) =>
      current.filter((file) => fileSignature(file) !== fileSignature(target))
    );
  }

  const failedItems = state.items.filter((item) => item.status === 'failed');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (visibleQueuedFiles.length === 0) {
      return;
    }

    const payload = new FormData(event.currentTarget);

    startUpload(async () => {
      try {
        if (mediaType === 'video') {
          const metadata = await collectClientVideoUploadMetadata(visibleQueuedFiles);
          payload.set('videoMetadata', JSON.stringify(metadata));
        }

        const result = await uploadMediaQueueAction(initialState, payload);
        setState(result);
      } catch (error) {
        setState({
          ...initialState,
          status: 'error',
          failed: visibleQueuedFiles.length,
          items: visibleQueuedFiles.map((file) => ({
            name: file.name,
            size: file.size,
            lastModified: file.lastModified,
            status: 'failed',
            error: formatUploadActionError(error),
          })),
          message: formatUploadActionError(error),
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="studio-form">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">{config.eyebrow}</span>
          <h2>{config.title}</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <input type="hidden" name="mediaType" value={mediaType} />
        <label className="field field-span-full">
          <span>Files</span>
          <div className="muq-upload-field">
            <input
              ref={fileInputRef}
              type="file"
              name="files"
              accept={config.accept}
              multiple
              className="mpf-upload-input"
              onChange={(event) => queueFiles(event.currentTarget.files)}
            />
            <button
              type="button"
              className="muq-file-trigger"
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="muq-file-trigger-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="16" height="16">
                  <path
                    d="M8 3v6m0 0l-2.75-2.75M8 9l2.75-2.75M3.5 11.5h9"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              </span>
              <span className="muq-file-trigger-copy">
                <strong>
                  {queueSummary.total > 0
                    ? `${queueSummary.total} file${queueSummary.total === 1 ? '' : 's'} staged`
                    : 'Choose files to upload'}
                </strong>
                <span>
                  {queueSummary.total > 0
                    ? `${formatFileSize(queueSummary.bytes)} ready for the queue`
                    : config.emptyCopy}
                </span>
              </span>
            </button>
            <div className="muq-upload-meta">
              <span>
                {queueSummary.total > 0
                  ? config.readyCopy
                  : 'The native file picker stays hidden behind this trigger.'}
              </span>
            </div>
          </div>
        </label>

        <label className="field">
          <span>Category</span>
          <input type="text" name="category" placeholder={config.categoryPlaceholder} />
        </label>

        <label className="field">
          <span>Author</span>
          <input type="text" name="author" placeholder="Design or content owner" />
        </label>
      </div>

      <div className="studio-fact-grid">
        <div>
          <span>Queued files</span>
          <strong>{queueSummary.total}</strong>
        </div>
        <div>
          <span>Total payload</span>
          <strong>{formatFileSize(queueSummary.bytes)}</strong>
        </div>
        <div>
          <span>Uploaded</span>
          <strong>{state.processed}</strong>
        </div>
        <div>
          <span>Failed</span>
          <strong>{state.failed}</strong>
        </div>
      </div>

      <div className="stack-list">
        {visibleQueuedFiles.length > 0 ? (
          visibleQueuedFiles.map((file) => (
            <div key={fileSignature(file)} className="stack-row">
              <div className="stack-row-copy">
                <strong>{file.name}</strong>
                <span>{formatFileSize(file.size)}</span>
              </div>
              <button
                type="button"
                className="control-secondary-link"
                onClick={() => removeQueuedFile(file)}
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <div className="stack-row">
            <div className="stack-row-copy">
              <strong>No files queued</strong>
              <span>
                Select {mediaType === 'video' ? 'videos' : 'images'} to stage the upload queue.
              </span>
            </div>
          </div>
        )}
      </div>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      {state.items.length > 0 ? (
        <div className="stack-list">
          {state.items.map((item) => (
            <div
              key={`${item.name}-${item.size}-${item.lastModified}-${item.status}`}
              className="stack-row"
            >
              <div className="stack-row-copy">
                <strong>{item.name}</strong>
                <span>{item.url ?? item.error ?? 'Processed'}</span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>Queue, upload, and register media in one action.</strong>
          <span>
            Successful uploads leave the queue automatically. Failed files stay queued so you can
            retry after fixing them.
          </span>
          {failedItems.length > 0 ? (
            <small>{failedItems.length} failed item(s) remain queued for retry.</small>
          ) : null}
        </div>
        <button
          type="submit"
          className="control-primary-link"
          disabled={visibleQueuedFiles.length === 0 || isUploading}
        >
          {isUploading
            ? 'Uploading...'
            : visibleQueuedFiles.length === 0
              ? 'Queue files first'
              : 'Upload queued assets'}
        </button>
      </div>
    </form>
  );
}

export function MediaUploadQueue() {
  const [mediaType, setMediaType] = useState<MediaUploadMode>('image');

  return (
    <div className="muq-shell">
      <div className="muq-mode-switch" role="group" aria-label="Choose media upload type">
        <button
          type="button"
          className="muq-mode-button"
          data-active={mediaType === 'image' ? 'true' : 'false'}
          onClick={() => setMediaType('image')}
        >
          Add Image
        </button>
        <button
          type="button"
          className="muq-mode-button"
          data-active={mediaType === 'video' ? 'true' : 'false'}
          onClick={() => setMediaType('video')}
        >
          Add Video
        </button>
      </div>

      <MediaUploadQueueForm key={mediaType} mediaType={mediaType} />
    </div>
  );
}
