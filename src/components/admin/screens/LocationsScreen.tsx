'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Edit3, Trash2, ImageIcon, X as XIcon } from 'lucide-react';
import { locationsApi, galleryApi, ApiLocation, ApiGalleryImage } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface LocationsScreenProps {
  locations: ApiLocation[];
  onReload: () => void;
  askConfirm: (title: string, msg: string, fn: () => void) => void;
}

export default function LocationsScreen({ locations, onReload, askConfirm }: LocationsScreenProps) {
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [gallery, setGallery] = useState<ApiGalleryImage[]>([]);

  const openGallery = async () => {
    try {
      const res = await galleryApi.list({ limit: '1000' });
      setGallery(res.images || res || []);
      setGalleryOpen(true);
    } catch {
      toast('Failed to load gallery', 'error');
    }
  };

  const save = async () => {
    if (!name.trim()) {
      toast('Location name is required', 'error');
      return;
    }
    if (!image.trim()) {
      toast('Location image is required', 'error');
      return;
    }
    try {
      if (editId) {
        await locationsApi.update(editId, { name: name.trim(), image: image.trim() });
        toast('Location updated!', 'success');
      } else {
        await locationsApi.create({ name: name.trim(), image: image.trim() });
        toast('Location added!', 'success');
      }
      setEditId(null);
      setName('');
      setImage('');
      onReload();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to save location', 'error');
    }
  };

  const startEdit = (loc: ApiLocation) => {
    setEditId(loc.id);
    setName(loc.name);
    setImage(loc.image || '');
  };

  const cancelEdit = () => {
    setEditId(null);
    setName('');
    setImage('');
  };

  const deleteLocation = (id: string, locName: string) => {
    askConfirm('Delete Location?', `Are you sure you want to delete "${locName}"?`, async () => {
      try {
        await locationsApi.delete(id);
        toast('Location deleted', 'success');
        onReload();
      } catch {
        toast('Failed to delete location', 'error');
      }
    });
  };

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Manage Locations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add and manage locations available for tours and blog posts.
        </p>
      </div>
      <div className="grid gap-8" style={{ gridTemplateColumns: '1fr 300px', alignItems: 'start' }}>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    {['ID', 'Image', 'Location Name', 'Actions'].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {locations.map((loc) => (
                    <tr key={loc.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-400">#{loc.id}</td>
                      <td className="px-4 py-3">
                        {loc.image ? (
                          <Image
                            src={loc.image}
                            alt={loc.name}
                            width={40}
                            height={40}
                            className="rounded-lg object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-slate-200" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{loc.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => startEdit(loc)}
                          >
                            <Edit3 size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                            onClick={() => deleteLocation(loc.id, loc.name)}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {locations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-400">
                        No locations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        {/* Sticky sidebar form */}
        <Card className="sticky top-24 bg-slate-50">
          <CardContent className="p-5">
            <h3 className="mb-4 text-base font-semibold text-slate-800">
              {editId ? 'Edit Location' : 'Add New Location'}
            </h3>
            <div className="mb-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Location Name
              </label>
              <input
                type="text"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
                placeholder="e.g. Istanbul"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Location Image
              </label>
              {image ? (
                <div className="relative mb-2 aspect-video w-full overflow-hidden rounded-xl">
                  <Image
                    src={image}
                    alt="Selected"
                    fill
                    style={{ objectFit: 'cover' }}
                    unoptimized
                  />
                  <button
                    onClick={() => setImage('')}
                    className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/50 text-white"
                  >
                    <XIcon size={14} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={openGallery}
                  className="flex aspect-video w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-teal-400 hover:text-teal-600"
                >
                  <ImageIcon size={24} className="mb-2" />
                  <span className="text-xs font-medium">Select from Gallery</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={save}>
                {editId ? 'Update' : 'Add Location'}
              </Button>
              {editId && (
                <Button variant="outline" onClick={cancelEdit}>
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gallery Picker Modal */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="flex max-h-[80vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">Select Image</h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setGalleryOpen(false)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="overflow-y-auto p-6">
              {gallery.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-slate-400">
                  <ImageIcon size={48} className="mb-4 opacity-20" />
                  <p>No images in gallery.</p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-4">
                  {gallery.map((img) => (
                    <div
                      key={img.id}
                      onClick={() => {
                        setImage(img.url);
                        setGalleryOpen(false);
                      }}
                      className="relative aspect-square cursor-pointer overflow-hidden rounded-xl border-2 border-transparent transition-colors hover:border-teal-400"
                    >
                      <Image
                        src={img.url}
                        alt={img.alt || ''}
                        fill
                        style={{ objectFit: 'cover' }}
                        unoptimized
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
