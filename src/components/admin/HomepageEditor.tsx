'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { toursApi, galleryApi, adminApi, getCsrfToken, uploadApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import {
  ImageIcon,
  Star,
  MapPin,
  ChevronDown,
  Save,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  Upload,
  ArrowLeft,
  ArrowRight,
  X as XIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

/* eslint-disable @typescript-eslint/no-explicit-any */

type HeroImageMode = 'category' | 'custom';

function parseStoredHeroImages(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0
        )
      : [];
  } catch {
    return [];
  }
}

export default function HomepageEditor() {
  // Section 1: Hero settings
  const [heroImageMode, setHeroImageMode] = useState<HeroImageMode>('category');
  const [heroCategory, setHeroCategory] = useState('fotolar');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [galleryCategories, setGalleryCategories] = useState<string[]>([]);
  const [heroImages, setHeroImages] = useState<any[]>([]);
  const [customHeroImages, setCustomHeroImages] = useState<string[]>([]);
  const [heroLoading, setHeroLoading] = useState(false);
  const [heroSaving, setHeroSaving] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);
  const [galleryPickerLoading, setGalleryPickerLoading] = useState(false);
  const [galleryLibrary, setGalleryLibrary] = useState<any[]>([]);
  const heroUploadInputRef = useRef<HTMLInputElement>(null);

  // Section 2: Featured tours
  const [tours, setTours] = useState<any[]>([]);
  const [toursLoading, setToursLoading] = useState(false);
  const [togglingTourId, setTogglingTourId] = useState<string | null>(null);

  // Section 3: Featured reviews
  const [featuredReviews, setFeaturedReviews] = useState<any[]>([]);

  // Section 4: Destinations
  const [destinations, setDestinations] = useState<any[]>([]);

  const featuredCount = tours.filter((t) => t.isFeatured).length;

  // Load settings
  const loadSettings = useCallback(async () => {
    try {
      const data = await adminApi.getSettings();
      const s = data.settings || {};
      setHeroImageMode((s.hero_image_mode === 'custom' ? 'custom' : 'category') as HeroImageMode);
      setHeroCategory(s.hero_gallery_category || 'fotolar');
      setHeroTitle(s.hero_title || '');
      setHeroSubtitle(s.hero_subtitle || '');
      setCustomHeroImages(parseStoredHeroImages(s.hero_image_urls));
    } catch {
      // Settings might not exist yet
    }
  }, []);

  // Load gallery categories
  const loadGalleryCategories = useCallback(async () => {
    try {
      const data = await galleryApi.list({ limit: '500' });
      const images: any[] = data.images || [];
      const cats = [...new Set(images.map((img: any) => img.category).filter(Boolean))] as string[];
      setGalleryCategories(cats.length ? cats : ['fotolar']);
    } catch {
      setGalleryCategories(['fotolar']);
    }
  }, []);

  // Load hero images preview
  const loadHeroImages = useCallback(async (category: string) => {
    setHeroLoading(true);
    try {
      const data = await galleryApi.list({ category, limit: '14' });
      setHeroImages(data.images || []);
    } catch {
      setHeroImages([]);
    } finally {
      setHeroLoading(false);
    }
  }, []);

  const loadGalleryLibrary = useCallback(async () => {
    setGalleryPickerLoading(true);
    try {
      const data = await galleryApi.list({ limit: '500' });
      setGalleryLibrary(data.images || []);
    } catch {
      toast('Failed to load media gallery', 'error');
    } finally {
      setGalleryPickerLoading(false);
    }
  }, []);

  // Load tours
  const loadTours = useCallback(async () => {
    setToursLoading(true);
    try {
      const data = await toursApi.list({ status: 'active', limit: '100', fields: 'light' });
      setTours(data.tours || []);
    } catch {
      toast('Failed to load tours', 'error');
    } finally {
      setToursLoading(false);
    }
  }, []);

  // Load featured reviews
  const loadFeaturedReviews = useCallback(async () => {
    try {
      const res = await fetch('/api/reviews?status=approved&featured=true&limit=20', {
        credentials: 'include',
        headers: { 'x-csrf-token': getCsrfToken() || '' },
      });
      const data = await res.json();
      setFeaturedReviews(data.reviews || []);
    } catch {
      setFeaturedReviews([]);
    }
  }, []);

  // Load destinations
  const loadDestinations = useCallback(async () => {
    try {
      const res = await fetch('/api/destinations?limit=16', {
        credentials: 'include',
      });
      const data = await res.json();
      setDestinations(data.destinations || []);
    } catch {
      setDestinations([]);
    }
  }, []);

  useEffect(() => {
    loadSettings();
    loadGalleryCategories();
    loadTours();
    loadFeaturedReviews();
    loadDestinations();
  }, [loadSettings, loadGalleryCategories, loadTours, loadFeaturedReviews, loadDestinations]);

  useEffect(() => {
    if (heroImageMode === 'category' && heroCategory) {
      loadHeroImages(heroCategory);
    }
  }, [heroImageMode, heroCategory, loadHeroImages]);

  // Save hero settings
  const saveHeroSettings = async () => {
    setHeroSaving(true);
    try {
      await adminApi.updateSettings({
        hero_title: heroTitle,
        hero_subtitle: heroSubtitle,
        hero_gallery_category: heroCategory,
        hero_image_mode: heroImageMode,
        hero_image_urls: JSON.stringify(customHeroImages),
      });
      toast('Hero settings saved', 'success');
    } catch {
      toast('Failed to save settings', 'error');
    } finally {
      setHeroSaving(false);
    }
  };

  const openGalleryPicker = async () => {
    setGalleryPickerOpen(true);
    if (galleryLibrary.length === 0) {
      await loadGalleryLibrary();
    }
  };

  const addCustomHeroImage = (url: string) => {
    setHeroImageMode('custom');
    setCustomHeroImages((prev) => {
      if (prev.includes(url)) return prev;
      return [...prev, url];
    });
  };

  const removeCustomHeroImage = (url: string) => {
    setCustomHeroImages((prev) => prev.filter((imageUrl) => imageUrl !== url));
  };

  const moveCustomHeroImage = (index: number, direction: -1 | 1) => {
    setCustomHeroImages((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      return next;
    });
  };

  const uploadCustomHeroImages = async (files: File[]) => {
    if (!files.length) return;
    setHeroImageMode('custom');
    setHeroUploading(true);
    let uploadedCount = 0;
    try {
      for (const file of files) {
        let uploadedFile: { url: string; filename: string } | null = null;
        try {
          uploadedFile = await uploadApi.upload(file);
          await galleryApi.create({
            url: uploadedFile.url,
            alt: file.name,
            category: 'hero',
          });
          addCustomHeroImage(uploadedFile.url);
          uploadedCount++;
        } catch (err: any) {
          if (uploadedFile?.filename) {
            try {
              await uploadApi.delete(uploadedFile.filename);
            } catch {
              // Best-effort cleanup if creating the gallery record fails.
            }
          }
          toast(err?.message || `Failed to upload ${file.name}`, 'error');
        }
      }

      if (uploadedCount > 0) {
        setGalleryCategories((prev) => (prev.includes('hero') ? prev : [...prev, 'hero']));
        await loadGalleryLibrary();
        toast(`${uploadedCount} hero image(s) added`, 'success');
      }
    } finally {
      setHeroUploading(false);
    }
  };

  // Toggle tour featured
  const toggleFeatured = async (tourId: string, currentValue: boolean) => {
    if (!currentValue && featuredCount >= 8) {
      toast('Maximum 8 featured tours allowed', 'warning');
      return;
    }
    setTogglingTourId(tourId);
    try {
      await toursApi.update(tourId, { isFeatured: !currentValue });
      setTours((prev) =>
        prev.map((t) => (t.id === tourId ? { ...t, isFeatured: !currentValue } : t))
      );
      toast(currentValue ? 'Tour removed from homepage' : 'Tour featured on homepage', 'success');
    } catch {
      toast('Failed to update tour', 'error');
    } finally {
      setTogglingTourId(null);
    }
  };

  const sectionStyle: React.CSSProperties = {
    marginBottom: '2rem',
  };

  const cardStyle: React.CSSProperties = {
    background: '#fff',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    padding: '1.5rem',
  };

  const sectionTitleStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#1e293b',
    marginBottom: '1rem',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#475569',
    marginBottom: '0.35rem',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.6rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    fontSize: '0.9rem',
    outline: 'none',
    transition: 'border-color 0.15s',
  };

  const selectStyle: React.CSSProperties = {
    ...inputStyle,
    appearance: 'none' as const,
    backgroundImage: 'none',
    cursor: 'pointer',
  };

  const badgeStyle = (active: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.6rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: 600,
    background: active ? '#dcfce7' : '#f1f5f9',
    color: active ? '#16a34a' : '#64748b',
  });

  return (
    <section>
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Homepage Content Editor</h2>
      </div>

      {/* Section 1 — Hero Slider */}
      <div style={sectionStyle}>
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.25rem',
            }}
          >
            <div style={sectionTitleStyle}>
              <ImageIcon size={20} style={{ color: 'var(--primary)' }} />
              Hero Slider
            </div>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.2rem 0.65rem',
                borderRadius: 999,
                background: heroImageMode === 'custom' ? '#e0f2fe' : '#f1f5f9',
                color: heroImageMode === 'custom' ? '#0369a1' : '#64748b',
              }}
            >
              {heroImageMode === 'custom'
                ? `${customHeroImages.length} custom image${customHeroImages.length !== 1 ? 's' : ''}`
                : 'Gallery category'}
            </span>
          </div>

          {/* Mode toggle — two radio cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              marginBottom: '1.5rem',
            }}
          >
            {(
              [
                {
                  value: 'category',
                  label: 'Auto — Gallery Category',
                  desc: 'Slider pulls from a gallery category automatically',
                },
                {
                  value: 'custom',
                  label: 'Custom Hero Images',
                  desc: 'You choose exactly which images appear in the slider',
                },
              ] as { value: HeroImageMode; label: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setHeroImageMode(opt.value)}
                style={{
                  textAlign: 'left',
                  padding: '1rem 1.1rem',
                  borderRadius: 12,
                  border:
                    heroImageMode === opt.value
                      ? '2px solid var(--primary)'
                      : '1.5px solid #e2e8f0',
                  background: heroImageMode === opt.value ? 'rgba(89,69,174,0.04)' : '#fff',
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.25rem',
                  }}
                >
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      flexShrink: 0,
                      border:
                        heroImageMode === opt.value
                          ? '5px solid var(--primary)'
                          : '2px solid #cbd5e1',
                      background: '#fff',
                      display: 'inline-block',
                    }}
                  />
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      color: heroImageMode === opt.value ? 'var(--primary)' : '#1e293b',
                    }}
                  >
                    {opt.label}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', paddingLeft: '1.5rem' }}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>

          {/* Category mode */}
          {heroImageMode === 'category' && (
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={labelStyle}>Gallery Category</label>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}
              >
                <div style={{ position: 'relative', minWidth: 200 }}>
                  <select
                    style={selectStyle}
                    value={heroCategory}
                    onChange={(e) => setHeroCategory(e.target.value)}
                  >
                    {galleryCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                      color: '#94a3b8',
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {heroLoading
                    ? 'Loading…'
                    : `${heroImages.length} image${heroImages.length !== 1 ? 's' : ''} will appear in the slider`}
                </span>
              </div>

              {/* Category preview strip */}
              {heroImages.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    overflowX: 'auto',
                    paddingTop: '0.75rem',
                    paddingBottom: '0.25rem',
                  }}
                >
                  {heroImages.map((img: any, idx: number) => (
                    <div
                      key={img.id || `${img.url}-${idx}`}
                      style={{
                        flexShrink: 0,
                        width: 90,
                        height: 68,
                        borderRadius: 8,
                        overflow: 'hidden',
                        border: '1px solid #e2e8f0',
                        position: 'relative',
                      }}
                    >
                      <Image
                        src={img.url}
                        alt={img.alt || `Hero ${idx + 1}`}
                        fill
                        sizes="90px"
                        style={{ objectFit: 'cover' }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Custom mode */}
          {heroImageMode === 'custom' && (
            <div style={{ marginBottom: '1.25rem' }}>
              {/* Action buttons */}
              <div
                style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}
              >
                <Button
                  type="button"
                  onClick={() => heroUploadInputRef.current?.click()}
                  disabled={heroUploading}
                >
                  <Upload size={15} />
                  {heroUploading ? 'Uploading…' : 'Upload New Images'}
                </Button>
                <Button type="button" variant="outline" onClick={openGalleryPicker}>
                  <ImageIcon size={15} />
                  Pick from Media Gallery
                </Button>
              </div>

              <input
                ref={heroUploadInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  await uploadCustomHeroImages(files);
                  e.target.value = '';
                }}
              />

              {/* Image grid */}
              {customHeroImages.length > 0 ? (
                <>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.65rem' }}>
                    {customHeroImages.length} image{customHeroImages.length !== 1 ? 's' : ''} in
                    slider — use arrows to reorder, × to remove
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))',
                      gap: '0.75rem',
                    }}
                  >
                    {customHeroImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        style={{
                          borderRadius: 12,
                          overflow: 'hidden',
                          border: '1px solid #e2e8f0',
                          background: '#f8fafc',
                          position: 'relative',
                          aspectRatio: '16/10',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        }}
                      >
                        <Image
                          src={url}
                          alt={`Hero image ${idx + 1}`}
                          fill
                          sizes="160px"
                          style={{ objectFit: 'cover' }}
                        />

                        {/* Overlay controls */}
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background:
                              'linear-gradient(180deg, rgba(15,23,42,0.5) 0%, rgba(15,23,42,0) 45%)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            padding: '0.4rem',
                          }}
                        >
                          {/* Top row: number + remove */}
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span
                              style={{
                                background: 'rgba(15,23,42,0.7)',
                                color: '#fff',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                borderRadius: 6,
                                padding: '1px 6px',
                                lineHeight: 1.6,
                              }}
                            >
                              {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeCustomHeroImage(url)}
                              style={{
                                width: 26,
                                height: 26,
                                border: 'none',
                                borderRadius: '50%',
                                background: 'rgba(239,68,68,0.9)',
                                color: '#fff',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                              title="Remove from hero"
                            >
                              <XIcon size={13} />
                            </button>
                          </div>

                          {/* Bottom row: reorder arrows */}
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.3rem' }}>
                            <button
                              type="button"
                              onClick={() => moveCustomHeroImage(idx, -1)}
                              disabled={idx === 0}
                              style={{
                                width: 28,
                                height: 28,
                                border: 'none',
                                borderRadius: 8,
                                background:
                                  idx === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.9)',
                                cursor: idx === 0 ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                opacity: idx === 0 ? 0.4 : 1,
                                color: '#334155',
                              }}
                              title="Move left"
                            >
                              <ArrowLeft size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveCustomHeroImage(idx, 1)}
                              disabled={idx === customHeroImages.length - 1}
                              style={{
                                width: 28,
                                height: 28,
                                border: 'none',
                                borderRadius: 8,
                                background:
                                  idx === customHeroImages.length - 1
                                    ? 'rgba(255,255,255,0.35)'
                                    : 'rgba(255,255,255,0.9)',
                                cursor:
                                  idx === customHeroImages.length - 1 ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                opacity: idx === customHeroImages.length - 1 ? 0.4 : 1,
                                color: '#334155',
                              }}
                              title="Move right"
                            >
                              <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Add more tile */}
                    <button
                      type="button"
                      onClick={() => heroUploadInputRef.current?.click()}
                      disabled={heroUploading}
                      style={{
                        borderRadius: 12,
                        border: '2px dashed #cbd5e1',
                        background: '#f8fafc',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        aspectRatio: '16/10',
                        color: '#94a3b8',
                        transition: 'all 0.18s',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                      }}
                    >
                      <Upload size={20} />
                      Add more
                    </button>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    padding: '2.5rem 1.5rem',
                    border: '2px dashed #cbd5e1',
                    borderRadius: 12,
                    background: '#f8fafc',
                    textAlign: 'center',
                    color: '#94a3b8',
                  }}
                >
                  <ImageIcon size={36} style={{ marginBottom: '0.6rem', opacity: 0.4 }} />
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: '0.95rem',
                      marginBottom: '0.35rem',
                      color: '#64748b',
                    }}
                  >
                    No hero images yet
                  </div>
                  <div style={{ fontSize: '0.82rem' }}>
                    Upload images or pick from your media gallery above
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Hero text + save */}
          <div
            style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1.25rem', marginTop: '0.5rem' }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <label style={labelStyle}>Hero Title</label>
                <input
                  style={inputStyle}
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  placeholder="e.g. Discover Istanbul"
                />
              </div>
              <div>
                <label style={labelStyle}>Hero Subtitle</label>
                <input
                  style={inputStyle}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  placeholder="e.g. Unforgettable experiences await"
                />
              </div>
            </div>

            <Button onClick={saveHeroSettings} disabled={heroSaving}>
              <Save size={16} />
              {heroSaving ? 'Saving…' : 'Save Hero Settings'}
            </Button>
          </div>
        </div>
      </div>

      {/* Section 2 — Featured Tours (Best Sellers) */}
      <div style={sectionStyle}>
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div style={sectionTitleStyle}>
              <Star size={20} style={{ color: '#d97706' }} />
              Featured Tours (Best Sellers)
            </div>
            <div style={badgeStyle(featuredCount > 0)}>{featuredCount} of 8 slots used</div>
          </div>

          {toursLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              Loading tours...
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th
                      style={{
                        textAlign: 'left',
                        padding: '0.75rem',
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Tour
                    </th>
                    <th
                      style={{
                        textAlign: 'left',
                        padding: '0.75rem',
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Rating
                    </th>
                    <th
                      style={{
                        textAlign: 'left',
                        padding: '0.75rem',
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Category
                    </th>
                    <th
                      style={{
                        textAlign: 'center',
                        padding: '0.75rem',
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Featured
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tours.map((tour) => (
                    <tr key={tour.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {tour.mainImage ? (
                            <div
                              style={{
                                width: 48,
                                height: 48,
                                borderRadius: '8px',
                                overflow: 'hidden',
                                flexShrink: 0,
                                position: 'relative',
                              }}
                            >
                              <Image
                                src={tour.mainImage}
                                alt={tour.title}
                                fill
                                sizes="48px"
                                style={{ objectFit: 'cover' }}
                              />
                            </div>
                          ) : (
                            <div
                              style={{
                                width: 48,
                                height: 48,
                                borderRadius: '8px',
                                background: '#f1f5f9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <ImageIcon size={20} style={{ color: '#94a3b8' }} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' }}>
                              {tour.title}
                            </div>
                            {tour.slug && (
                              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                /{tour.slug}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Star size={14} fill="#f59e0b" stroke="#f59e0b" />
                          <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                            {Number(tour.rating || 0).toFixed(1)}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                            ({tour.reviewCount || 0})
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                          {tour.category?.name || '-'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <button
                          onClick={() => toggleFeatured(tour.id, !!tour.isFeatured)}
                          disabled={togglingTourId === tour.id}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: togglingTourId === tour.id ? 'wait' : 'pointer',
                            padding: '0.25rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            opacity: togglingTourId === tour.id ? 0.5 : 1,
                          }}
                          title={tour.isFeatured ? 'Remove from homepage' : 'Feature on homepage'}
                        >
                          {tour.isFeatured ? (
                            <ToggleRight size={28} style={{ color: '#16a34a' }} />
                          ) : (
                            <ToggleLeft size={28} style={{ color: '#cbd5e1' }} />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {tours.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}
                      >
                        No active tours found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Section 3 — Featured Reviews */}
      <div style={sectionStyle}>
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div style={sectionTitleStyle}>
              <Star size={20} style={{ color: 'var(--primary)' }} />
              Featured Reviews
            </div>
            <Link
              href="/admin/reviews"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                color: 'var(--primary)',
                textDecoration: 'none',
              }}
            >
              Manage in Reviews <ExternalLink size={14} />
            </Link>
          </div>

          {featuredReviews.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
              <p>
                No featured reviews yet. Use the star button in the Reviews screen to feature
                reviews.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '1rem',
              }}
            >
              {featuredReviews.slice(0, 6).map((review: any) => (
                <div
                  key={review.id}
                  style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    background: '#fafbfc',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={12}
                          fill={
                            s <= Math.round(review.overallRating || review.rating || 0)
                              ? '#f59e0b'
                              : 'none'
                          }
                          stroke="#f59e0b"
                        />
                      ))}
                    </div>
                    {review.verified && <span style={badgeStyle(true)}>Verified</span>}
                  </div>
                  <div
                    style={{
                      fontSize: '0.85rem',
                      color: '#334155',
                      lineHeight: 1.5,
                      marginBottom: '0.5rem',
                    }}
                  >
                    {(review.content || review.comment || '').slice(0, 100)}
                    {(review.content || review.comment || '').length > 100 ? '...' : ''}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {review.user?.name || review.userName || 'Anonymous'} &mdash;{' '}
                    {review.tour?.title || ''}
                  </div>
                </div>
              ))}
            </div>
          )}

          {featuredReviews.length > 0 && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: '#64748b' }}>
              Showing {Math.min(6, featuredReviews.length)} of {featuredReviews.length} featured
              review{featuredReviews.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Section 4 — Destinations */}
      <div style={sectionStyle}>
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div style={sectionTitleStyle}>
              <MapPin size={20} style={{ color: 'var(--primary)' }} />
              Destinations
            </div>
            <Link
              href="/admin/destinations"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                color: 'var(--primary)',
                textDecoration: 'none',
              }}
            >
              Manage in Destinations <ExternalLink size={14} />
            </Link>
          </div>

          {destinations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
              <p>No destinations configured yet.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                overflowX: 'auto',
                paddingBottom: '0.5rem',
              }}
            >
              {destinations.map((dest: any) => (
                <div
                  key={dest.id}
                  style={{
                    flexShrink: 0,
                    width: 130,
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 130,
                      height: 85,
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: '1px solid #e2e8f0',
                      marginBottom: '0.4rem',
                      position: 'relative',
                      background: '#f1f5f9',
                    }}
                  >
                    {dest.image ? (
                      <Image
                        src={dest.image}
                        alt={dest.name}
                        fill
                        sizes="130px"
                        style={{ objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: '100%',
                        }}
                      >
                        <MapPin size={20} style={{ color: '#94a3b8' }} />
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#334155' }}>
                    {dest.name}
                  </div>
                </div>
              ))}
            </div>
          )}

          {destinations.length > 0 && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: '#64748b' }}>
              {destinations.length} destination{destinations.length !== 1 ? 's' : ''} configured
            </div>
          )}
        </div>
      </div>

      {/* Hero media picker modal */}
      {galleryPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setGalleryPickerOpen(false)}
        >
          <div
            className="flex w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">Select Hero Images</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setGalleryPickerOpen(false)}
                aria-label="Close media gallery picker"
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="overflow-y-auto px-6 py-4">
              {galleryPickerLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                  Loading media gallery...
                </div>
              ) : galleryLibrary.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                  <ImageIcon size={36} style={{ opacity: 0.25, marginBottom: '0.75rem' }} />
                  <p>No media images found. Upload images in Media Gallery first.</p>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '0.75rem', fontSize: '0.85rem', color: '#64748b' }}>
                    Click an image to add it. Click again to remove it.
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                      gap: '0.9rem',
                    }}
                  >
                    {galleryLibrary
                      .filter(
                        (img: any) => typeof img.url === 'string' && img.url.trim().length > 0
                      )
                      .map((img: any) => {
                        const selected = customHeroImages.includes(img.url);
                        return (
                          <button
                            type="button"
                            key={img.id || img.url}
                            onClick={() => {
                              if (selected) {
                                removeCustomHeroImage(img.url);
                              } else {
                                addCustomHeroImage(img.url);
                              }
                            }}
                            style={{
                              border: selected ? '2px solid var(--primary)' : '1px solid #e2e8f0',
                              borderRadius: 12,
                              overflow: 'hidden',
                              cursor: 'pointer',
                              background: '#fff',
                              padding: 0,
                              textAlign: 'left',
                            }}
                          >
                            <div
                              style={{
                                position: 'relative',
                                width: '100%',
                                aspectRatio: '1 / 1',
                                background: '#f8fafc',
                              }}
                            >
                              <Image
                                src={img.url}
                                alt={img.alt || 'Gallery image'}
                                fill
                                sizes="140px"
                                style={{ objectFit: 'cover' }}
                              />
                            </div>
                            <div
                              style={{
                                padding: '0.45rem 0.55rem',
                                fontSize: '0.75rem',
                                color: selected ? 'var(--primary)' : '#64748b',
                                fontWeight: selected ? 700 : 500,
                              }}
                            >
                              {selected ? 'Selected' : img.category || 'Uncategorized'}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
