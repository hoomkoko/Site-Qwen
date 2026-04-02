'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { Upload, Trash2, Edit3, Check, X as XIcon, Tag, Plus, ChevronDown } from 'lucide-react';
import { galleryApi, uploadApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

function normalizeCategory(category?: string | null) {
  if (!category) return 'general';
  const normalized = category.trim().toLowerCase();
  return normalized === 'all' ? 'general' : normalized;
}

interface GalleryScreenProps {
  gallery: any[];
  onReload: () => void;
  askConfirm: (title: string, msg: string, fn: () => void) => void;
}

export default function GalleryScreen({ gallery, onReload, askConfirm }: GalleryScreenProps) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [bulkCatValue, setBulkCatValue] = useState('');
  const [bulkCatting, setBulkCatting] = useState(false);
  const [newCatModal, setNewCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derive all categories dynamically from gallery data
  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    gallery.forEach((img: any) => {
      if (img.category) cats.add(img.category.trim().toLowerCase());
    });
    return Array.from(cats).sort();
  }, [gallery]);

  const categoryTabs = useMemo(() => {
    return [
      { label: 'All', value: 'All', count: gallery.length },
      ...allCategories.map((cat) => ({
        label: cat,
        value: cat,
        count: gallery.filter((img: any) => normalizeCategory(img.category) === cat).length,
      })),
    ];
  }, [gallery, allCategories]);

  const filtered =
    activeCategory === 'All'
      ? gallery
      : gallery.filter(
          (img: any) => normalizeCategory(img.category) === normalizeCategory(activeCategory)
        );

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const uploadFiles = useCallback(
    async (files: File[]) => {
      setUploading(true);
      let uploaded = 0;
      const targetCategory = activeCategory === 'All' ? 'general' : activeCategory;

      try {
        for (const file of files) {
          let uploadedFile: { url: string; filename: string } | null = null;
          try {
            uploadedFile = await uploadApi.upload(file);
            await galleryApi.create({
              url: uploadedFile.url,
              alt: file.name,
              category: targetCategory,
            });
            uploaded++;
          } catch (err: any) {
            if (uploadedFile?.filename) {
              try {
                await uploadApi.delete(uploadedFile.filename);
              } catch {
                // Best-effort cleanup for orphaned files.
              }
            }
            toast(err?.message || `Failed to upload ${file.name}`, 'error');
          }
        }
      } finally {
        setUploading(false);
      }

      if (uploaded > 0) {
        toast(`${uploaded} image(s) uploaded!`, 'success');
        onReload();
      }
    },
    [activeCategory, onReload]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (files.length) uploadFiles(files);
  };

  const bulkDelete = () => {
    if (selected.size === 0) return;
    askConfirm(
      'Delete Selected',
      `Delete ${selected.size} image(s)? This cannot be undone.`,
      async () => {
        try {
          await Promise.all([...selected].map((id) => galleryApi.delete(id)));
          toast(`${selected.size} image(s) deleted`, 'success');
          setSelected(new Set());
          onReload();
        } catch {
          toast('Failed to delete some images', 'error');
        }
      }
    );
  };

  const renameImage = async (id: string) => {
    try {
      await galleryApi.update(id, {
        alt: editAlt,
        category: editCategory.trim().toLowerCase() || 'general',
      });
      toast('Image updated!', 'success');
      setEditingId(null);
      onReload();
    } catch {
      toast('Failed to update image', 'error');
    }
  };

  const bulkRecategorize = async () => {
    const cat = bulkCatValue.trim().toLowerCase();
    if (!cat) {
      toast('Select a category', 'warning');
      return;
    }
    setBulkCatting(true);
    try {
      await Promise.all([...selected].map((id) => galleryApi.update(id, { category: cat })));
      toast(`${selected.size} image(s) moved to "${cat}"`, 'success');
      setSelected(new Set());
      setBulkCatValue('');
      onReload();
    } catch {
      toast('Failed to re-categorize some images', 'error');
    } finally {
      setBulkCatting(false);
    }
  };

  const handleAddCategory = () => {
    const cat = newCatName.trim().toLowerCase();
    if (!cat) {
      toast('Enter a category name', 'warning');
      return;
    }
    setActiveCategory(cat);
    setBulkCatValue(cat);
    setNewCatModal(false);
    setNewCatName('');
    toast(`Category "${cat}" ready — assign images to it using "Move to category"`, 'success');
  };

  return (
    <section>
      <div className="screen-header row">
        <div>
          <h1>Media Gallery</h1>
          <p>Manage images used across the site.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {selected.size > 0 && (
            <button
              className="btn"
              style={{ background: '#fee2e2', color: '#dc2626', border: 'none' }}
              onClick={bulkDelete}
            >
              <Trash2 size={16} /> Delete {selected.size} Selected
            </button>
          )}
          <label
            className="btn btn-primary"
            style={{ cursor: uploading ? 'wait' : 'pointer', opacity: uploading ? 0.7 : 1 }}
          >
            <Upload size={16} /> {uploading ? 'Uploading...' : 'Upload Images'}
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length) uploadFiles(files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Category filter tabs */}
      <div className="post-tabs" style={{ marginBottom: '1.5rem', alignItems: 'center' }}>
        {categoryTabs.map(({ label, value, count }) => (
          <button
            key={value}
            className={`tab-btn ${activeCategory === value ? 'active' : ''}`}
            onClick={() => {
              setActiveCategory(value);
              setSelected(new Set());
            }}
          >
            {label}
            <span className="count">{count}</span>
          </button>
        ))}
        {/* Add new category button */}
        <button
          title="Add new category"
          onClick={() => {
            setNewCatName('');
            setNewCatModal(true);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.35rem 0.75rem',
            borderRadius: 20,
            border: '1.5px dashed #cbd5e1',
            background: 'transparent',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
            transition: 'all 0.15s',
          }}
        >
          <Plus size={14} /> New Category
        </button>
      </div>

      {/* Drag and drop upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? 'var(--admin-primary)' : '#cbd5e1'}`,
          borderRadius: 16,
          padding: '2rem',
          textAlign: 'center',
          marginBottom: '1.5rem',
          cursor: 'pointer',
          background: dragOver ? 'var(--admin-primary-wash)' : '#f8fafc',
          transition: 'all 0.2s',
          color: dragOver ? 'var(--admin-primary)' : '#94a3b8',
        }}
      >
        <Upload size={32} style={{ marginBottom: 8 }} />
        <p style={{ margin: 0, fontWeight: 600 }}>
          {uploading
            ? 'Uploading images...'
            : dragOver
              ? 'Drop images here'
              : 'Drag & drop images or click to upload'}
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '0.8rem' }}>
          PNG, JPG, WEBP, AVIF, GIF supported up to 10 MB
        </p>
      </div>

      <div className="data-card" style={{ padding: '2rem' }}>
        {selected.size > 0 && (
          <div
            style={{
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
              padding: '0.75rem 1rem',
              background: '#eff6ff',
              borderRadius: 10,
            }}
          >
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2563eb' }}>
              {selected.size} selected
            </span>
            <button
              onClick={() => setSelected(new Set())}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Clear
            </button>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginLeft: 'auto',
                flexWrap: 'wrap',
              }}
            >
              <Tag size={15} style={{ color: '#2563eb', flexShrink: 0 }} />
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>
                Move to category:
              </span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  value={bulkCatValue}
                  onChange={(e) => setBulkCatValue(e.target.value)}
                  style={{
                    padding: '0.35rem 2rem 0.35rem 0.65rem',
                    borderRadius: 8,
                    border: '1px solid #bfdbfe',
                    fontSize: '0.85rem',
                    width: 170,
                    outline: 'none',
                    appearance: 'none',
                    cursor: 'pointer',
                    background: '#fff',
                  }}
                >
                  <option value="">-- pick category --</option>
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={13}
                  style={{
                    position: 'absolute',
                    right: 8,
                    pointerEvents: 'none',
                    color: '#94a3b8',
                  }}
                />
              </div>
              <button
                className="btn btn-primary"
                style={{ padding: '0.35rem 0.85rem', fontSize: '0.82rem' }}
                onClick={bulkRecategorize}
                disabled={bulkCatting}
              >
                {bulkCatting ? 'Moving…' : 'Apply'}
              </button>
            </div>
          </div>
        )}
        <div className="gallery-grid">
          {filtered.map((item: any) => (
            <div
              key={item.id}
              className="gallery-card"
              style={{
                outline: selected.has(item.id) ? '3px solid var(--admin-primary)' : 'none',
                outlineOffset: 2,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <Image
                src={item.url}
                alt={item.alt || ''}
                fill
                style={{ objectFit: 'cover' }}
                unoptimized
              />
              <div
                className="gallery-overlay"
                style={{ flexDirection: 'column', gap: 8, padding: '0.5rem' }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn-icon"
                    style={{
                      background: selected.has(item.id) ? 'var(--admin-primary)' : 'white',
                      color: selected.has(item.id) ? 'white' : '#64748b',
                      width: 32,
                      height: 32,
                    }}
                    onClick={() => toggleSelect(item.id)}
                    title="Select"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    className="btn-icon"
                    style={{ background: 'white', color: '#64748b', width: 32, height: 32 }}
                    onClick={() => {
                      setEditingId(item.id);
                      setEditAlt(item.alt || '');
                      setEditCategory(item.category || 'general');
                    }}
                    title="Edit"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    className="btn-icon delete"
                    style={{ background: '#fee2e2', width: 32, height: 32 }}
                    onClick={() =>
                      askConfirm('Delete Image', 'Delete this image permanently?', async () => {
                        try {
                          await galleryApi.delete(item.id);
                          onReload();
                        } catch {
                          toast('Failed to delete image', 'error');
                        }
                      })
                    }
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {item.category && (
                  <span
                    style={{
                      color: 'white',
                      fontSize: '0.65rem',
                      textAlign: 'center',
                      background: 'rgba(0,0,0,0.55)',
                      borderRadius: 4,
                      padding: '2px 6px',
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <Tag size={9} /> {item.category}
                  </span>
                )}
                {item.alt && (
                  <span
                    style={{
                      color: 'white',
                      fontSize: '0.7rem',
                      textAlign: 'center',
                      background: 'rgba(0,0,0,0.5)',
                      borderRadius: 4,
                      padding: '2px 6px',
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.alt}
                  </span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="empty-gallery">No images in this category yet.</div>
          )}
        </div>
      </div>

      {/* Edit Image Modal */}
      {editingId && (
        <div className="modal-overlay" onClick={() => setEditingId(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2>Edit Image</h2>
              <button className="btn-icon" onClick={() => setEditingId(null)}>
                <XIcon size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Alt / Display Name</label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  placeholder="Descriptive name..."
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Tag size={14} /> Category
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 2rem 0.55rem 0.75rem',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      fontSize: '0.9rem',
                      appearance: 'none',
                      cursor: 'pointer',
                      outline: 'none',
                      background: '#fff',
                    }}
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    style={{
                      position: 'absolute',
                      right: 10,
                      pointerEvents: 'none',
                      color: '#94a3b8',
                    }}
                  />
                </div>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Select an existing category, or use "+ New Category" in the tabs to create a new
                  one.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setEditingId(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={() => renameImage(editingId)}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Category Modal */}
      {newCatModal && (
        <div className="modal-overlay" onClick={() => setNewCatModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div className="modal-header">
              <h2>New Category</h2>
              <button className="btn-icon" onClick={() => setNewCatModal(false)}>
                <XIcon size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. hero, blog, tours…"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddCategory();
                  }}
                />
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.35rem' }}>
                  The tab will appear once you assign at least one image to this category.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setNewCatModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleAddCategory}>
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
