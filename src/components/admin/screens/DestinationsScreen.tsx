'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Plus, Edit3, Trash2, ChevronUp, ChevronDown, X as XIcon } from 'lucide-react';
import { destinationsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface DestinationsScreenProps {
  destinations: any[];
  tours: any[];
  onReload: () => void;
  askConfirm: (title: string, msg: string, fn: () => void) => void;
}

export default function DestinationsScreen({
  destinations,
  tours,
  onReload,
  askConfirm,
}: DestinationsScreenProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');

  const sorted = [...destinations].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));

  const openModal = (dest?: any) => {
    if (dest) {
      setEditId(dest.id);
      setName(dest.name);
      setImage(dest.image || '');
    } else {
      setEditId(null);
      setName('');
      setImage('');
    }
    setModalOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      toast('Name is required', 'error');
      return;
    }
    try {
      if (editId) {
        await destinationsApi.update(editId, { name: name.trim(), image: image.trim() });
        toast('Destination updated!', 'success');
      } else {
        await destinationsApi.create({
          name: name.trim(),
          image: image.trim(),
          orderIndex: destinations.length,
        });
        toast('Destination added!', 'success');
      }
      setModalOpen(false);
      onReload();
    } catch {
      toast('Failed to save destination', 'error');
    }
  };

  const moveOrder = async (dest: any, direction: 'up' | 'down') => {
    const idx = sorted.findIndex((d) => d.id === dest.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const swapDest = sorted[swapIdx];
    const currentOrder = dest.orderIndex ?? idx;
    const swapOrder = swapDest.orderIndex ?? swapIdx;

    try {
      await Promise.all([
        destinationsApi.update(dest.id, { orderIndex: swapOrder }),
        destinationsApi.update(swapDest.id, { orderIndex: currentOrder }),
      ]);
      onReload();
    } catch {
      toast('Failed to reorder', 'error');
    }
  };

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manage Destinations</h1>
          <p className="mt-1 text-sm text-slate-500">
            Customize homepage popular destinations. Drag arrows to reorder.
          </p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={16} /> Add New Destination
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {[
                    { label: 'Order', w: 'w-20' },
                    { label: 'Destination', w: '' },
                    { label: 'Tours', w: '' },
                    { label: 'Actions', w: '' },
                  ].map((h) => (
                    <th
                      key={h.label}
                      className={`${h.w} px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase`}
                    >
                      {h.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((d: any, idx: number) => {
                  const count =
                    d.tourCount ||
                    tours.filter((t: any) =>
                      (t.location?.name || '').toLowerCase().includes(d.name.toLowerCase())
                    ).length;
                  return (
                    <tr key={d.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            disabled={idx === 0}
                            onClick={() => moveOrder(d, 'up')}
                            title="Move up"
                          >
                            <ChevronUp size={14} />
                          </Button>
                          <span className="text-xs font-bold text-slate-400">{idx + 1}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            disabled={idx === sorted.length - 1}
                            onClick={() => moveOrder(d, 'down')}
                            title="Move down"
                          >
                            <ChevronDown size={14} />
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Image
                            src={d.image}
                            alt=""
                            width={50}
                            height={50}
                            className="rounded-xl object-cover"
                            unoptimized
                          />
                          <span className="font-semibold text-slate-800">{d.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {count}+ TOURS
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => openModal(d)}
                          >
                            <Edit3 size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                            onClick={() =>
                              askConfirm(
                                'Delete Destination',
                                `Delete "${d.name}"? This cannot be undone.`,
                                async () => {
                                  try {
                                    await destinationsApi.delete(d.id);
                                    toast('Destination deleted', 'success');
                                    onReload();
                                  } catch {
                                    toast('Failed to delete destination', 'error');
                                  }
                                }
                              )
                            }
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {destinations.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-400">
                      No destinations yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      {/* Destination Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">
                {editId ? 'Edit Destination' : 'Add New Destination'}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setModalOpen(false)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <div className="mb-4">
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    Destination Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g., Istanbul"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
                  />
                </div>
                <div className="mb-6">
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    Image URL
                  </label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    required
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
                  />
                  {image && (
                    <div className="relative mt-2 h-36 w-full overflow-hidden rounded-xl">
                      <Image src={image} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                    </div>
                  )}
                </div>
                <Button type="submit" className="w-full">
                  {editId ? 'Update' : 'Add'} Destination
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
