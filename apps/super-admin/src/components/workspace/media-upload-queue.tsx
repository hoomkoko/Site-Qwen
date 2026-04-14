'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';

import {
  uploadMediaQueueAction,
  type MediaUploadQueueState,
} from '@/app/(protected)/content-media/library/actions';
import { formatFileSize } from '@/lib/format-helpers';

const initialState: MediaUploadQueueState = {
  status: 'idle',
  message: '',
  processed: 0,
  failed: 0,
  items: [],
};

function UploadSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="control-primary-link" disabled={pending}>
      {pending ? 'Uploading queue...' : 'Upload queued assets'}
    </button>
  );
}

export function MediaUploadQueue() {
  const [state, formAction] = useActionState(uploadMediaQueueAction, initialState);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  // Fix 12: increment uploadKey on success to force-remount the form, clearing the file input
  const [uploadKey, setUploadKey] = useState(0);

  useEffect(() => {
    if (state.status === 'success') {
      setQueuedFiles([]);
      setUploadKey((k) => k + 1);
    }
  }, [state.status]);

  const queueSummary = useMemo(
    () => ({
      total: queuedFiles.length,
      bytes: queuedFiles.reduce((sum, file) => sum + file.size, 0),
    }),
    [queuedFiles]
  );

  return (
    <form key={uploadKey} action={formAction} className="studio-form">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Upload queue</span>
          <h2>Batch media ingestion</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <label className="field field-span-full">
          <span>Files</span>
          <input
            type="file"
            name="files"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = event.currentTarget.files;
              setQueuedFiles(files ? Array.from(files) : []);
            }}
          />
        </label>

        <label className="field">
          <span>Category</span>
          <input type="text" name="category" placeholder="homepage-hero, pdp-gallery..." />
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
        {queuedFiles.length ? (
          queuedFiles.map((file) => (
            <div key={`${file.name}-${file.size}-${file.lastModified}`} className="stack-row">
              <div className="stack-row-copy">
                <strong>{file.name}</strong>
                <span>{formatFileSize(file.size)}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="stack-row">
            <div className="stack-row-copy">
              <strong>No files queued</strong>
              <span>Select images to stage the upload queue.</span>
            </div>
          </div>
        )}
      </div>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      {state.items.length ? (
        <div className="stack-list">
          {state.items.map((item) => (
            <div
              key={`${item.name}-${item.status}-${item.url ?? item.error ?? ''}`}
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
            Each file is optimized through the upload API, then persisted in the media library.
          </span>
        </div>
        <UploadSubmitButton />
      </div>
    </form>
  );
}
