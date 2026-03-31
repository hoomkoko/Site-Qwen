'use client';

import { useEffect, useState, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import './page.css';
import { toursApi, galleryApi, destinationsApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { useI18n } from '@/context/I18nContext';
import {
  ArrowLeft, Save, Copy, Eye, Plus, Trash2, X as XIcon,
  Upload, GripVertical, MapPin, ChevronRight, Image as ImageIcon, Play,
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
  id: string | null; status: string; title: string; slug: string; refCode: string;
  category: string; basePrice: number; duration: string;
  pricingType: 'PER_PERSON' | 'PER_HOUR';
  basePriceDiscount: number;
  adultPrice: number;
  adultDiscount: number;
  childPrice: number;
  childDiscount: number;
  infantPrice: number;
  infantDiscount: number;
  shortDesc: string; fullDesc: string; videoUrl: string;
  mainImage: string; gallery: string[];
  locations: string[];
  highlights: string[]; inclusions: string[]; exclusions: string[];
  rules: { notSuitable: string[]; petPolicy: string; refundPolicy: string; knowBefore: string };
  variants: VariantData[];
  itinerary: { title: string; type: string; description: string; duration: string; lat: number; lng: number }[];
  logistics: { transport: string; guide: string; guideLangs: string };
  business: { commAmir: string; commAziz: string; viatorId: string; gygId: string; seasonMode: string };
  isGroupCombo?: boolean;
  comboTourIds?: number[];
  verticalVideo?: string; // New field for vertical video URLs
  customTag?: string; // New field for promotional badge
  guideInfo?: {
    hasGuides: boolean;
    inPersonType: 'OFFICIAL' | 'INDEPENDENT' | 'NONE';
    supportedLangs: { language: string; inPerson: boolean; audio: boolean; written: boolean }[];
  };
  meetingInfo?: {
    meetingType: 'MEET_AT_POINT' | 'PICKUP_ONLY' | 'MEET_OR_PICKUP';
    pickupGeneralAreas: boolean;
    pickupSpecificLocs: string[];
    allowCustomPickup: boolean;
    pickupStartValue: number;
    pickupStartUnit: 'minutes' | 'hours';
    pickupDetails: string;
    meetingPoints: { address: string; instructions: string; lat: number; lng: number; mapUrl?: string }[];
    endAtMeetingPoint: boolean;
  };
  otaPrice?: number;
  importantInfo?: string[];
  bookingQuestions?: { question: string; required: boolean }[];
  addons?: { label: string; price: number; perPerson: boolean }[];
  tourContent?: {
    aboutActivity: {
      cancellation: string;
      ticketType: string;
      confirmation: string;
      pickup: string;
      accessibility: string;
    };
    important: {
      whatToBring: string[];
      notAllowed: string[];
      notSuitableFor: string[];
      knowBeforeYouGo: string[];
    };
  };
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
  id: null, status: 'active', title: '', slug: '', refCode: '', category: 'yacht',
  basePrice: 0,
  pricingType: 'PER_PERSON',
  customTag: '',
  basePriceDiscount: 0,
  adultPrice: 0,
  adultDiscount: 0,
  childPrice: 0,
  childDiscount: 0,
  infantPrice: 0,
  infantDiscount: 0,
  duration: '2h', shortDesc: '', fullDesc: '', videoUrl: '', verticalVideo: '',
  mainImage: '', gallery: [],
  locations: [], highlights: [''], inclusions: [''], exclusions: [''],
  rules: { notSuitable: [], petPolicy: 'Not Allowed', refundPolicy: 'Free Cancellation up to 24h', knowBefore: '' },
  variants: [],
  itinerary: [],
  logistics: { transport: 'Boat', guide: 'Live Guide', guideLangs: 'English, Turkish' },
  business: { commAmir: '', commAziz: '', viatorId: '', gygId: '', seasonMode: 'year-round' },
  isGroupCombo: false,
  comboTourIds: [],
  guideInfo: {
    hasGuides: true,
    inPersonType: 'NONE',
    supportedLangs: [
      { language: 'English', inPerson: true, audio: true, written: false }
    ]
  },
  meetingInfo: {
    meetingType: 'PICKUP_ONLY',
    pickupGeneralAreas: false,
    pickupSpecificLocs: [],
    allowCustomPickup: false,
    pickupStartValue: 0,
    pickupStartUnit: 'minutes',
    pickupDetails: '',
    meetingPoints: [],
    endAtMeetingPoint: true,
  },
  otaPrice: 0,
  importantInfo: [''],
  bookingQuestions: [],
  addons: [],
  tourContent: {
    aboutActivity: {
      cancellation: 'Free cancellation',
      ticketType: 'Mobile ticket',
      confirmation: 'Instant confirmation',
      pickup: '',
      accessibility: '',
    },
    important: {
      whatToBring: [''],
      notAllowed: [''],
      notSuitableFor: [''],
      knowBeforeYouGo: [''],
    },
  },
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
  { title: 'Listing Details', items: ['locations', 'highlights', 'content', 'rules'] },
  { title: 'Engine & Variants', items: ['variants', 'itinerary', 'options'] },
  { title: 'Advanced', items: ['logistics', 'meeting', 'extras'] },
];

const sectionLabels: Record<string, string> = {
  basic: 'Basic Info', description: 'Description', media: 'Media & Gallery',
  locations: 'Locations', highlights: 'Highlights & Lists', content: 'Tour Content', rules: 'Rules & Policies',
  variants: 'Legacy Variants', itinerary: 'Route & Itinerary', options: 'Tour Options',
  logistics: 'Logistics', meeting: 'Meeting & Pickup', extras: 'Extras & Booking Info',
};

export default function AddTourPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>}>
      <AddTourPageContent />
    </Suspense>
  );
}

function AddTourPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin, loading } = useAuth();
  const { t } = useI18n();
  const [product, setProduct] = useState<ProductState>(defaultState());
  const [activeSection, setActiveSection] = useState('basic');
  const [variantModal, setVariantModal] = useState<number | null>(null);
  const [variantTab, setVariantTab] = useState('setup');
  const [variantDraft, setVariantDraft] = useState<VariantData>(defaultVariant());
  const [pricingStep, setPricingStep] = useState(0);

  // Gallery Modal State
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galleryModalMode, setGalleryModalMode] = useState<'main' | 'gallery'>('main');
  const [galleryItems, setGalleryItems] = useState<any[]>([]);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const meetingMapRef = useRef<any>(null);
  const meetingMapContainerRef = useRef<HTMLDivElement>(null);

  const [availableTours, setAvailableTours] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [locationsList, setLocationsList] = useState<any[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) { router.push('/'); return; }

    // Load reference data
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      destinationsApi.list({ limit: '1000' }).catch(() => ({ destinations: [] })),
      locationsApi.list().catch(() => []),
    ]).then(([toursRes, destsRes, locsRes]) => {
      setAvailableTours(toursRes.tours || []);
      setDestinations(destsRes.destinations || destsRes || []);
      setLocationsList(Array.isArray(locsRes) ? locsRes : locsRes.locations || []);
    });

    const editId = params.get('id');
    if (editId) {
      toursApi.get(editId).then((res: any) => {
        const found = res.tour || res;
        if (found) {
        setProduct({
          ...defaultState(),
          id: found.id,
          status: found.status || 'active',
          title: found.title || '',
          slug: found.slug || '',
          refCode: found.refCode || '',
          category: found.category || 'yacht',
          basePrice: found.price || found.basePrice || 0,
          pricingType: found.pricingType || 'PER_PERSON',
          customTag: found.customTag || '',
          basePriceDiscount: found.basePriceDiscount || 0,
          adultPrice: found.adultPrice || 0,
          adultDiscount: found.adultDiscount || 0,
          childPrice: found.childPrice || 0,
          childDiscount: found.childDiscount || 0,
          infantPrice: found.infantPrice || 0,
          infantDiscount: found.infantDiscount || 0,
          duration: found.duration || '2h',
          shortDesc: found.subtitle || found.shortDesc || '',
          fullDesc: found.fullDesc || found.description || '',
          videoUrl: found.videoUrl || '',
          verticalVideo: found.verticalVideo || '',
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
          isGroupCombo: found.isGroupPackage || false,
          comboTourIds: (found.packageTourIds || []).map(Number),
          guideInfo: found.guideInfo || defaultState().guideInfo,
          meetingInfo: found.meetingInfo || defaultState().meetingInfo,
          otaPrice: found.otaPrice || 0,
          importantInfo: found.importantInfo?.length ? found.importantInfo : [''],
          bookingQuestions: found.bookingQuestions || [],
          addons: found.addons || [],
          tourContent: found.tourContent || defaultState().tourContent,
        });
        }
      }).catch(() => { toast('Tour not found', 'error'); });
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

  // Init leaflet map for Meeting Points
  useEffect(() => {
    if (activeSection !== 'meeting' || !meetingMapContainerRef.current || meetingMapRef.current) return;
    import('leaflet').then((L) => {
      const map = L.map(meetingMapContainerRef.current!, { scrollWheelZoom: true }).setView([41.0337, 28.9921], 12);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OSM &copy; CARTO',
      }).addTo(map);
      map.on('click', (e: any) => {
        setProduct(prev => {
          const mp = prev.meetingInfo?.meetingPoints || [];
          return {
            ...prev,
            meetingInfo: {
              ...(prev.meetingInfo || defaultState().meetingInfo!),
              meetingPoints: [...mp, {
                address: `Meeting Point ${mp.length + 1}`,
                instructions: '',
                lat: e.latlng.lat,
                lng: e.latlng.lng,
                mapUrl: ''
              }]
            }
          };
        });
      });
      meetingMapRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    });
  }, [activeSection]);

  // Load available gallery items when needed
  const openGalleryModal = async (mode: 'main' | 'gallery') => {
    try {
      const res = await galleryApi.list({ limit: '1000' });
      const raw = res.images || res || [];
      setGalleryItems(raw.map((img: any) => ({
        id: img.id,
        url: img.url || img.path || '',
        alt: img.alt || img.url?.split('/').pop() || 'image',
      })));
    } catch { setGalleryItems([]); }
    setGalleryModalMode(mode);
    setIsGalleryModalOpen(true);
  };

  const handleGallerySelect = (imgUrl: string) => {
    if (galleryModalMode === 'main') {
      update('mainImage', imgUrl);
      setIsGalleryModalOpen(false);
    } else {
      setProduct(prev => {
        if (!prev.gallery.includes(imgUrl)) {
          return { ...prev, gallery: [...prev.gallery, imgUrl] };
        }
        return prev;
      });
      toast('Image added to tour gallery', 'success');
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === index) return;
    const newGallery = [...product.gallery];
    const [draggedItem] = newGallery.splice(draggedIdx, 1);
    newGallery.splice(index, 0, draggedItem);
    update('gallery', newGallery);
    setDraggedIdx(null);
  };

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

  const handleSave = async (forcedStatus?: string) => {
    const p = product;
    const finalStatus = forcedStatus || p.status;

    let computedBasePrice = p.basePrice;
    if (p.pricingType === 'PER_PERSON') {
      computedBasePrice = Math.max(0, p.adultPrice * (1 - (p.adultDiscount || 0) / 100));
    } else {
      computedBasePrice = Math.max(0, p.basePrice * (1 - (p.basePriceDiscount || 0) / 100));
    }

    const computedSlug = p.slug?.trim() || p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const tourData: any = {
      status: finalStatus,
      title: p.title,
      slug: computedSlug,
      subtitle: p.shortDesc,
      description: p.fullDesc,
      videoUrl: p.videoUrl,
      verticalVideo: p.verticalVideo,
      price: computedBasePrice || p.basePrice,
      pricingType: p.pricingType,
      badge: p.category ? null : undefined, // preserve badge from DB on edit
      customTag: p.customTag || null,
      mainImage: p.mainImage,
      gallery: p.gallery,
      highlights: p.highlights.filter(h => h.trim()),
      includes: p.inclusions.filter(i => i.trim()),
      excludes: p.exclusions.filter(e => e.trim()),
      adultPrice: p.adultPrice,
      adultDiscount: p.adultDiscount,
      childPrice: p.childPrice,
      childDiscount: p.childDiscount,
      infantPrice: p.infantPrice,
      infantDiscount: p.infantDiscount,
      basePriceDiscount: p.basePriceDiscount,
      durationText: p.duration,
      itinerary: p.itinerary,
      guideInfo: p.guideInfo,
      meetingInfo: p.meetingInfo,
      isGroupPackage: p.isGroupCombo || false,
      packageTourIds: (p.comboTourIds || []).map(String),
      comboDiscount: p.basePriceDiscount || null,
      otaPrice: p.otaPrice || null,
      importantInfo: (p.importantInfo || []).filter(i => i.trim()),
      bookingQuestions: p.bookingQuestions || [],
      tourContent: p.tourContent,
    };

    try {
      let savedId = p.id;
      if (p.id) {
        await toursApi.update(String(p.id), tourData);
      } else {
        const created = await toursApi.create(tourData);
        savedId = (created.tour || created)?.id || null;
      }
      toast(`Tour ${finalStatus === 'active' ? 'published' : 'saved as draft'} successfully!`, 'success');
      if (finalStatus === 'draft') {
        // Stay in editor so user can continue editing
        if (!p.id && savedId) {
          router.replace(`/admin/add-tour?id=${savedId}`);
        }
      } else {
        router.push('/admin#tours');
      }
    } catch {
      toast('Failed to save tour', 'error');
    }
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

  const saveVariant = () => {
    if (variantModal === null) return;
    setProduct(prev => {
      const variants = [...prev.variants];
      variants[variantModal] = { ...variantDraft };
      return { ...prev, variants };
    });
    setVariantModal(null);
  };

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
          {product.videoUrl && (
            <a href={product.videoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ff3b30', textDecoration: 'none' }}>
              <Play size={16} fill="currentColor" /> Watch Video
            </a>
          )}
          <button className="btn btn-ghost" onClick={() => handleSave('draft')}><Save size={16} /> Save Draft</button>
          <button className="btn btn-primary" onClick={() => handleSave('active')}>Publish</button>
        </div>
      </header>

      <div className="editor-layout">
        {/* Sidebar Nav */}
        <aside className="editor-sidebar">
          {sectionGroups.map(group => (
            <div key={group.title} className="nav-group">
              <span className="nav-group-title">{group.title}</span>
              {group.items.map(id => {
                if (id === 'itinerary' && product.isGroupCombo) return null;
                if (id === 'options') {
                  if (!product.id) {
                    return (
                      <button key={id} type="button" className="nav-btn" disabled title="Save the tour first to manage options">
                        {sectionLabels[id]}
                        <ChevronRight size={14} />
                      </button>
                    );
                  }
                  return (
                    <Link key={id} href={`/admin/tours/${product.id}/options`} className="nav-btn" style={{ textDecoration: 'none' }}>
                      {sectionLabels[id]}
                      <ChevronRight size={14} />
                    </Link>
                  );
                }
                return (
                  <button key={id} className={`nav-btn ${activeSection === id ? 'active' : ''}`} onClick={() => setActiveSection(id)}>
                    {sectionLabels[id]}
                    <ChevronRight size={14} />
                  </button>
                );
              })}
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
                <Field label="Custom URL Slug (Optional)" full>
                  <input value={product.slug || ''} onChange={e => update('slug', e.target.value)} placeholder="e.g. bosphorus-sunset-cruise" />
                  <span style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px', display: 'block' }}>Leave blank to auto-generate from title. Example: /tours/your-custom-slug</span>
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
                <Field label="Custom Promo Tag (e.g. Lowest Price) (Optional)" full>
                  <input value={product.customTag || ''} onChange={e => update('customTag', e.target.value)} placeholder="e.g. Black Friday, Most Popular" />
                </Field>
              </FormRow>
              <FormRow>
                <Field label="Is Group Combo?">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
                    <input type="checkbox" checked={product.isGroupCombo} onChange={e => {
                      update('isGroupCombo', e.target.checked);
                      if (!e.target.checked) update('comboTourIds', []);
                    }} style={{ width: 18, height: 18 }} />
                    This is a Combo Tour (Includes multiple tours)
                  </label>
                </Field>
                {product.isGroupCombo && (
                  <Field label="Tours Included in Combo Tour">
                    <select
                      multiple
                      value={product.comboTourIds?.map(String) || []}
                      onChange={e => {
                        const vals = Array.from(e.target.selectedOptions, option => Number(option.value));
                        update('comboTourIds', vals);
                      }}
                      style={{ height: '80px' }}
                    >
                      {availableTours.filter((t: any) => t.id !== product.id).map((t: any) => (
                        <option key={t.id} value={t.id}>{t.title} ({t.basePrice}€)</option>
                      ))}
                    </select>
                    <small style={{ color: '#94a3b8', fontSize: '0.75rem', display: 'block', marginTop: '4px' }}>Hold CMD/CTRL to select multiple</small>
                  </Field>
                )}
              </FormRow>
              <FormRow>
                <Field label={t('pricing_type') || "Pricing Type"}>
                  <select value={product.pricingType} onChange={e => update('pricingType', e.target.value)}>
                    <option value="PER_PERSON">{t('per_person_label') || "Per Person"}</option>
                    <option value="PER_HOUR">{t('per_hour_label') || "Per Hour"}</option>
                  </select>
                </Field>
                <Field label={t('duration') || "Duration"}>
                  <input value={product.duration} onChange={e => update('duration', e.target.value)} placeholder="2h 30m" />
                </Field>
              </FormRow>

              {product.pricingType === 'PER_HOUR' ? (
                <FormRow>
                  <Field label={product.isGroupCombo ? "Combo Sale Price (€)" : (t('base_price_hour') || "Base Price (Per Hour) (€)")}>
                    <input type="number" value={product.basePrice} onChange={e => update('basePrice', Number(e.target.value))} />
                  </Field>
                  <Field label={(t('discount_amount') || "Discount Amount") + " (€)"}>
                    <input type="number" value={product.basePriceDiscount} onChange={e => update('basePriceDiscount', Number(e.target.value))} />
                  </Field>
                </FormRow>
              ) : (
                <>
                  <FormRow>
                    <Field label={(t('adult_price') || "Adult Price") + " (€)"}>
                      <input type="number" value={product.adultPrice} onChange={e => update('adultPrice', Number(e.target.value))} />
                    </Field>
                    <Field label={(t('adult_discount') || "Adult Discount") + " (€)"}>
                      <input type="number" value={product.adultDiscount} onChange={e => update('adultDiscount', Number(e.target.value))} />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label={(t('child_price') || "Child Price") + " (€)"}>
                      <input type="number" value={product.childPrice} onChange={e => update('childPrice', Number(e.target.value))} />
                    </Field>
                    <Field label={(t('child_discount') || "Child Discount") + " (€)"}>
                      <input type="number" value={product.childDiscount} onChange={e => update('childDiscount', Number(e.target.value))} />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label={(t('infant_price') || "Infant Price") + " (€)"}>
                      <input type="number" value={product.infantPrice} onChange={e => update('infantPrice', Number(e.target.value))} />
                    </Field>
                    <Field label={(t('infant_discount') || "Infant Discount") + " (€)"}>
                      <input type="number" value={product.infantDiscount} onChange={e => update('infantDiscount', Number(e.target.value))} />
                    </Field>
                  </FormRow>
                </>
              )}
              <FormRow>
                <Field label="Short Description" full>
                  <textarea value={product.shortDesc} onChange={e => update('shortDesc', e.target.value)} rows={1} placeholder="Brief one-liner…" />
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

          {/* Media & Gallery */}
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
                    <div className="upload-placeholder" onClick={() => openGalleryModal('main')}>
                      <ImageIcon size={32} />
                      <span>Select Main Image</span>
                      <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>Browse Global Gallery</span>
                    </div>
                  )}
                </div>
              </Field>
              <Field label="Vertical Video URL (Optional)" full>
                <div style={{ marginBottom: '0.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                  Add a YouTube Shorts or direct MP4 link for an engaging vertical video gallery view.
                </div>
                <input 
                  type="text" 
                  value={product.verticalVideo || ''} 
                  onChange={e => update('verticalVideo', e.target.value)} 
                  placeholder="https://youtube.com/shorts/... or https://.../video.mp4" 
                />
              </Field>
              <Field label="Gallery Images" full>
                <div className="gallery-grid">
                  {product.gallery.map((img, i) => (
                    <div 
                      key={i} 
                      className="gallery-thumb"
                      draggable
                      onDragStart={(e) => handleDragStart(e, i)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, i)}
                      style={{ opacity: draggedIdx === i ? 0.5 : 1 }}
                    >
                      <div className="drag-handle" style={{ position: 'absolute', top: 5, left: 5, background: 'rgba(255,255,255,0.8)', padding: 4, borderRadius: 4, cursor: 'grab', zIndex: 10, display: 'flex' }}>
                        <GripVertical size={14} color="#333" />
                      </div>
                      <img src={img} alt="" />
                      <button className="remove-btn" onClick={() => {
                        const g = [...product.gallery]; g.splice(i, 1); update('gallery', g);
                      }}><XIcon size={12} /></button>
                    </div>
                  ))}
                  <div className="gallery-add" onClick={() => openGalleryModal('gallery')} title="Add from Gallery">
                    <Plus size={24} />
                  </div>
                </div>
              </Field>
            </Section>
          )}

          {/* Locations */}
          {activeSection === 'locations' && (
            <Section title="Locations" desc="Select which locations this tour covers.">
              <div className="pills-grid">
                {locationsList.map((d: any) => (
                  <label key={d.id} className={`pill-check ${product.locations.includes(d.name) ? 'active' : ''}`}>
                    <input type="checkbox" hidden checked={product.locations.includes(d.name)}
                      onChange={() => {
                        const locs = product.locations.includes(d.name)
                          ? product.locations.filter((l: string) => l !== d.name)
                          : [...product.locations, d.name];
                        update('locations', locs);
                      }}
                    />
                    <MapPin size={14} /> {d.name}
                  </label>
                ))}
                {locationsList.length === 0 && <p style={{ color: '#94a3b8' }}>No locations. Add some in Admin → Manage Locations.</p>}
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

          {/* Tour Content */}
          {activeSection === 'content' && (
            <Section title="Tour Content" desc="Structured OTA-style content blocks for the PDP.">
              <div style={{ marginBottom: '2rem', padding: '1.25rem', border: '1px solid #e2e8f0', borderRadius: 16, background: '#f8fafc' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: '#1e293b', fontWeight: 700 }}>About This Activity</h3>
                <FormRow>
                  <Field label="Cancellation">
                    <input value={product.tourContent?.aboutActivity.cancellation || ''} onChange={e => update('tourContent.aboutActivity.cancellation', e.target.value)} placeholder="Free cancellation" />
                  </Field>
                  <Field label="Ticket Type">
                    <input value={product.tourContent?.aboutActivity.ticketType || ''} onChange={e => update('tourContent.aboutActivity.ticketType', e.target.value)} placeholder="Mobile ticket" />
                  </Field>
                </FormRow>
                <FormRow>
                  <Field label="Confirmation">
                    <input value={product.tourContent?.aboutActivity.confirmation || ''} onChange={e => update('tourContent.aboutActivity.confirmation', e.target.value)} placeholder="Instant confirmation" />
                  </Field>
                  <Field label="Pickup">
                    <input value={product.tourContent?.aboutActivity.pickup || ''} onChange={e => update('tourContent.aboutActivity.pickup', e.target.value)} placeholder="Pickup available from selected areas" />
                  </Field>
                </FormRow>
                <FormRow>
                  <Field label="Accessibility" full>
                    <input value={product.tourContent?.aboutActivity.accessibility || ''} onChange={e => update('tourContent.aboutActivity.accessibility', e.target.value)} placeholder="Not wheelchair accessible" />
                  </Field>
                </FormRow>
              </div>

              <div style={{ padding: '1.25rem', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: '#1e293b', fontWeight: 700 }}>Important Information Blocks</h3>
                <DynamicList label="What to Bring" items={product.tourContent?.important.whatToBring || ['']} onChange={v => update('tourContent.important.whatToBring', v)} />
                <DynamicList label="Not Allowed" items={product.tourContent?.important.notAllowed || ['']} onChange={v => update('tourContent.important.notAllowed', v)} />
                <DynamicList label="Not Suitable For" items={product.tourContent?.important.notSuitableFor || ['']} onChange={v => update('tourContent.important.notSuitableFor', v)} />
                <DynamicList label="Know Before You Go" items={product.tourContent?.important.knowBeforeYouGo || ['']} onChange={v => update('tourContent.important.knowBeforeYouGo', v)} />
              </div>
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
            <Section title="Legacy Variants" desc="Selectable booking choices should now be managed only in the dedicated Tour Options tab. This section remains visible as reference while older data is phased out.">
              <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ padding: '1rem 1.25rem', borderRadius: '18px', border: '1px solid #cbd5e1', background: '#f8fafc' }}>
                  <strong style={{ display: 'block', marginBottom: '0.4rem', color: '#0f172a' }}>Use Tour Options as the single source of truth</strong>
                  <p style={{ margin: 0, color: '#64748b', lineHeight: 1.6 }}>
                    Configure titles, descriptions, pricing, discounts, popularity, greeting language, meeting point, cancellation window, reserve-now-pay, and ordering from the Tour Options screen only.
                  </p>
                </div>
                {product.id ? (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <Link href={`/admin/tours/${product.id}/options`} className="btn btn-primary" style={{ textDecoration: 'none' }}>
                      Open Tour Options
                    </Link>
                  </div>
                ) : (
                  <p style={{ margin: 0, color: '#64748b' }}>
                    Save this tour first to access the Tour Options tab.
                  </p>
                )}
              </div>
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
                      <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 600 }}>Legacy reference</span>
                    </div>
                  </div>
                ))}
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
            <Section title="Logistics & Guides" desc="Transport and professional guide settings.">
              <FormRow>
                <Field label="Transport Type">
                  <select value={product.logistics.transport} onChange={e => update('logistics.transport', e.target.value)}>
                    <option>Boat</option><option>Bus</option><option>Walking</option><option>Van</option><option>Mixed</option>
                  </select>
                </Field>
              </FormRow>

              <div style={{ marginTop: '2rem', padding: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#f8fafc' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#1e293b', fontWeight: 600 }}>Professional Guide Options</h3>

                {/* Question 1 */}
                <div style={{ marginBottom: '2rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>Do you offer in-person, audio or written guides?</label>
                  <div style={{ display: 'flex', gap: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="radio" name="hasGuides" checked={product.guideInfo?.hasGuides === true}
                            onChange={() => update('guideInfo.hasGuides', true)} />
                      Yes
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="radio" name="hasGuides" checked={product.guideInfo?.hasGuides === false}
                            onChange={() => update('guideInfo.hasGuides', false)} />
                      No
                    </label>
                  </div>
                </div>

                {product.guideInfo?.hasGuides && (
                  <>
                    {/* Question 2 */}
                    <div style={{ marginBottom: '2rem' }}>
                      <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>Are your in-person guides official or independent?</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                          <input type="radio" name="inPersonType" checked={product.guideInfo.inPersonType === 'OFFICIAL'}
                                onChange={() => update('guideInfo.inPersonType', 'OFFICIAL')} />
                          Official
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                          <input type="radio" name="inPersonType" checked={product.guideInfo.inPersonType === 'INDEPENDENT'}
                                onChange={() => update('guideInfo.inPersonType', 'INDEPENDENT')} />
                          Independent
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                          <input type="radio" name="inPersonType" checked={product.guideInfo.inPersonType === 'NONE'}
                                onChange={() => update('guideInfo.inPersonType', 'NONE')} />
                          I do not have in-person guides
                        </label>
                      </div>
                    </div>

                    {/* Question 3: Table */}
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, marginBottom: '1rem', color: '#475569' }}>What type of guide is included?</label>
                      
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '1rem', background: 'white', borderRadius: 8, overflow: 'hidden' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#f1f5f9' }}>
                              <th style={{ textAlign: 'left', padding: '1rem', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>Languages</th>
                              <th style={{ padding: '1rem', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                                  In-person
                                </div>
                              </th>
                              <th style={{ padding: '1rem', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 9 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>
                                  Audio
                                </div>
                              </th>
                              <th style={{ padding: '1rem', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                                  Written
                                </div>
                              </th>
                              <th style={{ padding: '1rem', width: '40px' }}></th>
                            </tr>
                          </thead>
                          <tbody>
                            {product.guideInfo.supportedLangs.map((lang, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                <td style={{ textAlign: 'left', padding: '1rem', color: '#334155' }}>{lang.language}</td>
                                <td style={{ padding: '1rem' }}>
                                  <input type="checkbox" checked={lang.inPerson} disabled={product.guideInfo?.inPersonType === 'NONE'}
                                        onChange={e => {
                                          const newLangs = [...(product.guideInfo?.supportedLangs || [])];
                                          newLangs[idx].inPerson = e.target.checked;
                                          update('guideInfo.supportedLangs', newLangs);
                                        }} style={{ width: 18, height: 18, accentColor: '#0f766e', cursor: 'pointer' }} />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                  <input type="checkbox" checked={lang.audio}
                                        onChange={e => {
                                          const newLangs = [...(product.guideInfo?.supportedLangs || [])];
                                          newLangs[idx].audio = e.target.checked;
                                          update('guideInfo.supportedLangs', newLangs);
                                        }} style={{ width: 18, height: 18, accentColor: '#0f766e', cursor: 'pointer' }} />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                  <input type="checkbox" checked={lang.written}
                                        onChange={e => {
                                          const newLangs = [...(product.guideInfo?.supportedLangs || [])];
                                          newLangs[idx].written = e.target.checked;
                                          update('guideInfo.supportedLangs', newLangs);
                                        }} style={{ width: 18, height: 18, accentColor: '#0f766e', cursor: 'pointer' }} />
                                </td>
                                <td style={{ padding: '0.5rem' }}>
                                  <button className="btn-icon delete" type="button" onClick={() => {
                                    const newLangs = product.guideInfo?.supportedLangs.filter((_, i) => i !== idx);
                                    update('guideInfo.supportedLangs', newLangs);
                                  }} style={{ background: 'transparent', color: '#94a3b8', border: 'none' }}>
                                    <XIcon size={18} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Add Language Dropdown */}
                      <div style={{ marginTop: '0.5rem' }}>
                        <select 
                          value=""
                          onChange={(e) => {
                            if (!e.target.value) return;
                            const alreadyExists = product.guideInfo?.supportedLangs.some(l => l.language === e.target.value);
                            if (alreadyExists) return toast('Language already added', 'error');
                            const newLangs = [...(product.guideInfo?.supportedLangs || []), { language: e.target.value, inPerson: false, audio: true, written: true }];
                            update('guideInfo.supportedLangs', newLangs);
                          }}
                          style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', color: '#475569', fontSize: '0.95rem', cursor: 'pointer' }}
                        >
                          <option value="" disabled>Add another language v</option>
                          {['English', 'Spanish', 'French', 'German', 'Italian', 'Arabic', 'Russian', 'Turkish', 'Chinese (Simplified)', 'Greek', 'Romanian', 'Portuguese', 'Japanese'].map(l => (
                            <option key={l} value={l}>{l}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </Section>
          )}

          {/* Meeting & Pickup */}
          {activeSection === 'meeting' && (
            <Section title="Tell us how and where you meet your travelers" desc="Meeting points and pickup rules">
              <Field label="How do you meet your travelers?" full>
                <select 
                  value={product.meetingInfo?.meetingType} 
                  onChange={e => update('meetingInfo.meetingType', e.target.value)}
                  style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  <option value="PICKUP_ONLY">We pick up all travelers</option>
                  <option value="MEET_AT_POINT">No, we meet all travelers at a meeting point</option>
                  <option value="MEET_OR_PICKUP">We can pick them up or meet them at a meeting point</option>
                </select>
              </Field>

              {(product.meetingInfo?.meetingType === 'PICKUP_ONLY' || product.meetingInfo?.meetingType === 'MEET_OR_PICKUP') && (
                <div style={{ marginTop: '2rem', padding: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#f8fafc' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#1e293b', fontWeight: 600 }}>Now tell us where you pick up travelers</h3>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>Do you pickup from general areas?</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="radio" checked={product.meetingInfo.pickupGeneralAreas === true} onChange={() => update('meetingInfo.pickupGeneralAreas', true)} /> Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="radio" checked={product.meetingInfo.pickupGeneralAreas === false} onChange={() => update('meetingInfo.pickupGeneralAreas', false)} /> No
                      </label>
                    </div>
                  </div>

                  {product.meetingInfo.pickupGeneralAreas && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>Enter any specific locations you pick up from ⚠</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        {['Hotel', 'Port', 'Airport', 'Other'].map(loc => (
                          <label key={loc} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={product.meetingInfo?.pickupSpecificLocs.includes(loc)} 
                                  onChange={e => {
                                    const locs = e.target.checked 
                                      ? [...(product.meetingInfo?.pickupSpecificLocs || []), loc]
                                      : (product.meetingInfo?.pickupSpecificLocs || []).filter((l: string) => l !== loc);
                                    update('meetingInfo.pickupSpecificLocs', locs);
                                  }} /> {loc}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={product.meetingInfo?.allowCustomPickup} onChange={e => update('meetingInfo.allowCustomPickup', e.target.value)} />
                      Allow travelers to specify their own pickup point
                    </label>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>How long before departure does your pickup start?</label>
                    <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '300px' }}>
                      <input type="number" style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                            value={product.meetingInfo?.pickupStartValue} onChange={e => update('meetingInfo.pickupStartValue', Number(e.target.value))} />
                      <select style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                            value={product.meetingInfo?.pickupStartUnit} onChange={e => update('meetingInfo.pickupStartUnit', e.target.value)}>
                        <option value="minutes">minutes</option>
                        <option value="hours">hours</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <Field label="Add any additional pickup details you'd like travelers to know (Optional)" full>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', display: 'block', marginBottom: 4 }}>This will be displayed on both the product page and travelers' tickets.</span>
                      <textarea rows={4} value={product.meetingInfo?.pickupDetails} onChange={e => update('meetingInfo.pickupDetails', e.target.value)} placeholder="E.g. how to find the pickup location, how travelers can find you." />
                    </Field>
                  </div>
                </div>
              )}

              {(product.meetingInfo?.meetingType === 'MEET_AT_POINT' || product.meetingInfo?.meetingType === 'MEET_OR_PICKUP') && (
                <div style={{ marginTop: '2rem', padding: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#f8fafc' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#1e293b', fontWeight: 600 }}>Now tell us where you meet travelers</h3>
                  
                  {product.meetingInfo?.meetingPoints.map((mp, idx) => (
                    <div key={idx} style={{ padding: '1.5rem', background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e', fontWeight: 600 }}>
                          <MapPin size={18} /> Meeting Point
                        </div>
                        <button className="btn-icon delete" type="button" onClick={() => {
                          const newPoints = product.meetingInfo?.meetingPoints.filter((_, i) => i !== idx);
                          update('meetingInfo.meetingPoints', newPoints);
                        }}><Trash2 size={16} /></button>
                      </div>
                      
                      <input style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '1rem' }}
                            value={mp.address} onChange={e => {
                              const points = [...(product.meetingInfo?.meetingPoints || [])];
                              points[idx].address = e.target.value;
                              update('meetingInfo.meetingPoints', points);
                            }} placeholder="Search address or enter name..." />
                            
                      <textarea style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} rows={4}
                            value={mp.instructions} onChange={e => {
                              const points = [...(product.meetingInfo?.meetingPoints || [])];
                              points[idx].instructions = e.target.value;
                              update('meetingInfo.meetingPoints', points);
                            }} placeholder="*Please check in at our office next to the pier..." />
                    </div>
                  ))}

                  <button type="button" onClick={() => {
                    const points = [...(product.meetingInfo?.meetingPoints || []), { address: `Meeting Point ${(product.meetingInfo?.meetingPoints || []).length + 1}`, instructions: '', lat: 41.0337, lng: 28.9921 }];
                    update('meetingInfo.meetingPoints', points);
                  }} style={{ background: 'transparent', color: '#0f766e', border: 'none', fontWeight: 600, cursor: 'pointer', padding: 0 }}>+ Add a meeting point manually</button>
                  
                  <div style={{ marginTop: '2.5rem' }}>
                    <h4 style={{ fontSize: '1.05rem', color: '#1e293b', marginBottom: '0.5rem' }}>Set Location on Map</h4>
                    <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>Click anywhere on the map to instantly drop a new meeting point.</p>
                    <div ref={meetingMapContainerRef} style={{ height: 350, borderRadius: 16, border: '2px solid #eef2f6', background: '#f8fafc' }} />
                  </div>

                  <div style={{ marginTop: '2rem', marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.8rem', color: '#475569' }}>Does this tour end back at the meeting point(s)?</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="radio" checked={product.meetingInfo?.endAtMeetingPoint === true} onChange={() => update('meetingInfo.endAtMeetingPoint', true)} /> Yes
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="radio" checked={product.meetingInfo?.endAtMeetingPoint === false} onChange={() => update('meetingInfo.endAtMeetingPoint', false)} /> No
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </Section>
          )}

          {activeSection === 'extras' && (
            <div className="section-card">
              <h3 className="section-card-title">Extras & Addons</h3>

              {/* OTA Price */}
              <div className="form-row-2col">
                <div className="field-group">
                  <label className="field-label">OTA Price (GetYourGuide ref.)</label>
                  <input type="number" className="field-input" value={product.otaPrice || ''} onChange={e => setProduct(p => ({ ...p, otaPrice: parseFloat(e.target.value) || 0 }))} placeholder="e.g. 89.99" />
                </div>
                <div className="field-group">
                  <label className="field-label">Custom Tag</label>
                  <input type="text" className="field-input" value={product.customTag || ''} onChange={e => setProduct(p => ({ ...p, customTag: e.target.value }))} placeholder="e.g. Best Seller, Hot Deal" />
                </div>
              </div>

              {/* Important Info */}
              <div className="field-group" style={{ marginTop: '1.5rem' }}>
                <label className="field-label">Important Info (for travelers)</label>
                {(product.importantInfo || ['']).map((info, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input className="field-input" value={info} onChange={e => {
                      const arr = [...(product.importantInfo || [''])];
                      arr[i] = e.target.value;
                      setProduct(p => ({ ...p, importantInfo: arr }));
                    }} placeholder="e.g. Bring your passport" />
                    {(product.importantInfo || []).length > 1 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProduct(p => ({ ...p, importantInfo: (p.importantInfo || []).filter((_, j) => j !== i) }))}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProduct(p => ({ ...p, importantInfo: [...(p.importantInfo || []), ''] }))}>
                  <Plus size={14} /> Add Info
                </button>
              </div>

              {/* Booking Questions */}
              <div className="field-group" style={{ marginTop: '1.5rem' }}>
                <label className="field-label">Booking Questions</label>
                {(product.bookingQuestions || []).map((q, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                    <input className="field-input" value={q.question} onChange={e => {
                      const arr = [...(product.bookingQuestions || [])];
                      arr[i] = { ...arr[i], question: e.target.value };
                      setProduct(p => ({ ...p, bookingQuestions: arr }));
                    }} placeholder="e.g. Any dietary requirements?" style={{ flex: 1 }} />
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      <input type="checkbox" checked={q.required} onChange={e => {
                        const arr = [...(product.bookingQuestions || [])];
                        arr[i] = { ...arr[i], required: e.target.checked };
                        setProduct(p => ({ ...p, bookingQuestions: arr }));
                      }} /> Required
                    </label>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProduct(p => ({ ...p, bookingQuestions: (p.bookingQuestions || []).filter((_, j) => j !== i) }))}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProduct(p => ({ ...p, bookingQuestions: [...(p.bookingQuestions || []), { question: '', required: false }] }))}>
                  <Plus size={14} /> Add Question
                </button>
              </div>

              {/* Addons */}
              <div className="field-group" style={{ marginTop: '1.5rem' }}>
                <label className="field-label">Legacy Add-on Services</label>
                <div style={{ padding: '1rem 1.25rem', borderRadius: '18px', border: '1px solid #cbd5e1', background: '#f8fafc' }}>
                  <p style={{ margin: 0, color: '#64748b', lineHeight: 1.6 }}>
                    This editor no longer writes selectable services to the tour record. Manage all customer-facing booking choices from the dedicated Tour Options tab so the storefront has a single source of truth.
                  </p>
                </div>
                {product.addons && product.addons.length > 0 && (
                  <div style={{ marginTop: '0.75rem', display: 'grid', gap: '0.5rem' }}>
                    {product.addons.map((addon, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.85rem 1rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: 'white' }}>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{addon.label || `Legacy add-on ${i + 1}`}</span>
                        <span style={{ color: '#64748b' }}>
                          €{addon.price || 0}{addon.perPerson ? ' / person' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {product.id ? (
                  <div style={{ marginTop: '0.75rem' }}>
                    <Link href={`/admin/tours/${product.id}/options`} className="btn btn-outline" style={{ textDecoration: 'none' }}>
                      Open Tour Options
                    </Link>
                  </div>
                ) : (
                  <p style={{ margin: '0.75rem 0 0', color: '#64748b' }}>
                    Save this tour first to access the Tour Options tab.
                  </p>
                )}
              </div>
            </div>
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
                        <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '1rem' }}>
                      Combo Tour functionality allows you to select several individual tours and offer them as a single bookable product.
                    </p>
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

      {/* Gallery Selector Modal */}
      {isGalleryModalOpen && (
        <div className="gallery-modal-overlay" onClick={() => setIsGalleryModalOpen(false)}>
          <div className="gallery-modal" onClick={e => e.stopPropagation()}>
            <div className="gm-header">
              <h3>Select {galleryModalMode === 'main' ? 'Main Image' : 'Gallery Images'}</h3>
              <button className="gm-close" onClick={() => setIsGalleryModalOpen(false)}><XIcon size={24} /></button>
            </div>
            <div className="gm-body">
              {galleryItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                  <ImageIcon size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                  <p>No images found in your Global Gallery.</p>
                  <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => router.push('/admin/add-gallery')}>
                    Go to Gallery Manager
                  </button>
                </div>
              ) : (
                <div className="gm-grid">
                  {galleryItems.map((img: any) => {
                    const isSelected = galleryModalMode === 'main' 
                      ? product.mainImage === img.url 
                      : product.gallery.includes(img.url);
                    
                    return (
                      <div 
                        key={img.id} 
                        className={`gm-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleGallerySelect(img.url)}
                      >
                        <img src={img.url} alt={img.alt} className="gm-img" />
                        <div className="gm-info">{img.alt}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="gm-footer">
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                {galleryModalMode === 'gallery' ? 'Click multiple images to add them. Close when done.' : 'Click an image to select it.'}
              </span>
              <button className="gm-btn primary" onClick={() => setIsGalleryModalOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-components
function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', border: '1px solid #e2e8f0', marginBottom: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px', letterSpacing: '-0.01em' }}>{title}</h2>
      <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: 1.5 }}>{desc}</p>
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
            <div className="dl-bullet" />
            <input value={item} onChange={e => {
              const copy = [...items]; copy[i] = e.target.value; onChange(copy);
            }} placeholder={`Enter ${label.toLowerCase()} detail...`} />
            {items.length > 1 && (
              <button className="btn-icon delete" onClick={() => onChange(items.filter((_, j) => j !== i))} title="Remove">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        <button className="btn btn-outline" style={{ marginTop: '0.5rem', padding: '0.75rem', fontSize: '0.85rem', width: 'auto', alignSelf: 'flex-start' }}
          onClick={() => onChange([...items, ''])}
        ><Plus size={16} /> Add another item</button>
      </div>
    </div>
  );
}

function ToggleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontSize: '0.95rem', fontWeight: 600, color: '#334155' }}>
      <div onClick={() => onChange(!checked)} style={{
        width: '48px', height: '26px', borderRadius: '13px', padding: '3px',
        background: checked ? 'var(--primary)' : '#cbd5e1',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', cursor: 'pointer',
        boxShadow: checked ? 'inset 0 2px 4px rgba(0,0,0,0.1)' : 'inset 0 2px 4px rgba(0,0,0,0.05)',
      }}>
        <div style={{
          width: '20px', height: '20px', borderRadius: '50%', background: 'white',
          transform: checked ? 'translateX(22px)' : 'translateX(0)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
        }} />
      </div>
      {label}
    </label>
  );
}
