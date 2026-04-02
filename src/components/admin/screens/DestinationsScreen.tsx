'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Plus, Edit3, Trash2, ChevronUp, ChevronDown, X as XIcon } from 'lucide-react';
import { destinationsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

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
      <div className="screen-header row">
        <div>
          <h1>Manage Destinations</h1>
          <p>Customize homepage popular destinations. Drag arrows to reorder.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}>
          <Plus size={16} /> Add New Destination
        </button>
      </div>

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th style={{ width: 80 }}>Order</th>
                <th>Destination</th>
                <th>Tours</th>
                <th>Actions</th>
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
                  <tr key={d.id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <button
                          className="btn-icon"
                          disabled={idx === 0}
                          onClick={() => moveOrder(d, 'up')}
                          title="Move up"
                          style={{ width: 28, height: 28 }}
                        >
                          <ChevronUp size={14} />
                        </button>
                        <span
                          style={{
                            textAlign: 'center',
                            fontSize: '0.75rem',
                            color: '#94a3b8',
                            fontWeight: 700,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <button
                          className="btn-icon"
                          disabled={idx === sorted.length - 1}
                          onClick={() => moveOrder(d, 'down')}
                          title="Move down"
                          style={{ width: 28, height: 28 }}
                        >
                          <ChevronDown size={14} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <Image
                          src={d.image}
                          alt=""
                          width={50}
                          height={50}
                          style={{ borderRadius: 10, objectFit: 'cover' }}
                          unoptimized
                        />
                        <strong>{d.name}</strong>
                      </div>
                    </td>
                    <td>
                      <span className="badge-tag">{count}+ TOURS</span>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon" onClick={() => openModal(d)}>
                          <Edit3 size={16} />
                        </button>
                        <button
                          className="btn-icon delete"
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
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {destinations.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '3rem' }}>
                    No destinations yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Destination Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editId ? 'Edit Destination' : 'Add New Destination'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>
                <XIcon size={18} />
              </button>
            </div>
            <div className="modal-body">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <div className="form-group">
                  <label>Destination Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g., Istanbul"
                  />
                </div>
                <div className="form-group">
                  <label>Image URL</label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    required
                    placeholder="https://..."
                  />
                  {image && (
                    <div
                      style={{
                        position: 'relative',
                        marginTop: 8,
                        width: '100%',
                        height: 140,
                        borderRadius: 12,
                        overflow: 'hidden',
                      }}
                    >
                      <Image src={image} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                    </div>
                  )}
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  {editId ? 'Update' : 'Add'} Destination
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
