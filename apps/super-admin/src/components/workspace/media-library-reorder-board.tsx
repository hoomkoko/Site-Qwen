'use client';

import { useState } from 'react';

type ReorderAsset = {
  id: string;
  url: string;
  alt?: string | null;
  category?: string | null;
  usageCount?: number;
  needsReview?: boolean;
};

function moveItem<T>(items: T[], fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= items.length) {
    return items;
  }

  const clone = [...items];
  const [moved] = clone.splice(fromIndex, 1);
  clone.splice(toIndex, 0, moved);
  return clone;
}

function reorderById(items: ReorderAsset[], draggingId: string, targetId: string) {
  const fromIndex = items.findIndex((item) => item.id === draggingId);
  const toIndex = items.findIndex((item) => item.id === targetId);

  if (fromIndex === -1 || toIndex === -1) {
    return items;
  }

  return moveItem(items, fromIndex, toIndex);
}

export function MediaLibraryReorderBoard({
  assets,
  onSaveOrder,
}: {
  assets: ReorderAsset[];
  onSaveOrder: (formData: FormData) => void | Promise<void>;
}) {
  const [orderedAssets, setOrderedAssets] = useState(assets);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const payload = JSON.stringify(
    orderedAssets.map((asset, orderIndex) => ({
      id: asset.id,
      orderIndex,
    }))
  );

  return (
    <div style={{ display: 'grid', gap: '0.65rem' }}>
      <p className="field-hint">
        Drag rows to reorder. The first items become picker defaults after saving.
      </p>

      <div className="stack-list">
        {orderedAssets.map((asset, index) => (
          <div
            key={asset.id}
            className="stack-row"
            draggable
            data-hovered={hoverId === asset.id ? 'true' : 'false'}
            onDragStart={() => {
              setDraggingId(asset.id);
              setHoverId(asset.id);
            }}
            onDragEnter={() => {
              if (draggingId) {
                setHoverId(asset.id);
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (draggingId && hoverId !== asset.id) {
                setHoverId(asset.id);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (!draggingId) {
                return;
              }

              setOrderedAssets((current) => reorderById(current, draggingId, asset.id));
              setDraggingId(null);
              setHoverId(null);
            }}
            onDragEnd={() => {
              setDraggingId(null);
              setHoverId(null);
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
              }}
            >
              <strong style={{ minWidth: 26 }}>{index + 1}</strong>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset.url}
                alt={asset.alt?.trim() || 'Media asset'}
                style={{
                  width: 72,
                  height: 52,
                  borderRadius: 12,
                  objectFit: 'cover',
                  background: '#efe9da',
                }}
              />
              <div className="stack-row-copy">
                <strong>{asset.alt?.trim() || asset.id}</strong>
                <span>{asset.category?.trim() || 'Uncategorized'}</span>
                <small>
                  {(asset.usageCount ?? 0) > 0
                    ? `${asset.usageCount} usage reference(s)`
                    : 'Not used yet'}
                  {asset.needsReview ? ' - Needs review' : ''}
                </small>
              </div>
              <div className="stack-row-meta">
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={() => setOrderedAssets((current) => moveItem(current, index, index - 1))}
                  disabled={index === 0}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={() => setOrderedAssets((current) => moveItem(current, index, index + 1))}
                  disabled={index === orderedAssets.length - 1}
                >
                  Down
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <form action={onSaveOrder} className="inspector-actions">
        <input type="hidden" name="orderPayload" value={payload} />
        <button type="submit" className="control-primary-link">
          Save asset order
        </button>
        <button
          type="button"
          className="control-secondary-link"
          onClick={() => setOrderedAssets(assets)}
        >
          Reset
        </button>
      </form>
    </div>
  );
}
