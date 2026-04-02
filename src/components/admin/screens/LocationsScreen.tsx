'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Edit3, Trash2, ImageIcon, X as XIcon } from 'lucide-react';
import { locationsApi, galleryApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface LocationsScreenProps {
  locations: any[];
  onReload: () => void;
  askConfirm: (title: string, msg: string, fn: () => void) => void;
}

export default function LocationsScreen({ locations, onReload, askConfirm }: LocationsScreenProps) {
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [gallery, setGallery] = useState<any[]>([]);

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
    } catch (err: any) {
      toast(err.message || 'Failed to save location', 'error');
    }
  };

  const startEdit = (loc: any) => {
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
      <div className="screen-header row">
        <div>
          <h1>Manage Locations</h1>
          <p>Add and manage locations available for tours and blog posts.</p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 300px',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        <div className="data-card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Image</th>
                  <th>Location Name</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc: any) => (
                  <tr key={loc.id}>
                    <td style={{ color: '#94a3b8' }}>#{loc.id}</td>
                    <td>
                      {loc.image ? (
                        <Image
                          src={loc.image}
                          alt={loc.name}
                          width={40}
                          height={40}
                          style={{ borderRadius: 8, objectFit: 'cover' }}
                          unoptimized
                        />
                      ) : (
                        <div
                          style={{ width: 40, height: 40, borderRadius: 8, background: '#e2e8f0' }}
                        />
                      )}
                    </td>
                    <td>
                      <strong>{loc.name}</strong>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon" onClick={() => startEdit(loc)}>
                          <Edit3 size={16} />
                        </button>
                        <button
                          className="btn-icon delete"
                          onClick={() => deleteLocation(loc.id, loc.name)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {locations.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center' }}>
                      No locations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sticky sidebar form */}
        <div className="data-card" style={{ background: '#f8fafc', position: 'sticky', top: 100 }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>
            {editId ? 'Edit Location' : 'Add New Location'}
          </h3>
          <div style={{ marginBottom: '1.5rem' }}>
            <label
              style={{
                display: 'block',
                marginBottom: '0.5rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#64748b',
              }}
            >
              Location Name
            </label>
            <input
              type="text"
              style={{
                width: '100%',
                padding: '0.8rem 1rem',
                borderRadius: 12,
                border: '1px solid #eef2f6',
                outline: 'none',
                boxSizing: 'border-box',
              }}
              placeholder="e.g. Istanbul"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <label
              style={{
                display: 'block',
                marginBottom: '0.5rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#64748b',
              }}
            >
              Location Image
            </label>
            {image ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16/9',
                  borderRadius: 12,
                  overflow: 'hidden',
                  marginBottom: '0.5rem',
                }}
              >
                <Image src={image} alt="Selected" fill style={{ objectFit: 'cover' }} unoptimized />
                <button
                  onClick={() => setImage('')}
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    background: 'rgba(0,0,0,0.5)',
                    border: 'none',
                    color: 'white',
                    borderRadius: '50%',
                    width: 28,
                    height: 28,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <XIcon size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={openGallery}
                style={{
                  width: '100%',
                  aspectRatio: '16/9',
                  borderRadius: 12,
                  border: '2px dashed #cbd5e1',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  cursor: 'pointer',
                }}
              >
                <ImageIcon size={24} style={{ marginBottom: 8 }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Select from Gallery</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={save}
              style={{
                flex: 1,
                padding: '0.8rem',
                background: 'var(--primary)',
                color: 'white',
                border: 'none',
                borderRadius: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {editId ? 'Update' : 'Add Location'}
            </button>
            {editId && (
              <button
                onClick={cancelEdit}
                style={{
                  padding: '0.8rem',
                  background: 'white',
                  color: '#64748b',
                  border: '1px solid #eef2f6',
                  borderRadius: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Picker Modal */}
      {galleryOpen && (
        <div className="modal-overlay" onClick={() => setGalleryOpen(false)}>
          <div
            className="modal-box wide"
            onClick={(e) => e.stopPropagation()}
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <div className="modal-header">
              <h2>Select Image</h2>
              <button className="btn-icon" onClick={() => setGalleryOpen(false)}>
                <XIcon size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              {gallery.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                  <ImageIcon size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                  <p>No images in gallery.</p>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  {gallery.map((img: any) => (
                    <div
                      key={img.id}
                      onClick={() => {
                        setImage(img.url);
                        setGalleryOpen(false);
                      }}
                      style={{
                        position: 'relative',
                        aspectRatio: '1',
                        borderRadius: 12,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        border: '2px solid transparent',
                        transition: 'border-color 0.2s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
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
