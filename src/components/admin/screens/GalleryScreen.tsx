'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { Upload, Trash2, Edit3, Check, X as XIcon, Tag, Plus, ChevronDown } from 'lucide-react';
import { galleryApi, uploadApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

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
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Media Gallery</h1>
          <p className="mt-1 text-sm text-slate-500">Manage images used across the site.</p>
        </div>
        <div className="flex gap-2">
          {selected.size > 0 && (
            <button
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600"
              onClick={bulkDelete}
            >
              <Trash2 size={16} /> Delete {selected.size} Selected
            </button>
          )}
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 ${uploading ? 'cursor-wait opacity-70' : ''}`}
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
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {categoryTabs.map(({ label, value, count }) => (
          <button
            key={value}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${activeCategory === value ? 'border-teal-300 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
            onClick={() => {
              setActiveCategory(value);
              setSelected(new Set());
            }}
          >
            {label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeCategory === value ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'}`}
            >
              {count}
            </span>
          </button>
        ))}
        <button
          title="Add new category"
          onClick={() => {
            setNewCatName('');
            setNewCatModal(true);
          }}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:border-teal-400 hover:text-teal-600"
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
        className={`mb-6 cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
          dragOver
            ? 'border-teal-400 bg-teal-50 text-teal-600'
            : 'border-slate-300 bg-slate-50 text-slate-400 hover:border-teal-300'
        }`}
      >
        <Upload size={32} className="mx-auto mb-2" />
        <p className="font-semibold">
          {uploading
            ? 'Uploading images...'
            : dragOver
              ? 'Drop images here'
              : 'Drag & drop images or click to upload'}
        </p>
        <p className="mt-1 text-xs">PNG, JPG, WEBP, AVIF, GIF supported up to 10 MB</p>
      </div>

      <Card>
        <CardContent className="p-6">
          {selected.size > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-blue-50 px-4 py-3">
              <span className="text-sm font-semibold text-blue-600">{selected.size} selected</span>
              <button
                onClick={() => setSelected(new Set())}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Clear
              </button>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Tag size={15} className="shrink-0 text-blue-600" />
                <span className="text-xs font-semibold text-slate-600">Move to category:</span>
                <div className="relative flex items-center">
                  <select
                    value={bulkCatValue}
                    onChange={(e) => setBulkCatValue(e.target.value)}
                    className="w-44 cursor-pointer appearance-none rounded-lg border border-blue-200 bg-white py-1.5 pr-6 pl-2 text-sm outline-none"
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
                    className="pointer-events-none absolute right-2 text-slate-400"
                  />
                </div>
                <Button size="sm" onClick={bulkRecategorize} disabled={bulkCatting}>
                  {bulkCatting ? 'Moving…' : 'Apply'}
                </Button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6">
            {filtered.map((item: any) => (
              <div
                key={item.id}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-[15px] border border-slate-200"
                style={{
                  outline: selected.has(item.id) ? '3px solid #309cc7' : 'none',
                  outlineOffset: 2,
                }}
              >
                <Image
                  src={item.url}
                  alt={item.alt || ''}
                  fill
                  style={{ objectFit: 'cover' }}
                  unoptimized
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 p-2 opacity-0 transition-opacity group-hover:opacity-100">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => toggleSelect(item.id)}
                      title="Select"
                      className={`flex size-8 items-center justify-center rounded-lg transition-colors ${selected.has(item.id) ? 'bg-teal-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                    >
                      <Check size={14} />
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(item.id);
                        setEditAlt(item.alt || '');
                        setEditCategory(item.category || 'general');
                      }}
                      title="Edit"
                      className="flex size-8 items-center justify-center rounded-lg bg-white text-slate-600 hover:bg-slate-100"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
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
                      className="flex size-8 items-center justify-center rounded-lg bg-red-100 text-red-600 hover:bg-red-200"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {item.category && (
                    <span className="flex max-w-full items-center gap-1 truncate rounded bg-black/55 px-1.5 py-0.5 text-[10px] text-white">
                      <Tag size={9} /> {item.category}
                    </span>
                  )}
                  {item.alt && (
                    <span className="max-w-full truncate rounded bg-black/50 px-1.5 py-0.5 text-[11px] text-white">
                      {item.alt}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full py-16 text-center text-slate-400">
                No images in this category yet.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Image Modal */}
      {editingId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditingId(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">Edit Image</h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setEditingId(null)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Alt / Display Name
                </label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  placeholder="Descriptive name..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div className="mb-4">
                <label className="mb-1 flex items-center gap-1 text-sm font-semibold text-slate-600">
                  <Tag size={14} /> Category
                </label>
                <div className="relative">
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 py-2 pr-8 pl-3 text-sm outline-none focus:border-teal-400"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Select an existing category, or use "+ New Category" in the tabs to create a new
                  one.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Button variant="outline" onClick={() => setEditingId(null)}>
                Cancel
              </Button>
              <Button onClick={() => renameImage(editingId)}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {/* New Category Modal */}
      {newCatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setNewCatModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">New Category</h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setNewCatModal(false)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Category Name
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. hero, blog, tours…"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddCategory();
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
                />
                <p className="mt-1 text-xs text-slate-400">
                  The tab will appear once you assign at least one image to this category.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Button variant="outline" onClick={() => setNewCatModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCategory}>Create Category</Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
