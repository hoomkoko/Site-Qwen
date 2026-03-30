'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { galleryApi, uploadApi, getCsrfToken } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { Upload, Trash2, Edit2, ChevronLeft, Map, Compass, Building, Car, FileText, Image as ImageIcon } from 'lucide-react';
import './page.css';

export default function AdminGallery() {
  const router = useRouter();
  const { user, isAdmin, loading } = useAuth();
  
  const [images, setImages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Modal Edit State
  const [editingImage, setEditingImage] = useState<any | null>(null);
  
  // Filter State
  const [activeFilter, setActiveFilter] = useState('All');
  
  // Author State (B24)
  const [defaultAuthor, setDefaultAuthor] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user || (!isAdmin && user.role !== 'editor')) {
      router.push('/');
      return;
    }
    loadGallery();
  }, [user, isAdmin, loading, router]);

  const loadGallery = async () => {
    try {
      const res = await galleryApi.list({ limit: '1000' });
      const data = res.images || res || [];
      setImages([...data].sort((a: any, b: any) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()));
    } catch { setImages([]); }
    setIsLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast('File size must be less than 10MB', 'error');
      return;
    }

    let uploadedUrl: string | null = null;
    try {
      toast('Uploading...', 'info');
      const { url } = await uploadApi.upload(file);
      uploadedUrl = url;
      const newImg = await galleryApi.create({
        url,
        alt: file.name.replace(/\.[^.]+$/, ''),
        category: activeFilter !== 'All' ? activeFilter : 'General',
        author: defaultAuthor || undefined,
      });
      setImages((prev) => [newImg, ...prev]);
      toast('Image uploaded successfully', 'success');
    } catch (err: unknown) {
      // If DB record creation failed but file was uploaded, clean up the orphan
      if (uploadedUrl) {
        const filename = uploadedUrl.split('/').pop();
        if (filename) {
          const csrfToken = getCsrfToken();
          await fetch(`/api/upload/${encodeURIComponent(filename)}`, {
            method: 'DELETE',
            headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
          })
            .catch(() => { /* best-effort cleanup */ });
        }
      }
      toast('Failed to upload image', 'error');
    }
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Are you sure you want to delete this image? It will no longer be available in the gallery.')) {
      try {
        await galleryApi.delete(id);
        loadGallery();
        toast('Image deleted', 'success');
      } catch { toast('Failed to delete image', 'error'); }
    }
  };

  const openEditModal = (img: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingImage({ ...img });
  };

  const saveEdit = async () => {
    if (!editingImage) return;
    try {
      await galleryApi.update(editingImage.id, {
        alt: editingImage.alt,
        category: editingImage.category,
        author: editingImage.author || null,
      });
      setEditingImage(null);
      loadGallery();
      toast('Image metadata updated', 'success');
    } catch { toast('Failed to update image', 'error'); }
  };

  if (isLoading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading Gallery...</div>;

  return (
    <div className="gallery-wrapper">
      {/* Header */}
      <header className="gallery-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => router.push('/admin')}>
            <ChevronLeft size={20} />
          </button>
          <h1>Gallery Management</h1>
        </div>
      </header>

      {/* Main Layout */}
      <div className="gallery-layout">
        <aside className="gallery-sidebar">
          <div className="nav-group">
            <span className="nav-group-title">Menu</span>
            <button 
              className={`nav-btn ${activeFilter === 'All' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('All')}
            >
              <ImageIcon size={18} /> All Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Locations' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Locations')}
            >
              <Map size={18} /> Locations Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Tours' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Tours')}
            >
              <Compass size={18} /> Tours Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Combo Tours' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Combo Tours')}
            >
              <Compass size={18} /> Combo Tours Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Activities' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Activities')}
            >
              <Map size={18} /> Activities Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Hotels' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Hotels')}
            >
              <Building size={18} /> Hotels Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Rental Cars' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Rental Cars')}
            >
              <Car size={18} /> Rental Cars Gallery
            </button>
            <button 
              className={`nav-btn ${activeFilter === 'Blog' ? 'active' : ''}`} 
              onClick={() => setActiveFilter('Blog')}
            >
              <FileText size={18} /> Blog Posts Gallery
            </button>
          </div>
        </aside>

        <main className="gallery-main">
          {/* Upload Zone */}
          <div className="section-card" style={{ marginBottom: '2rem' }}>
            <h2>Upload Media</h2>
            <p className="desc">Add new images to your central gallery. They will be available across all tours and activities.</p>
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label>Photographer / Author</label>
              <input
                placeholder="e.g. John Doe Photography"
                value={defaultAuthor}
                onChange={e => setDefaultAuthor(e.target.value)}
                style={{ maxWidth: 320 }}
              />
            </div>
            <input type="file" accept="image/*" onChange={handleFileUpload} ref={fileInputRef} hidden />
            <div className="upload-zone" onClick={() => fileInputRef.current?.click()}>
              <div className="icon-box">
                <Upload size={28} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontWeight: 600, color: '#334155', display: 'block', fontSize: '1.1rem' }}>Click to Browse Files</span>
                <span style={{ fontSize: '0.85rem' }}>JPEG, PNG, WEBP (Max 5MB)</span>
              </div>
            </div>
          </div>

          {/* Gallery Grid */}
          <div className="section-card">
            <h2>Media Library ({images.filter(img => activeFilter === 'All' || img.category === activeFilter).length})</h2>
            <p className="desc">Manage your existing uploads for <strong>{activeFilter}</strong>.</p>
            
            {images.filter(img => activeFilter === 'All' || img.category === activeFilter).length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                <ImageIcon size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                <p>No images found {activeFilter !== 'All' ? `for ${activeFilter}` : 'yet'}.</p>
              </div>
            ) : (
              <div className="photos-grid">
                {images.filter(img => activeFilter === 'All' || img.category === activeFilter).map(img => (
                  <div key={img.id} className="photo-card">
                    <img src={img.url} alt={img.alt} className="photo-img" />
                    <div className="photo-info">
                      <div className="photo-title" title={img.alt}>{img.alt || 'Untitled Image'}</div>
                      <div className="photo-meta">
                        <span><strong>Category:</strong> {img.category || 'General'}</span>
                        {img.author && <span><strong>Author:</strong> {img.author}</span>}
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '4px' }}>
                          {new Date(img.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="photo-actions">
                        <button className="btn-sm" onClick={(e) => openEditModal(img, e)}><Edit2 size={14} /> Edit</button>
                        <button className="btn-sm delete" onClick={(e) => handleDelete(img.id, e)}><Trash2 size={14} /> Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Edit Modal */}
      {editingImage && (
        <div className="modal-overlay" onClick={() => setEditingImage(null)}>
          <div className="edit-modal" onClick={e => e.stopPropagation()}>
            <div className="em-header">
              <h3>Edit Image Details</h3>
            </div>
            <div className="em-body">
              <div className="form-field">
                <label>Alt Text / Description</label>
                <input 
                  value={editingImage.alt || ''} 
                  onChange={e => setEditingImage({ ...editingImage, alt: e.target.value })} 
                />
              </div>
              <div className="form-field">
                <label>Author / Photographer</label>
                <input 
                  value={editingImage.author || ''} 
                  onChange={e => setEditingImage({ ...editingImage, author: e.target.value })} 
                  placeholder="e.g. John Doe Photography"
                />
              </div>
              <div className="form-field">
                <label>Category Tag (e.g., Tours, Activities)</label>
                <select 
                  value={editingImage.category || 'General'} 
                  onChange={e => setEditingImage({ ...editingImage, category: e.target.value })}
                >
                  <option value="General">General</option>
                  <option value="Locations">Locations</option>
                  <option value="Tours">Tours</option>
                  <option value="Combo Tours">Combo Tours</option>
                  <option value="Activities">Activities</option>
                  <option value="Hotels">Hotels</option>
                  <option value="Rental Cars">Rental Cars</option>
                  <option value="Blog">Blog</option>
                </select>
              </div>
            </div>
            <div className="em-footer">
              <button className="btn-sm" style={{ padding: '0.7rem 1.2rem' }} onClick={() => setEditingImage(null)}>Cancel</button>
              <button className="btn-sm primary" style={{ padding: '0.7rem 1.2rem' }} onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
