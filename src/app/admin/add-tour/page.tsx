'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { State } from '@/lib/state';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import {
  ArrowLeft, Save, Copy, Eye, Plus, Trash2, X as XIcon,
  Upload, GripVertical, MapPin, ChevronRight, Image as ImageIcon,
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface VariantData {
  title: string; refCode: string; description: string;
  boat: string; maxCapacity: number; minCapacity: number;
  languages: string[]; isPrivate: boolean; skipTheLine: boolean;
  wheelchair: boolean; accessibilityNotes: string; status: string;
  arrivalMethod: string; meetingName: string; meetingAddr: string;
  meetingLat: string; meetingLng: string; meetingPlaceId: string;
  meetingDesc: string; arriveEarly: boolean; arriveEarlyMins: number;
  pickupEnabled: boolean; pickupNotes: string; dropoffOption: string;
  scamWarning: boolean; checkInRequired: boolean;
  pricingModel: string; categories: any[];
  cutoffValue: number; cutoffUnit: string; cutoffRule: string;
  rescheduleAllowed: boolean; showDeadline: boolean;
  displayPrice: number;
}

interface ProductState {
  id: number | null; status: string; title: string; refCode: string;
  category: string; basePrice: number; duration: string;
  shortDesc: string; fullDesc: string; videoUrl: string;
  mainImage: string; gallery: string[];
  locations: string[];
  highlights: string[]; inclusions: string[]; exclusions: string[];
  rules: { notSuitable: string[]; petPolicy: string; refundPolicy: string; knowBefore: string };
  variants: VariantData[];
  itinerary: { title: string; type: string; description: string; duration: string; lat: number; lng: number }[];
  logistics: { transport: string; guide: string; guideLangs: string };
  business: { commAmir: string; commAziz: string; viatorId: string; gygId: string; seasonMode: string };
}

const defaultVariant = (): VariantData => ({
  title: '', refCode: '', description: '', boat: '', maxCapacity: 20, minCapacity: 1,
  languages: ['en'], isPrivate: false, skipTheLine: false, wheelchair: false,
  accessibilityNotes: '', status: 'active',
  arrivalMethod: 'self', meetingName: '', meetingAddr: '', meetingLat: '', meetingLng: '',
  meetingPlaceId: '', meetingDesc: '', arriveEarly: false, arriveEarlyMins: 15,
  pickupEnabled: false, pickupNotes: '', dropoffOption: 'same', scamWarning: false, checkInRequired: false,
  pricingModel: 'per_person', categories: [{ label: 'Adult', minAge: 18, maxAge: 99, price: 0 }],
  cutoffValue: 24, cutoffUnit: 'hours', cutoffRule: 'before_start',
  rescheduleAllowed: true, showDeadline: true, displayPrice: 0,
});

const defaultState = (): ProductState => ({
  id: null, status: 'active', title: '', refCode: '', category: 'yacht',
  basePrice: 0, duration: '2h', shortDesc: '', fullDesc: '', videoUrl: '',
  mainImage: '', gallery: [],
  locations: [], highlights: [''], inclusions: [''], exclusions: [''],
  rules: { notSuitable: [], petPolicy: 'Not Allowed', refundPolicy: 'Free Cancellation up to 24h', knowBefore: '' },
  variants: [],
  itinerary: [],
  logistics: { transport: 'Boat', guide: 'Live Guide', guideLangs: 'English, Turkish' },
  business: { commAmir: '', commAziz: '', viatorId: '', gygId: '', seasonMode: 'year-round' },
});

const categories = [
  { value: 'yacht', label: 'Yacht Cruise' },
  { value: 'city', label: 'City Tour' },
  { value: 'cultural', label: 'Cultural Experience' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'food', label: 'Food & Drink' },
  { value: 'private', label: 'Private Tour' },
];

const sectionGroups = [
  { title: 'Core Content', items: ['basic', 'description', 'media'] },
  { title: 'Listing Details', items: ['locations', 'highlights', 'rules'] },
  { title: 'Engine & Variants', items: ['variants', 'itinerary'] },
  { title: 'Advanced', items: ['logistics', 'business'] },
];

const sectionLabels: Record<string, string> = {
  basic: 'Basic Info', description: 'Description', media: 'Media & Gallery',
  locations: 'Locations', highlights: 'Highlights & Lists', rules: 'Rules & Policies',
  variants: 'Variants / Options', itinerary: 'Route & Itinerary',
  logistics: 'Logistics', business: 'Business Settings',
};

export default function AddTourPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin } = useAuth();
  const [product, setProduct] = useState<ProductState>(defaultState());
  const [activeSection, setActiveSection] = useState('basic');
  const [variantModal, setVariantModal] = useState<number | null>(null);
  const [variantTab, setVariantTab] = useState('setup');
  const [variantDraft, setVariantDraft] = useState<VariantData>(defaultVariant());
  const [pricingStep, setPricingStep] = useState(0);
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !isAdmin) { router.push('/'); return; }
    const editId = params.get('id');
    if (editId) {
      const tours = State.getTours();
      const found = tours.find((t: any) => String(t.id) === editId);
      if (found) {
        setProduct({
          ...defaultState(),
          id: found.id,
          title: found.title || '',
          refCode: found.refCode || '',
          category: found.category || 'yacht',
          basePrice: found.price || found.basePrice || 0,
          duration: found.duration || '2h',
          shortDesc: found.shortDesc || found.subtitle || '',
          fullDesc: found.fullDesc || found.description || '',
          videoUrl: found.videoUrl || '',
          mainImage: found.image || found.mainImage || '',
          gallery: found.gallery || [],
          locations: found.locations || (found.location ? [found.location] : []),
          highlights: found.highlights?.length ? found.highlights : [''],
          inclusions: found.inclusions?.length ? found.inclusions : [''],
          exclusions: found.exclusions?.length ? found.exclusions : [''],
          rules: { ...defaultState().rules, ...(found.rules || {}) },
          variants: found.variants || [],
          itinerary: found.itinerary || [],
          logistics: { ...defaultState().logistics, ...(found.logistics || {}) },
          business: { ...defaultState().business, ...(found.business || {}) },
          status: found.status || 'active',
        });
      }
    }
  }, [user, isAdmin, router, params]);

  // Init leaflet map
  useEffect(() => {
    if (activeSection !== 'itinerary' || !mapContainerRef.current || mapRef.current) return;
    import('leaflet').then((L) => {
      const map = L.map(mapContainerRef.current!, { scrollWheelZoom: true }).setView([41.0337, 28.9921], 12);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OSM &copy; CARTO',
      }).addTo(map);
      map.on('click', (e: any) => {
        setProduct(prev => ({
          ...prev,
          itinerary: [...prev.itinerary, {
            title: `Stop ${prev.itinerary.length + 1}`,
            type: 'Sightseeing',
            description: '',
            duration: '15 min',
            lat: e.latlng.lat,
            lng: e.latlng.lng,
          }],
        }));
      });
      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    });
  }, [activeSection]);

  const update = useCallback((path: string, value: any) => {
    setProduct(prev => {
      const copy = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let target = copy;
      for (let i = 0; i < keys.length - 1; i++) target = target[keys[i]];
      target[keys[keys.length - 1]] = value;
      return copy;
    });
  }, []);

  const handleSave = () => {
    const p = product;
    const tourObj: any = {
      id: p.id || Date.now(),
      title: p.title,
      refCode: p.refCode,
      category: p.category,
      price: p.basePrice,
      basePrice: p.basePrice,
      duration: p.duration,
      subtitle: p.shortDesc,
      shortDesc: p.shortDesc,
      fullDesc: p.fullDesc,
      description: p.fullDesc,
      videoUrl: p.videoUrl,
      image: p.mainImage,
      mainImage: p.mainImage,
      gallery: p.gallery,
      locations: p.locations,
      location: p.locations.join(', '),
      highlights: p.highlights.filter(h => h.trim()),
      inclusions: p.inclusions.filter(i => i.trim()),
      exclusions: p.exclusions.filter(e => e.trim()),
      rules: p.rules,
      variants: p.variants,
      itinerary: p.itinerary,
      logistics: p.logistics,
      business: p.business,
      status: p.status,
      rating: 4.8,
      reviews: 0,
    };
    if (p.id) {
      State.updateTour(tourObj);
    } else {
      State.addTour(tourObj);
    }
    toast('Tour saved successfully!', 'success');
    router.push('/admin#tours');
  };

  const handleClone = () => {
    setProduct(prev => ({
      ...prev,
      id: null,
      title: prev.title + ' (Copy)',
      refCode: 'SL-COPY-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
    }));
  };

  const handlePreview = () => {
    if (product.id) window.open(`/tours/${product.id}`, '_blank');
    else toast('Save the tour first to preview.', 'warning');
  };

  const openVariant = (idx: number) => {
    setVariantDraft(JSON.parse(JSON.stringify(product.variants[idx])));
    setVariantModal(idx);
    setVariantTab('setup');
    setPricingStep(0);
  };

  const saveVariant = () => {
    if (variantModal === null) return;
    setProduct(prev => {
      const variants = [...prev.variants];
      variants[variantModal] = { ...variantDraft };
      return { ...prev, variants };
    });
    setVariantModal(null);
  };

  const addVariant = () => {
    setProduct(prev => ({ ...prev, variants: [...prev.variants, defaultVariant()] }));
  };

  const removeVariant = (idx: number) => {
    if (!confirm('Delete this variant?')) return;
    setProduct(prev => ({ ...prev, variants: prev.variants.filter((_, i) => i !== idx) }));
  };

  const destinations = State.getDestinations();

  if (!user || !isAdmin) return null;

  return (
    <div className="editor-wrapper">
      {/* Sticky Header */}
      <header className="editor-header">
        <div className="header-left">
          <Link href="/admin#tours" className="back-btn"><ArrowLeft size={18} /></Link>
          <h1>{product.id ? 'Edit Tour' : 'Create New Tour'}</h1>
          <select value={product.status} onChange={e => update('status', e.target.value)} className="status-select">
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="paused">Paused</option>
          </select>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={handleClone}><Copy size={16} /> Clone</button>
          <button className="btn btn-ghost" onClick={handlePreview}><Eye size={16} /> Preview</button>
          <button className="btn btn-primary" onClick={handleSave}><Save size={16} /> Save Tour</button>
        </div>
      </header>

      <div className="editor-layout">
        {/* Sidebar Nav */}
        <aside className="editor-sidebar">
          {sectionGroups.map(group => (
            <div key={group.title} className="nav-group">
              <span className="nav-group-title">{group.title}</span>
              {group.items.map(id => (
                <button key={id} className={`nav-btn ${activeSection === id ? 'active' : ''}`} onClick={() => setActiveSection(id)}>
                  {sectionLabels[id]}
                  <ChevronRight size={14} />
                </button>
              ))}
            </div>
          ))}
        </aside>

        {/* Main Editor */}
        <main className="editor-main">

          {/* Basic Info */}
          {activeSection === 'basic' && (
            <Section title="Basic Information" desc="Core product details.">
              <FormRow>
                <Field label="Tour Title" full>
                  <input value={product.title} onChange={e => update('title', e.target.value)} placeholder="e.g., Luxury Bosphorus Yacht Cruise" />
                </Field>
              </FormRow>
              <FormRow>
                <Field label="Reference Code">
                  <input value={product.refCode} onChange={e => update('refCode', e.target.value)} placeholder="SL-YC-001" />
                </Field>
                <Field label="Category">
                  <select value={product.category} onChange={e => update('category', e.target.value)}>
                    {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </Field>
              </FormRow>
              <FormRow>
                <Field label="Base Price (€)">
                  <input type="number" value={product.basePrice} onChange={e => update('basePrice', Number(e.target.value))} />
                </Field>
                <Field label="Duration">
                  <input value={product.duration} onChange={e => update('duration', e.target.value)} placeholder="2h 30m" />
                </Field>
              </FormRow>
              <FormRow>
                <Field label="Short Description" full>
                  <textarea value={product.shortDesc} onChange={e => update('shortDesc', e.target.value)} rows={2} placeholder="Brief one-liner…" />
                </Field>
              </FormRow>
            </Section>
          )}

          {/* Description */}
          {activeSection === 'description' && (
            <Section title="Full Description" desc="Detailed tour description and video.">
              <Field label="Full Description" full>
                <textarea value={product.fullDesc} onChange={e => update('fullDesc', e.target.value)} rows={12} placeholder="Describe the tour experience in detail…" />
              </Field>
              <Field label="Video URL (optional)" full>
                <input value={product.videoUrl} onChange={e => update('videoUrl', e.target.value)} placeholder="https://youtube.com/..." />
              </Field>
            </Section>
          )}

          {/* Media */}
          {activeSection === 'media' && (
            <Section title="Media & Gallery" desc="Main image and photo gallery.">
              <Field label="Main Image" full>
                <div className="image-upload-area">
                  {product.mainImage ? (
                    <div className="image-preview">
                      <img src={product.mainImage} alt="Main" />
                      <button className="remove-btn" onClick={() => update('mainImage', '')}><XIcon size={14} /></button>
                    </div>
                  ) : (
                    <label className="upload-placeholder">
                      <Upload size={32} />
                      <span>Upload main image</span>
                      <input type="file" hidden accept="image/*" onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => update('mainImage', ev.target?.result as string);
                          reader.readAsDataURL(file);
                        }
                      }} />
                    </label>
                  )}
                </div>
              </Field>
              <Field label="Gallery" full>
                <div className="gallery-grid">
                  {product.gallery.map((img, i) => (
                    <div key={i} className="gallery-thumb">
                      <img src={img} alt="" />
                      <button className="remove-btn" onClick={() => {
                        const g = [...product.gallery]; g.splice(i, 1); update('gallery', g);
                      }}><XIcon size={12} /></button>
                    </div>
                  ))}
                  <label className="gallery-add">
                    <Plus size={24} />
                    <input type="file" hidden accept="image/*" multiple onChange={e => {
                      Array.from(e.target.files || []).forEach(file => {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          setProduct(prev => ({ ...prev, gallery: [...prev.gallery, ev.target?.result as string] }));
                        };
                        reader.readAsDataURL(file);
                      });
                    }} />
                  </label>
                </div>
              </Field>
            </Section>
          )}

          {/* Locations */}
          {activeSection === 'locations' && (
            <Section title="Locations" desc="Select which destinations this tour covers.">
              <div className="pills-grid">
                {destinations.map((d: any) => (
                  <label key={d.id} className={`pill-check ${product.locations.includes(d.name) ? 'active' : ''}`}>
                    <input type="checkbox" hidden checked={product.locations.includes(d.name)}
                      onChange={() => {
                        const locs = product.locations.includes(d.name)
                          ? product.locations.filter(l => l !== d.name)
                          : [...product.locations, d.name];
                        update('locations', locs);
                      }}
                    />
                    <MapPin size={14} /> {d.name}
                  </label>
                ))}
                {destinations.length === 0 && <p style={{ color: '#94a3b8' }}>No destinations. Add some in Admin → Destinations.</p>}
              </div>
            </Section>
          )}

          {/* Highlights / Inclusions / Exclusions */}
          {activeSection === 'highlights' && (
            <Section title="Highlights & Lists" desc="What makes this tour special.">
              <DynamicList label="Highlights" items={product.highlights} onChange={v => update('highlights', v)} />
              <DynamicList label="Inclusions" items={product.inclusions} onChange={v => update('inclusions', v)} />
              <DynamicList label="Exclusions" items={product.exclusions} onChange={v => update('exclusions', v)} />
            </Section>
          )}

          {/* Rules */}
          {activeSection === 'rules' && (
            <Section title="Rules & Policies" desc="Suitability, refund, and general policies.">
              <Field label="Pet Policy" full>
                <select value={product.rules.petPolicy} onChange={e => update('rules.petPolicy', e.target.value)}>
                  <option>Not Allowed</option><option>Small Pets Allowed</option><option>All Pets Welcome</option>
                </select>
              </Field>
              <Field label="Refund Policy" full>
                <input value={product.rules.refundPolicy} onChange={e => update('rules.refundPolicy', e.target.value)} />
              </Field>
              <Field label="Know Before You Go" full>
                <textarea value={product.rules.knowBefore} onChange={e => update('rules.knowBefore', e.target.value)} rows={4} />
              </Field>
              <Field label="Not Suitable For" full>
                <div className="checkbox-row">
                  {['Pregnant Women', 'Heart Conditions', 'Wheelchair Users', 'Children under 3'].map(item => (
                    <label key={item} className="check-label">
                      <input type="checkbox" checked={product.rules.notSuitable.includes(item)}
                        onChange={() => {
                          const ns = product.rules.notSuitable.includes(item)
                            ? product.rules.notSuitable.filter(x => x !== item)
                            : [...product.rules.notSuitable, item];
                          update('rules.notSuitable', ns);
                        }}
                      /> {item}
                    </label>
                  ))}
                </div>
              </Field>
            </Section>
          )}

          {/* Variants */}
          {activeSection === 'variants' && (
            <Section title="Variants / Options" desc="Different booking options (e.g., shared vs private).">
              <div className="variant-list">
                {product.variants.map((v, i) => (
                  <div key={i} className="variant-card">
                    <div className="vc-info">
                      <GripVertical size={16} color="#cbd5e1" />
                      <div>
                        <strong>{v.title || `Variant ${i + 1}`}</strong>
                        <span>{v.isPrivate ? 'Private' : 'Shared'} &bull; {v.refCode || 'No ref'} &bull; €{v.displayPrice || 0}</span>
                      </div>
                    </div>
                    <div className="vc-actions">
                      <button className="btn btn-sm" onClick={() => openVariant(i)}>Configure</button>
                      <button className="btn btn-sm delete" onClick={() => removeVariant(i)}><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
                <button className="btn btn-outline" onClick={addVariant}><Plus size={16} /> Add Variant</button>
              </div>
            </Section>
          )}

          {/* Itinerary */}
          {activeSection === 'itinerary' && (
            <Section title="Route & Itinerary" desc="Click on the map to add stops.">
              <div ref={mapContainerRef} style={{ height: 400, borderRadius: 16, marginBottom: '1.5rem', border: '2px solid #eef2f6' }} />
              <div className="itinerary-list">
                {product.itinerary.map((stop, i) => (
                  <div key={i} className="itinerary-item">
                    <div className="it-number">{i + 1}</div>
                    <div className="it-fields">
                      <input value={stop.title} placeholder="Stop name" onChange={e => {
                        const it = [...product.itinerary]; it[i] = { ...it[i], title: e.target.value }; update('itinerary', it);
                      }} />
                      <select value={stop.type} onChange={e => {
                        const it = [...product.itinerary]; it[i] = { ...it[i], type: e.target.value }; update('itinerary', it);
                      }}>
                        <option>Sightseeing</option><option>Stop</option><option>Photo Stop</option><option>Activity</option>
                      </select>
                      <input value={stop.duration} placeholder="Duration" onChange={e => {
                        const it = [...product.itinerary]; it[i] = { ...it[i], duration: e.target.value }; update('itinerary', it);
                      }} />
                    </div>
                    <button className="btn-icon delete" onClick={() => {
                      update('itinerary', product.itinerary.filter((_, j) => j !== i));
                    }}><Trash2 size={14} /></button>
                  </div>
                ))}
                {product.itinerary.length === 0 && <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Click on the map to add route stops.</p>}
              </div>
            </Section>
          )}

          {/* Logistics */}
          {activeSection === 'logistics' && (
            <Section title="Logistics" desc="Transport and guide settings.">
              <FormRow>
                <Field label="Transport Type">
                  <select value={product.logistics.transport} onChange={e => update('logistics.transport', e.target.value)}>
                    <option>Boat</option><option>Bus</option><option>Walking</option><option>Van</option><option>Mixed</option>
                  </select>
                </Field>
                <Field label="Guide Type">
                  <select value={product.logistics.guide} onChange={e => update('logistics.guide', e.target.value)}>
                    <option>Live Guide</option><option>Audio Guide</option><option>Self-Guided</option><option>None</option>
                  </select>
                </Field>
              </FormRow>
              <Field label="Guide Languages" full>
                <input value={product.logistics.guideLangs} onChange={e => update('logistics.guideLangs', e.target.value)} placeholder="English, Turkish, Arabic" />
              </Field>
            </Section>
          )}

          {/* Business */}
          {activeSection === 'business' && (
            <Section title="Business Settings" desc="Internal and partner configurations.">
              <FormRow>
                <Field label="Commission Amir (%)">
                  <input value={product.business.commAmir} onChange={e => update('business.commAmir', e.target.value)} placeholder="15" />
                </Field>
                <Field label="Commission Aziz (%)">
                  <input value={product.business.commAziz} onChange={e => update('business.commAziz', e.target.value)} placeholder="10" />
                </Field>
              </FormRow>
              <FormRow>
                <Field label="Viator ID">
                  <input value={product.business.viatorId} onChange={e => update('business.viatorId', e.target.value)} />
                </Field>
                <Field label="GetYourGuide ID">
                  <input value={product.business.gygId} onChange={e => update('business.gygId', e.target.value)} />
                </Field>
              </FormRow>
              <Field label="Season Mode" full>
                <select value={product.business.seasonMode} onChange={e => update('business.seasonMode', e.target.value)}>
                  <option value="year-round">Year-Round</option>
                  <option value="summer">Summer Only</option>
                  <option value="winter">Winter Only</option>
                </select>
              </Field>
            </Section>
          )}
        </main>
      </div>

      {/* VARIANT MODAL */}
      {variantModal !== null && (
        <div className="modal-overlay" onClick={() => setVariantModal(null)}>
          <div className="variant-modal" onClick={e => e.stopPropagation()}>
            <div className="vm-header">
              <h2>Configure Variant</h2>
              <button className="btn-icon" onClick={() => setVariantModal(null)}><XIcon size={18} /></button>
            </div>
            <div className="vm-tabs">
              {['setup', 'meeting', 'pricing', 'cutoff'].map(tab => (
                <button key={tab} className={`vm-tab ${variantTab === tab ? 'active' : ''}`}
                  onClick={() => setVariantTab(tab)}
                >{tab.charAt(0).toUpperCase() + tab.slice(1)}</button>
              ))}
            </div>
            <div className="vm-body">
              {variantTab === 'setup' && (
                <div className="vm-section">
                  <FormRow>
                    <Field label="Variant Title" full>
                      <input value={variantDraft.title} onChange={e => setVariantDraft(d => ({ ...d, title: e.target.value }))} placeholder="e.g., Shared Group Tour" />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label="Reference Code">
                      <input value={variantDraft.refCode} onChange={e => setVariantDraft(d => ({ ...d, refCode: e.target.value }))} />
                    </Field>
                    <Field label="Boat Assignment">
                      <input value={variantDraft.boat} onChange={e => setVariantDraft(d => ({ ...d, boat: e.target.value }))} placeholder="Yacht A" />
                    </Field>
                  </FormRow>
                  <Field label="Description" full>
                    <textarea value={variantDraft.description} onChange={e => setVariantDraft(d => ({ ...d, description: e.target.value }))} rows={3} />
                  </Field>
                  <FormRow>
                    <Field label="Max Capacity">
                      <input type="number" value={variantDraft.maxCapacity} onChange={e => setVariantDraft(d => ({ ...d, maxCapacity: Number(e.target.value) }))} />
                    </Field>
                    <Field label="Min Participants">
                      <input type="number" value={variantDraft.minCapacity} onChange={e => setVariantDraft(d => ({ ...d, minCapacity: Number(e.target.value) }))} />
                    </Field>
                  </FormRow>
                  <Field label="Languages" full>
                    <div className="lang-pills">
                      {['en', 'tr', 'ar', 'ru', 'fr'].map(l => (
                        <button key={l} className={`lang-pill ${variantDraft.languages.includes(l) ? 'active' : ''}`}
                          onClick={() => setVariantDraft(d => ({
                            ...d,
                            languages: d.languages.includes(l) ? d.languages.filter(x => x !== l) : [...d.languages, l],
                          }))}
                        >{l.toUpperCase()}</button>
                      ))}
                    </div>
                  </Field>
                  <div className="toggle-row">
                    <ToggleSwitch label="Private Tour" checked={variantDraft.isPrivate} onChange={v => setVariantDraft(d => ({ ...d, isPrivate: v }))} />
                    <ToggleSwitch label="Skip the Line" checked={variantDraft.skipTheLine} onChange={v => setVariantDraft(d => ({ ...d, skipTheLine: v }))} />
                    <ToggleSwitch label="Wheelchair Accessible" checked={variantDraft.wheelchair} onChange={v => setVariantDraft(d => ({ ...d, wheelchair: v }))} />
                  </div>
                </div>
              )}

              {variantTab === 'meeting' && (
                <div className="vm-section">
                  <Field label="Arrival Method" full>
                    <div className="radio-group">
                      <label className={`radio-card ${variantDraft.arrivalMethod === 'self' ? 'active' : ''}`}>
                        <input type="radio" name="arrival" value="self" checked={variantDraft.arrivalMethod === 'self'} onChange={() => setVariantDraft(d => ({ ...d, arrivalMethod: 'self' }))} hidden />
                        Self-Arrival
                      </label>
                      <label className={`radio-card ${variantDraft.arrivalMethod === 'pickup' ? 'active' : ''}`}>
                        <input type="radio" name="arrival" value="pickup" checked={variantDraft.arrivalMethod === 'pickup'} onChange={() => setVariantDraft(d => ({ ...d, arrivalMethod: 'pickup' }))} hidden />
                        Hotel Pickup
                      </label>
                    </div>
                  </Field>
                  <FormRow>
                    <Field label="Meeting Point Name" full>
                      <input value={variantDraft.meetingName} onChange={e => setVariantDraft(d => ({ ...d, meetingName: e.target.value }))} placeholder="SeaLand Office - Kabataş" />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label="Address" full>
                      <input value={variantDraft.meetingAddr} onChange={e => setVariantDraft(d => ({ ...d, meetingAddr: e.target.value }))} />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label="Latitude">
                      <input value={variantDraft.meetingLat} onChange={e => setVariantDraft(d => ({ ...d, meetingLat: e.target.value }))} />
                    </Field>
                    <Field label="Longitude">
                      <input value={variantDraft.meetingLng} onChange={e => setVariantDraft(d => ({ ...d, meetingLng: e.target.value }))} />
                    </Field>
                  </FormRow>
                  <Field label="Meeting Description" full>
                    <textarea value={variantDraft.meetingDesc} onChange={e => setVariantDraft(d => ({ ...d, meetingDesc: e.target.value }))} rows={3} />
                  </Field>
                  <div className="toggle-row">
                    <ToggleSwitch label="Arrive Early" checked={variantDraft.arriveEarly} onChange={v => setVariantDraft(d => ({ ...d, arriveEarly: v }))} />
                    {variantDraft.arriveEarly && (
                      <Field label="Minutes Early">
                        <input type="number" value={variantDraft.arriveEarlyMins} onChange={e => setVariantDraft(d => ({ ...d, arriveEarlyMins: Number(e.target.value) }))} style={{ width: 80 }} />
                      </Field>
                    )}
                  </div>
                  <div className="toggle-row">
                    <ToggleSwitch label="Pickup Service" checked={variantDraft.pickupEnabled} onChange={v => setVariantDraft(d => ({ ...d, pickupEnabled: v }))} />
                    <ToggleSwitch label="Scam Warning" checked={variantDraft.scamWarning} onChange={v => setVariantDraft(d => ({ ...d, scamWarning: v }))} />
                    <ToggleSwitch label="Office Check-in" checked={variantDraft.checkInRequired} onChange={v => setVariantDraft(d => ({ ...d, checkInRequired: v }))} />
                  </div>
                  <Field label="Drop-off" full>
                    <select value={variantDraft.dropoffOption} onChange={e => setVariantDraft(d => ({ ...d, dropoffOption: e.target.value }))}>
                      <option value="same">Same as pickup</option>
                      <option value="different">Different location</option>
                      <option value="none">No drop-off</option>
                    </select>
                  </Field>
                </div>
              )}

              {variantTab === 'pricing' && (
                <div className="vm-section">
                  <div className="pricing-wizard">
                    <div className="wizard-steps">
                      {['Categories', 'Capacity', 'Prices', 'Summary'].map((s, i) => (
                        <div key={s} className={`wizard-step ${pricingStep === i ? 'active' : ''} ${pricingStep > i ? 'done' : ''}`}
                          onClick={() => setPricingStep(i)}
                        ><span>{i + 1}</span> {s}</div>
                      ))}
                    </div>
                    {pricingStep === 0 && (
                      <div>
                        <Field label="Pricing Model" full>
                          <select value={variantDraft.pricingModel} onChange={e => setVariantDraft(d => ({ ...d, pricingModel: e.target.value }))}>
                            <option value="per_person">Per Participant</option>
                            <option value="per_group">Per Group</option>
                          </select>
                        </Field>
                        <div className="cat-list">
                          {variantDraft.categories.map((cat: any, i: number) => (
                            <div key={i} className="cat-row">
                              <input value={cat.label} onChange={e => {
                                const cats = [...variantDraft.categories]; cats[i] = { ...cats[i], label: e.target.value };
                                setVariantDraft(d => ({ ...d, categories: cats }));
                              }} placeholder="Category name" />
                              <input type="number" value={cat.minAge} onChange={e => {
                                const cats = [...variantDraft.categories]; cats[i] = { ...cats[i], minAge: Number(e.target.value) };
                                setVariantDraft(d => ({ ...d, categories: cats }));
                              }} placeholder="Min" style={{ width: 70 }} />
                              <span>-</span>
                              <input type="number" value={cat.maxAge} onChange={e => {
                                const cats = [...variantDraft.categories]; cats[i] = { ...cats[i], maxAge: Number(e.target.value) };
                                setVariantDraft(d => ({ ...d, categories: cats }));
                              }} placeholder="Max" style={{ width: 70 }} />
                              {variantDraft.categories.length > 1 && (
                                <button className="btn-icon delete" onClick={() => {
                                  setVariantDraft(d => ({ ...d, categories: d.categories.filter((_: any, j: number) => j !== i) }));
                                }}><Trash2 size={14} /></button>
                              )}
                            </div>
                          ))}
                          <button className="btn btn-sm btn-outline" onClick={() => {
                            setVariantDraft(d => ({ ...d, categories: [...d.categories, { label: '', minAge: 0, maxAge: 17, price: 0 }] }));
                          }}><Plus size={14} /> Add Category</button>
                        </div>
                        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setPricingStep(1)}>Next →</button>
                      </div>
                    )}
                    {pricingStep === 1 && (
                      <div>
                        <FormRow>
                          <Field label="Min Participants"><input type="number" value={variantDraft.minCapacity} onChange={e => setVariantDraft(d => ({ ...d, minCapacity: Number(e.target.value) }))} /></Field>
                          <Field label="Max Capacity"><input type="number" value={variantDraft.maxCapacity} onChange={e => setVariantDraft(d => ({ ...d, maxCapacity: Number(e.target.value) }))} /></Field>
                        </FormRow>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                          <button className="btn btn-ghost" onClick={() => setPricingStep(0)}>← Back</button>
                          <button className="btn btn-primary" onClick={() => setPricingStep(2)}>Next →</button>
                        </div>
                      </div>
                    )}
                    {pricingStep === 2 && (
                      <div>
                        {variantDraft.categories.map((cat: any, i: number) => (
                          <Field key={i} label={`${cat.label} Price (€)`} full>
                            <input type="number" value={cat.price || 0} onChange={e => {
                              const cats = [...variantDraft.categories]; cats[i] = { ...cats[i], price: Number(e.target.value) };
                              const adultCat = cats.find((c: any) => c.label.toLowerCase() === 'adult');
                              setVariantDraft(d => ({ ...d, categories: cats, displayPrice: adultCat ? adultCat.price : cats[0]?.price || 0 }));
                            }} />
                          </Field>
                        ))}
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                          <button className="btn btn-ghost" onClick={() => setPricingStep(1)}>← Back</button>
                          <button className="btn btn-primary" onClick={() => setPricingStep(3)}>Next →</button>
                        </div>
                      </div>
                    )}
                    {pricingStep === 3 && (
                      <div className="pricing-summary">
                        <h3>Summary</h3>
                        <div className="summary-grid">
                          <div><strong>Model:</strong> {variantDraft.pricingModel === 'per_person' ? 'Per Participant' : 'Per Group'}</div>
                          <div><strong>Capacity:</strong> {variantDraft.minCapacity} – {variantDraft.maxCapacity}</div>
                          {variantDraft.categories.map((cat: any, i: number) => (
                            <div key={i}><strong>{cat.label}:</strong> €{cat.price} (Ages {cat.minAge}–{cat.maxAge})</div>
                          ))}
                          <div><strong>Display Price:</strong> €{variantDraft.displayPrice}</div>
                        </div>
                        <button className="btn btn-ghost" onClick={() => setPricingStep(2)} style={{ marginTop: '1rem' }}>← Back</button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {variantTab === 'cutoff' && (
                <div className="vm-section">
                  <FormRow>
                    <Field label="Cut-off Value"><input type="number" value={variantDraft.cutoffValue} onChange={e => setVariantDraft(d => ({ ...d, cutoffValue: Number(e.target.value) }))} /></Field>
                    <Field label="Unit">
                      <select value={variantDraft.cutoffUnit} onChange={e => setVariantDraft(d => ({ ...d, cutoffUnit: e.target.value }))}>
                        <option value="minutes">Minutes</option><option value="hours">Hours</option><option value="days">Days</option>
                      </select>
                    </Field>
                  </FormRow>
                  <Field label="Application Rule" full>
                    <select value={variantDraft.cutoffRule} onChange={e => setVariantDraft(d => ({ ...d, cutoffRule: e.target.value }))}>
                      <option value="before_start">Before start time</option>
                      <option value="before_end">Before end of opening hours</option>
                    </select>
                  </Field>
                  <div className="toggle-row" style={{ marginTop: '1rem' }}>
                    <ToggleSwitch label="Allow Reschedule" checked={variantDraft.rescheduleAllowed} onChange={v => setVariantDraft(d => ({ ...d, rescheduleAllowed: v }))} />
                    <ToggleSwitch label="Show Deadline to Customer" checked={variantDraft.showDeadline} onChange={v => setVariantDraft(d => ({ ...d, showDeadline: v }))} />
                  </div>
                </div>
              )}
            </div>
            <div className="vm-footer">
              <button className="btn btn-ghost" onClick={() => setVariantModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveVariant}><Save size={16} /> Save Variant</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .editor-wrapper { min-height: 100vh; background: #f4f6fa; font-family: var(--font-admin, var(--font-body)); }
        .editor-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: white; border-bottom: 1px solid #eef2f6; position: sticky; top: 0; z-index: 100; }
        .header-left { display: flex; align-items: center; gap: 1rem; }
        .header-left h1 { font-size: 1.3rem; font-weight: 800; color: var(--secondary); }
        .back-btn { width: 38px; height: 38px; border-radius: 12px; border: 1px solid #eef2f6; display: flex; align-items: center; justify-content: center; color: #64748b; text-decoration: none; }
        .status-select { padding: 6px 14px; border: 2px solid #eef2f6; border-radius: 10px; font-weight: 700; font-size: 0.8rem; }
        .header-actions { display: flex; gap: 0.5rem; }
        .editor-layout { display: flex; gap: 0; }
        .editor-sidebar { width: 240px; background: white; border-right: 1px solid #eef2f6; padding: 1.5rem 1rem; position: sticky; top: 62px; height: calc(100vh - 62px); overflow-y: auto; }
        .nav-group { margin-bottom: 1.5rem; }
        .nav-group-title { font-size: 0.7rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; padding: 0 0.5rem; margin-bottom: 0.5rem; display: block; }
        .nav-btn { display: flex; justify-content: space-between; align-items: center; width: 100%; padding: 0.65rem 0.8rem; border: none; background: none; border-radius: 10px; font-size: 0.87rem; font-weight: 500; color: #64748b; cursor: pointer; transition: all 0.15s; text-align: left; }
        .nav-btn:hover { background: #f8fafc; color: var(--primary); }
        .nav-btn.active { background: rgba(89,69,174,0.08); color: var(--primary); font-weight: 700; }
        .editor-main { flex: 1; padding: 2rem; max-width: 900px; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem; }
        .field { margin-bottom: 1.5rem; }
        .field.full { grid-column: 1 / -1; }
        .field label { display: block; margin-bottom: 0.5rem; font-weight: 700; font-size: 0.85rem; color: var(--secondary); }
        .field input, .field select, .field textarea { width: 100%; padding: 0.85rem 1rem; border: 2px solid #f1f5f9; border-radius: 14px; font-size: 0.9rem; font-weight: 500; outline: none; transition: border 0.2s; resize: vertical; font-family: inherit; }
        .field input:focus, .field select:focus, .field textarea:focus { border-color: var(--primary); }
        .image-upload-area { min-height: 200px; }
        .image-preview { position: relative; display: inline-block; }
        .image-preview img { max-height: 250px; border-radius: 16px; border: 2px solid #eef2f6; }
        .remove-btn { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); color: white; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .upload-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; min-height: 200px; border: 2px dashed #e2e8f0; border-radius: 16px; cursor: pointer; color: #94a3b8; transition: all 0.2s; }
        .upload-placeholder:hover { border-color: var(--primary); color: var(--primary); }
        .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 1rem; }
        .gallery-thumb { position: relative; aspect-ratio: 1; border-radius: 12px; overflow: hidden; border: 2px solid #eef2f6; }
        .gallery-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .gallery-add { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border: 2px dashed #e2e8f0; border-radius: 12px; cursor: pointer; color: #94a3b8; transition: all 0.2s; }
        .gallery-add:hover { border-color: var(--primary); color: var(--primary); }
        .pills-grid { display: flex; flex-wrap: wrap; gap: 0.75rem; }
        .pill-check { display: flex; align-items: center; gap: 6px; padding: 0.6rem 1.2rem; border: 2px solid #eef2f6; border-radius: 30px; cursor: pointer; font-weight: 600; font-size: 0.85rem; color: #64748b; transition: all 0.2s; }
        .pill-check.active { background: rgba(89,69,174,0.08); border-color: var(--primary); color: var(--primary); }
        .checkbox-row { display: flex; flex-wrap: wrap; gap: 1rem; }
        .check-label { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; cursor: pointer; }
        .variant-list { display: flex; flex-direction: column; gap: 1rem; }
        .variant-card { display: flex; justify-content: space-between; align-items: center; padding: 1.2rem 1.5rem; background: #f8fafc; border: 1px solid #eef2f6; border-radius: 16px; }
        .vc-info { display: flex; align-items: center; gap: 12px; }
        .vc-info strong { display: block; font-size: 1rem; }
        .vc-info span { font-size: 0.8rem; color: #94a3b8; }
        .vc-actions { display: flex; gap: 0.5rem; }
        .itinerary-list { display: flex; flex-direction: column; gap: 1rem; }
        .itinerary-item { display: flex; align-items: center; gap: 1rem; padding: 1rem; background: #f8fafc; border-radius: 14px; border: 1px solid #eef2f6; }
        .it-number { width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem; flex-shrink: 0; }
        .it-fields { flex: 1; display: flex; gap: 0.75rem; }
        .it-fields input, .it-fields select { padding: 0.6rem; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 0.85rem; }
        .it-fields input:first-child { flex: 2; }
        .it-fields select { width: 130px; }
        .it-fields input:last-child { width: 100px; }
        /* Modal */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
        .variant-modal { background: white; border-radius: 24px; width: 700px; max-width: 95vw; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
        .vm-header { display: flex; justify-content: space-between; align-items: center; padding: 1.5rem 2rem; border-bottom: 1px solid #f1f5f9; }
        .vm-header h2 { margin: 0; font-size: 1.4rem; }
        .vm-tabs { display: flex; gap: 0.3rem; padding: 0 2rem; border-bottom: 1px solid #f1f5f9; }
        .vm-tab { padding: 0.8rem 1.2rem; border: none; background: none; font-weight: 600; font-size: 0.9rem; cursor: pointer; color: #94a3b8; border-bottom: 2px solid transparent; transition: all 0.2s; }
        .vm-tab.active { color: var(--primary); border-bottom-color: var(--primary); }
        .vm-body { flex: 1; padding: 2rem; overflow-y: auto; }
        .vm-section { }
        .vm-footer { display: flex; justify-content: flex-end; gap: 0.5rem; padding: 1.5rem 2rem; border-top: 1px solid #f1f5f9; }
        .lang-pills { display: flex; gap: 0.5rem; }
        .lang-pill { padding: 0.5rem 1rem; border: 2px solid #eef2f6; border-radius: 10px; background: none; font-weight: 700; font-size: 0.8rem; cursor: pointer; transition: all 0.2s; }
        .lang-pill.active { background: var(--primary); color: white; border-color: var(--primary); }
        .toggle-row { display: flex; flex-wrap: wrap; gap: 1.5rem; margin-top: 1rem; align-items: center; }
        .radio-group { display: flex; gap: 1rem; }
        .radio-card { padding: 1rem 1.5rem; border: 2px solid #eef2f6; border-radius: 14px; cursor: pointer; font-weight: 600; transition: all 0.2s; text-align: center; flex: 1; }
        .radio-card.active { border-color: var(--primary); background: rgba(89,69,174,0.05); color: var(--primary); }
        .pricing-wizard { }
        .wizard-steps { display: flex; gap: 0.5rem; margin-bottom: 2rem; }
        .wizard-step { padding: 0.5rem 1rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; color: #94a3b8; cursor: pointer; display: flex; align-items: center; gap: 6px; }
        .wizard-step span { width: 24px; height: 24px; border-radius: 50%; background: #eef2f6; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800; }
        .wizard-step.active { color: var(--primary); }
        .wizard-step.active span { background: var(--primary); color: white; }
        .wizard-step.done span { background: #22c55e; color: white; }
        .cat-list { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1rem; }
        .cat-row { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 12px; }
        .cat-row input { flex: 1; padding: 0.5rem; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.85rem; }
        .pricing-summary { background: #f8fafc; padding: 1.5rem; border-radius: 16px; }
        .summary-grid { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem; font-size: 0.9rem; }
        /* Buttons */
        .btn { display: inline-flex; align-items: center; gap: 6px; padding: 0.65rem 1.2rem; border: none; border-radius: 12px; font-weight: 700; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; text-decoration: none; }
        .btn-primary { background: var(--primary); color: white; }
        .btn-primary:hover { opacity: 0.9; }
        .btn-ghost { background: #f8fafc; border: 1px solid #eef2f6; color: #64748b; }
        .btn-ghost:hover { background: #f1f5f9; }
        .btn-outline { background: none; border: 2px dashed #e2e8f0; color: #94a3b8; padding: 0.8rem; border-radius: 14px; width: 100%; justify-content: center; }
        .btn-outline:hover { border-color: var(--primary); color: var(--primary); }
        .btn-sm { padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: 8px; border: 1px solid #eef2f6; background: white; color: #64748b; cursor: pointer; }
        .btn-sm.delete { color: #ef4444; }
        .btn-sm.delete:hover { background: #fef2f2; }
        .btn-icon { width: 34px; height: 34px; border-radius: 10px; border: 1px solid #eef2f6; background: white; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; }
        .btn-icon.delete:hover { background: #fef2f2; color: #ef4444; }
        .dynamic-list { margin-bottom: 2rem; }
        .dl-label { font-weight: 700; font-size: 0.9rem; color: var(--secondary); margin-bottom: 0.75rem; }
        .dl-items { display: flex; flex-direction: column; gap: 0.5rem; }
        .dl-row { display: flex; gap: 0.5rem; }
        .dl-row input { flex: 1; padding: 0.7rem 1rem; border: 2px solid #f1f5f9; border-radius: 12px; font-size: 0.9rem; }
        .dl-row input:focus { border-color: var(--primary); outline: none; }
        @media (max-width: 768px) {
          .editor-layout { flex-direction: column; }
          .editor-sidebar { width: 100%; height: auto; position: static; flex-direction: row; overflow-x: auto; display: flex; }
          .form-row { grid-template-columns: 1fr; }
          .it-fields { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}

// Sub-components
function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'white', borderRadius: 24, padding: '2rem', border: '1px solid #eef2f6', marginBottom: '1.5rem' }}>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--secondary)', marginBottom: 4 }}>{title}</h2>
      <p style={{ color: '#94a3b8', marginBottom: '1.5rem', fontSize: '0.9rem' }}>{desc}</p>
      {children}
    </div>
  );
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="form-row">{children}</div>;
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label>{label}</label>
      {children}
    </div>
  );
}

function DynamicList({ label, items, onChange }: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="dynamic-list">
      <div className="dl-label">{label}</div>
      <div className="dl-items">
        {items.map((item, i) => (
          <div key={i} className="dl-row">
            <input value={item} onChange={e => {
              const copy = [...items]; copy[i] = e.target.value; onChange(copy);
            }} placeholder={`${label} item ${i + 1}`} />
            {items.length > 1 && (
              <button className="btn-icon delete" onClick={() => onChange(items.filter((_, j) => j !== i))}
                style={{ width: 34, height: 34, border: '1px solid #eef2f6', borderRadius: 10, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}
              ><Trash2 size={14} /></button>
            )}
          </div>
        ))}
        <button className="btn btn-outline" style={{ marginTop: 4, padding: '0.5rem', fontSize: '0.8rem' }}
          onClick={() => onChange([...items, ''])}
        ><Plus size={14} /> Add {label}</button>
      </div>
    </div>
  );
}

function ToggleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
      <div onClick={() => onChange(!checked)} style={{
        width: 44, height: 24, borderRadius: 12, padding: 2,
        background: checked ? 'var(--primary)' : '#e2e8f0',
        transition: 'background 0.2s', cursor: 'pointer',
      }}>
        <div style={{
          width: 20, height: 20, borderRadius: 10, background: 'white',
          transform: checked ? 'translateX(20px)' : 'translateX(0)',
          transition: 'transform 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }} />
      </div>
      {label}
    </label>
  );
}
