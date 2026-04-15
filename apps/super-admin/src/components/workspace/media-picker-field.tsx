'use client';

import { useEffect, useRef, useState } from 'react';

export interface MediaPickerAsset {
  id: string;
  url: string;
  alt?: string | null;
  category?: string | null;
  heroReady: boolean;
  verticalReady: boolean;
}

interface MediaPickerFieldProps {
  name: string;
  label?: string;
  defaultValue?: string;
  hint?: string;
  placeholder?: string;
  /** Pass active media assets to enable the "Browse" modal. */
  assets?: MediaPickerAsset[];
  onChange?: () => void;
}

type PickerFilter = 'all' | 'hero-ready' | 'vertical-ready';

function filterAssets(
  assets: MediaPickerAsset[],
  filter: PickerFilter,
  query: string
): MediaPickerAsset[] {
  return assets.filter((a) => {
    if (filter === 'hero-ready' && !a.heroReady) return false;
    if (filter === 'vertical-ready' && !a.verticalReady) return false;
    if (!query) return true;
    const hay = [a.id, a.alt ?? '', a.category ?? ''].join(' ').toLowerCase();
    return hay.includes(query.toLowerCase());
  });
}

export function MediaPickerField({
  name,
  label = 'Image',
  defaultValue = '',
  hint,
  placeholder = 'Paste image URL',
  assets,
  onChange,
}: MediaPickerFieldProps) {
  const [url, setUrl] = useState(defaultValue);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visible = assets ? filterAssets(assets, filter, query) : [];

  // Open / close <dialog> imperatively
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (modalOpen) {
      el.showModal();
      el.focus();
    } else {
      el.close();
      setQuery('');
      setFilter('all');
    }
  }, [modalOpen]);

  // Close on Escape
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => setModalOpen(false);
    el.addEventListener('close', handler);
    return () => el.removeEventListener('close', handler);
  }, []);

  function selectAsset(asset: MediaPickerAsset) {
    setUrl(asset.url);
    setModalOpen(false);
    onChange?.();
  }

  function handleUrlChange(value: string) {
    setUrl(value);
    onChange?.();
  }

  return (
    <div className="mpf-field">
      <label className="mpf-label">
        <span>{label}</span>
        {hint && <p className="field-hint">{hint}</p>}
      </label>

      {/* Hidden serialized input */}
      <input type="hidden" name={name} value={url} />

      {/* Preview */}
      {url ? (
        <div className="mpf-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Selected media" className="mpf-preview-img" />
          <button
            type="button"
            className="mpf-clear-btn"
            onClick={() => handleUrlChange('')}
            title="Clear selection"
            aria-label="Clear selected image"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="mpf-preview mpf-preview-empty">
          <span className="mpf-preview-placeholder">No image selected</span>
        </div>
      )}

      {/* URL input row */}
      <div className="mpf-input-row">
        <input
          type="url"
          className="mpf-url-input"
          value={url}
          placeholder={placeholder}
          onChange={(e) => handleUrlChange(e.target.value)}
        />
        {assets && assets.length > 0 && (
          <button type="button" className="mpf-browse-btn" onClick={() => setModalOpen(true)}>
            Browse
          </button>
        )}
      </div>

      {/* Asset picker modal */}
      {assets && assets.length > 0 && (
        <dialog
          ref={dialogRef}
          className="mpf-dialog"
          aria-label="Browse media assets"
          onClick={(e) => {
            // Close when clicking the backdrop (outside the content box)
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="mpf-dialog-inner">
            <div className="mpf-dialog-header">
              <strong className="mpf-dialog-title">Browse media</strong>
              <button
                type="button"
                className="mpf-dialog-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="mpf-dialog-toolbar">
              <input
                type="search"
                className="mpf-search"
                placeholder="Search alt, id, category…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              <select
                className="mpf-filter-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value as PickerFilter)}
              >
                <option value="all">All active</option>
                <option value="hero-ready">Hero-ready</option>
                <option value="vertical-ready">Vertical-ready</option>
              </select>
            </div>

            <div className="mpf-asset-grid">
              {visible.length === 0 ? (
                <div className="mpf-empty">No assets match.</div>
              ) : (
                visible.slice(0, 120).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className="mpf-asset-btn"
                    data-selected={url === asset.url ? 'true' : 'false'}
                    onClick={() => selectAsset(asset)}
                    title={asset.alt ?? asset.id}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.url} alt={asset.alt ?? ''} className="mpf-asset-img" />
                    <span className="mpf-asset-label">{asset.alt?.trim() || asset.id}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

// ─── Multi-image variant (for gallery fields) ─────────────────────────────────

interface MediaPickerMultiFieldProps {
  name: string;
  label?: string;
  defaultValue?: string; // newline-separated URLs
  hint?: string;
  assets?: MediaPickerAsset[];
  onChange?: () => void;
}

export function MediaPickerMultiField({
  name,
  label = 'Gallery images',
  defaultValue = '',
  hint,
  assets,
  onChange,
}: MediaPickerMultiFieldProps) {
  const [urls, setUrls] = useState<string[]>(() =>
    defaultValue
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<PickerFilter>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visible = assets ? filterAssets(assets, filter, query) : [];

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (modalOpen) {
      el.showModal();
      el.focus();
    } else {
      el.close();
      setQuery('');
      setFilter('all');
    }
  }, [modalOpen]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => setModalOpen(false);
    el.addEventListener('close', handler);
    return () => el.removeEventListener('close', handler);
  }, []);

  function toggleAsset(asset: MediaPickerAsset) {
    setUrls((prev) => {
      const already = prev.includes(asset.url);
      const next = already ? prev.filter((u) => u !== asset.url) : [...prev, asset.url];
      onChange?.();
      return next;
    });
  }

  function removeUrl(url: string) {
    setUrls((prev) => {
      const next = prev.filter((u) => u !== url);
      onChange?.();
      return next;
    });
  }

  return (
    <div className="mpf-field mpf-field-multi">
      <label className="mpf-label">
        <span>{label}</span>
        {hint && <p className="field-hint">{hint}</p>}
      </label>

      {/* Hidden serialized input (newline-separated) */}
      <input type="hidden" name={name} value={urls.join('\n')} />

      {/* Selected image chips */}
      {urls.length > 0 && (
        <div className="mpf-multi-chips">
          {urls.map((url) => (
            <div key={url} className="mpf-multi-chip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="mpf-chip-thumb" />
              <button
                type="button"
                className="mpf-chip-remove"
                onClick={() => removeUrl(url)}
                aria-label="Remove"
                title="Remove"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {assets && assets.length > 0 && (
        <button
          type="button"
          className="mpf-browse-btn mpf-browse-btn-multi"
          onClick={() => setModalOpen(true)}
        >
          {urls.length === 0 ? 'Browse media' : `Browse media (${urls.length} selected)`}
        </button>
      )}

      {!assets && (
        <textarea
          className="mpf-url-textarea"
          value={urls.join('\n')}
          placeholder="One URL per line"
          rows={4}
          onChange={(e) => {
            const next = e.target.value
              .split('\n')
              .map((u) => u.trim())
              .filter(Boolean);
            setUrls(next);
            onChange?.();
          }}
        />
      )}

      {/* Multi-select modal */}
      {assets && assets.length > 0 && (
        <dialog
          ref={dialogRef}
          className="mpf-dialog"
          aria-label="Browse media assets"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="mpf-dialog-inner">
            <div className="mpf-dialog-header">
              <strong className="mpf-dialog-title">
                Browse media
                {urls.length > 0 && (
                  <span className="mpf-dialog-count">{urls.length} selected</span>
                )}
              </strong>
              <button
                type="button"
                className="mpf-dialog-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="mpf-dialog-toolbar">
              <input
                type="search"
                className="mpf-search"
                placeholder="Search alt, id, category…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              <select
                className="mpf-filter-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value as PickerFilter)}
              >
                <option value="all">All active</option>
                <option value="hero-ready">Hero-ready</option>
                <option value="vertical-ready">Vertical-ready</option>
              </select>
            </div>

            <div className="mpf-asset-grid">
              {visible.length === 0 ? (
                <div className="mpf-empty">No assets match.</div>
              ) : (
                visible.slice(0, 120).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className="mpf-asset-btn"
                    data-selected={urls.includes(asset.url) ? 'true' : 'false'}
                    onClick={() => toggleAsset(asset)}
                    title={asset.alt ?? asset.id}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.url} alt={asset.alt ?? ''} className="mpf-asset-img" />
                    {urls.includes(asset.url) && <span className="mpf-asset-selected-mark">✓</span>}
                    <span className="mpf-asset-label">{asset.alt?.trim() || asset.id}</span>
                  </button>
                ))
              )}
            </div>

            <div className="mpf-dialog-footer">
              <button
                type="button"
                className="control-primary-link"
                onClick={() => setModalOpen(false)}
              >
                Done ({urls.length} selected)
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
