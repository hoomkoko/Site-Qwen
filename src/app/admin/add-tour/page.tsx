'use client';

import React, { useEffect, useState, useRef, useCallback, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { toursApi, galleryApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { useI18n } from '@/context/I18nContext';
import { GoogleMapsProvider } from '@/components/maps/GoogleMapWrapper';
import AdminItineraryMap from '@/components/maps/AdminItineraryMap';
import AdminMeetingMap from '@/components/maps/AdminMeetingMap';
import {
  ArrowLeft,
  Save,
  Copy,
  Eye,
  Plus,
  Trash2,
  X as XIcon,
  GripVertical,
  MapPin,
  ChevronRight,
  Image as ImageIcon,
  Play,
  Edit3,
  Check,
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface ProductState {
  id: string | null;
  status: string;
  title: string;
  slug: string;
  refCode: string;
  category: string;
  basePrice: number;
  duration: string;
  pricingType: 'PER_PERSON' | 'PER_HOUR';
  basePriceDiscount: number;
  adultPrice: number;
  adultDiscount: number;
  childPrice: number;
  childDiscount: number;
  infantPrice: number;
  infantDiscount: number;
  shortDesc: string;
  fullDesc: string;
  videoUrl: string;
  mainImage: string;
  gallery: string[];
  locations: string[];
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  rules: { notSuitable: string[]; petPolicy: string; refundPolicy: string; knowBefore: string };
  itinerary: {
    title: string;
    type: string;
    description: string;
    info?: string;
    duration: string;
    lat: number;
    lng: number;
  }[];
  logistics: { transport: string; guide: string; guideLangs: string };
  business: {
    commAmir: string;
    commAziz: string;
    viatorId: string;
    gygId: string;
    seasonMode: string;
  };
  isGroupCombo?: boolean;
  comboTourIds?: number[];
  verticalVideo?: string; // New field for vertical video URLs
  customTag?: string; // New field for promotional badge
  isFeatured?: boolean;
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
    meetingPoints: {
      address: string;
      instructions: string;
      lat: number;
      lng: number;
      mapUrl?: string;
    }[];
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

function serializeProductSnapshot(product: ProductState) {
  return JSON.stringify(product);
}

const defaultState = (): ProductState => ({
  id: null,
  status: 'active',
  title: '',
  slug: '',
  refCode: '',
  category: 'yacht',
  basePrice: 0,
  pricingType: 'PER_PERSON',
  customTag: '',
  isFeatured: false,
  basePriceDiscount: 0,
  adultPrice: 0,
  adultDiscount: 0,
  childPrice: 0,
  childDiscount: 0,
  infantPrice: 0,
  infantDiscount: 0,
  duration: '2h',
  shortDesc: '',
  fullDesc: '',
  videoUrl: '',
  verticalVideo: '',
  mainImage: '',
  gallery: [],
  locations: [],
  highlights: [''],
  inclusions: [''],
  exclusions: [''],
  rules: {
    notSuitable: [],
    petPolicy: 'Not Allowed',
    refundPolicy: 'Free Cancellation up to 24h',
    knowBefore: '',
  },
  itinerary: [],
  logistics: { transport: 'Boat', guide: 'Live Guide', guideLangs: 'English, Turkish' },
  business: { commAmir: '', commAziz: '', viatorId: '', gygId: '', seasonMode: 'year-round' },
  isGroupCombo: false,
  comboTourIds: [],
  guideInfo: {
    hasGuides: true,
    inPersonType: 'NONE',
    supportedLangs: [{ language: 'English', inPerson: true, audio: true, written: false }],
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
  { title: 'Basics', items: ['basic'] },
  { title: 'Media', items: ['media'] },
  { title: 'Content', items: ['description', 'locations', 'highlights', 'content', 'rules'] },
  { title: 'Itinerary', items: ['itinerary'] },
  { title: 'Guides & Meeting', items: ['logistics', 'meeting'] },
  { title: 'Booking Setup', items: ['booking'] },
  { title: 'Operations / OTA', items: ['operations'] },
  { title: 'SEO / Publish', items: ['visibility'] },
];

const sectionLabels: Record<string, string> = {
  basic: 'Basics & Pricing',
  description: 'Description',
  media: 'Media & Gallery',
  locations: 'Locations',
  highlights: 'Highlights & Lists',
  content: 'Tour Content',
  rules: 'Rules & Policies',
  booking: 'Booking Setup',
  operations: 'Operations / OTA',
  visibility: 'SEO / Publish',
  itinerary: 'Route & Itinerary',
  logistics: 'Logistics',
  meeting: 'Meeting & Pickup',
};

export default function AddTourPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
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

  // Gallery Modal State
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galleryModalMode, setGalleryModalMode] = useState<'main' | 'gallery'>('main');
  const [galleryItems, setGalleryItems] = useState<any[]>([]);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  // Gallery alt-text editing: maps image URL → { id, alt } from GalleryImage records
  const [galleryMeta, setGalleryMeta] = useState<Record<string, { id: string; alt: string }>>({});
  const [editingGalleryAlt, setEditingGalleryAlt] = useState<string | null>(null);
  const [editingGalleryAltValue, setEditingGalleryAltValue] = useState('');

  const [availableTours, setAvailableTours] = useState<any[]>([]);
  const [locationsList, setLocationsList] = useState<any[]>([]);
  const [tourOptionsCount, setTourOptionsCount] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const lastSavedSnapshotRef = useRef('');
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentSavedTour = availableTours.find((t: any) => t.id === product.id);
  const featuredCount =
    availableTours.filter((t: any) => t.isFeatured).length +
    ((product.isFeatured ? 1 : 0) - (currentSavedTour?.isFeatured ? 1 : 0));

  /** Preload gallery metadata for images already on the tour (edit mode) */
  const loadGalleryMeta = useCallback(async () => {
    try {
      const res = await galleryApi.list({ limit: '1000' });
      const raw = res.images || [];
      const meta: Record<string, { id: string; alt: string }> = {};
      for (const img of raw) {
        const url = img.url || '';
        if (url) meta[url] = { id: img.id, alt: img.alt || '' };
      }
      setGalleryMeta(meta);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) return;

    // Load reference data
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      locationsApi.list().catch(() => []),
    ]).then(([toursRes, locsRes]: any[]) => {
      setAvailableTours(toursRes.tours || []);
      setLocationsList(Array.isArray(locsRes) ? locsRes : locsRes.locations || []);
    });

    const editId = params.get('id');
    if (!editId && !lastSavedSnapshotRef.current) {
      lastSavedSnapshotRef.current = serializeProductSnapshot(defaultState());
      setSaveStatus('saved');
    }
    if (editId) {
      fetch(`/api/admin/tours/${editId}/options`, { credentials: 'include' })
        .then((r) => r.json())
        .then((d) => setTourOptionsCount(Array.isArray(d) ? d.length : (d.options?.length ?? 0)))
        .catch(() => {});
      toursApi
        .get(editId)
        .then((res: any) => {
          const found = res.tour || res;
          if (found) {
            const nextProduct = {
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
              isFeatured: found.isFeatured || false,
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
            };
            setProduct(nextProduct);
            lastSavedSnapshotRef.current = serializeProductSnapshot(nextProduct);
            setSaveStatus('saved');
            // Preload gallery image metadata (alt text, names) for editing
            loadGalleryMeta();
          }
        })
        .catch(() => {
          toast('Tour not found', 'error');
        });
    }
  }, [user, isAdmin, loading, params]);

  /* Google Maps click handlers for admin */
  const handleItineraryMapClick = useCallback((lat: number, lng: number) => {
    setProduct((prev) => ({
      ...prev,
      itinerary: [
        ...prev.itinerary,
        {
          title: `Stop ${prev.itinerary.length + 1}`,
          type: 'Sightseeing',
          description: '',
          info: '',
          duration: '15 min',
          lat,
          lng,
        },
      ],
    }));
  }, []);

  const handleMeetingMapClick = useCallback((lat: number, lng: number) => {
    setProduct((prev) => {
      const mp = prev.meetingInfo?.meetingPoints || [];
      return {
        ...prev,
        meetingInfo: {
          ...(prev.meetingInfo || defaultState().meetingInfo!),
          meetingPoints: [
            ...mp,
            {
              address: `Meeting Point ${mp.length + 1}`,
              instructions: '',
              lat,
              lng,
              mapUrl: '',
            },
          ],
        },
      };
    });
  }, []);

  // Load available gallery items when needed
  const openGalleryModal = async (mode: 'main' | 'gallery') => {
    try {
      const res = await galleryApi.list({ limit: '1000' });
      const raw = res.images || res || [];
      const items = raw.map((img: any) => ({
        id: img.id,
        url: img.url || img.path || '',
        alt: img.alt || img.url?.split('/').pop() || 'image',
      }));
      setGalleryItems(items);
      // Build metadata lookup for alt-text editing
      const meta: Record<string, { id: string; alt: string }> = {};
      for (const item of items) {
        if (item.url) meta[item.url] = { id: item.id, alt: item.alt };
      }
      setGalleryMeta((prev) => ({ ...prev, ...meta }));
    } catch {
      setGalleryItems([]);
    }
    setGalleryModalMode(mode);
    setIsGalleryModalOpen(true);
  };

  const saveGalleryAlt = async (url: string) => {
    const info = galleryMeta[url];
    if (!info) return;
    try {
      await galleryApi.update(info.id, { alt: editingGalleryAltValue });
      setGalleryMeta((prev) => ({
        ...prev,
        [url]: { ...prev[url], alt: editingGalleryAltValue },
      }));
      toast('Alt text updated', 'success');
    } catch {
      toast('Failed to update alt text', 'error');
    }
    setEditingGalleryAlt(null);
  };

  const handleGallerySelect = (imgUrl: string) => {
    if (galleryModalMode === 'main') {
      update('mainImage', imgUrl);
      setIsGalleryModalOpen(false);
    } else {
      setProduct((prev) => {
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
    setProduct((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let target = copy;
      for (let i = 0; i < keys.length - 1; i++) target = target[keys[i]];
      target[keys[keys.length - 1]] = value;
      return copy;
    });
  }, []);

  const persistTour = useCallback(
    async (
      forcedStatus?: string,
      options?: {
        silent?: boolean;
        stayOnPage?: boolean;
      }
    ) => {
      const p = product;
      const finalStatus = forcedStatus || p.status;

      let computedBasePrice = p.basePrice;
      if (p.pricingType === 'PER_PERSON') {
        computedBasePrice = Math.max(0, p.adultPrice * (1 - (p.adultDiscount || 0) / 100));
      } else {
        computedBasePrice = Math.max(0, p.basePrice * (1 - (p.basePriceDiscount || 0) / 100));
      }

      const computedSlug =
        p.slug?.trim() ||
        p.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');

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
        isFeatured: p.isFeatured || false,
        mainImage: p.mainImage,
        gallery: p.gallery,
        highlights: p.highlights.filter((h) => h.trim()),
        includes: p.inclusions.filter((i) => i.trim()),
        excludes: p.exclusions.filter((e) => e.trim()),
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
        importantInfo: (p.importantInfo || []).filter((i) => i.trim()),
        bookingQuestions: p.bookingQuestions || [],
        tourContent: p.tourContent,
      };

      try {
        let savedId = p.id;
        if (p.id) {
          await toursApi.update(String(p.id), tourData);
        } else {
          const created = await toursApi.create(tourData);
          const createdTour =
            typeof created === 'object' && created !== null && 'tour' in created
              ? created.tour
              : created;
          savedId = createdTour?.id || null;
        }
        lastSavedSnapshotRef.current = serializeProductSnapshot({ ...p, id: savedId || p.id });
        setSaveStatus('saved');
        if (!options?.silent) {
          toast(
            `Tour ${finalStatus === 'active' ? 'published' : 'saved as draft'} successfully!`,
            'success'
          );
        }
        if (options?.stayOnPage) {
          return savedId;
        }
        if (finalStatus === 'draft') {
          // Stay in editor so user can continue editing
          if (!p.id && savedId) {
            router.replace(`/admin/add-tour?id=${savedId}`);
          }
        } else {
          router.push('/admin/tours');
        }
        return savedId;
      } catch {
        setSaveStatus('unsaved');
        if (!options?.silent) {
          toast('Failed to save tour', 'error');
        }
        return null;
      }
    },
    [product, router]
  );

  const handleSave = useCallback(
    async (forcedStatus?: string) => {
      setSaveStatus('saving');
      await persistTour(forcedStatus);
    },
    [persistTour]
  );

  const productSnapshot = useMemo(() => serializeProductSnapshot(product), [product]);

  useEffect(() => {
    if (!lastSavedSnapshotRef.current) {
      return;
    }

    if (productSnapshot !== lastSavedSnapshotRef.current) {
      setSaveStatus((current) => (current === 'saving' ? current : 'unsaved'));
      return;
    }

    setSaveStatus((current) => (current === 'saving' ? current : 'saved'));
  }, [productSnapshot]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saveStatus !== 'unsaved') {
        return;
      }

      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [saveStatus]);

  useEffect(() => {
    if (!product.id || saveStatus !== 'unsaved') {
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      await persistTour(undefined, { silent: true, stayOnPage: true });
    }, 20000);

    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [persistTour, product.id, saveStatus]);

  const handleClone = () => {
    setProduct((prev) => ({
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

  if (!user || !isAdmin) return null;

  return (
    <GoogleMapsProvider>
      <div className="min-h-screen bg-slate-50 text-slate-700">
        {/* Sticky Header */}
        <header className="sticky top-0 z-[100] flex items-center justify-between gap-4 border-b border-slate-100 bg-white/90 px-8 py-5 backdrop-blur-md">
          <div className="flex items-center gap-5">
            <Link
              href="/admin/tours"
              className="flex size-[42px] shrink-0 items-center justify-center rounded-[14px] border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-50 hover:text-teal-600"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1>{product.id ? 'Edit Tour' : 'Create New Tour'}</h1>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500">
              {saveStatus === 'saving'
                ? 'Autosaving...'
                : saveStatus === 'unsaved'
                  ? 'Unsaved changes'
                  : 'All changes saved'}
            </span>
            <select
              value={product.status}
              onChange={(e) => update('status', e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold outline-none focus:border-teal-400"
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="paused">Paused</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
              onClick={handleClone}
            >
              <Copy size={16} /> Clone
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
              onClick={handlePreview}
            >
              <Eye size={16} /> Preview
            </button>
            {product.videoUrl && (
              <a
                href={product.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: '#ff3b30',
                  textDecoration: 'none',
                }}
              >
                <Play size={16} fill="currentColor" /> Watch Video
              </a>
            )}
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
              onClick={() => handleSave('draft')}
            >
              <Save size={16} /> Save Draft
            </button>
            {product.id && (
              <Link
                href={`/admin/tours/${product.id}/options`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
                style={{ textDecoration: 'none' }}
              >
                Options ({tourOptionsCount})
              </Link>
            )}
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700"
              onClick={() => handleSave('active')}
            >
              Publish
            </button>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1400px] gap-8 px-8">
          {/* Sidebar Nav */}
          <aside className="sticky top-[76px] h-[calc(100vh-76px)] w-64 shrink-0 overflow-y-auto py-6">
            {sectionGroups.map((group) => (
              <div key={group.title} className="mb-8">
                <span className="mb-2 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  {group.title}
                </span>
                {group.items.map((id) => {
                  if (id === 'itinerary' && product.isGroupCombo) return null;
                  if (id === 'options') {
                    if (!product.id) {
                      return (
                        <button
                          key={id}
                          type="button"
                          className="flex w-full cursor-not-allowed items-center justify-between rounded-xl px-4 py-3 text-sm text-slate-400 opacity-50"
                          disabled
                          title="Save the tour first to manage options"
                        >
                          {sectionLabels[id]}
                          <ChevronRight size={14} />
                        </button>
                      );
                    }
                    return (
                      <Link
                        key={id}
                        href={`/admin/tours/${product.id}/options`}
                        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm text-slate-600 no-underline transition-all hover:bg-slate-100"
                      >
                        {sectionLabels[id]}
                        <ChevronRight size={14} />
                      </Link>
                    );
                  }
                  return (
                    <button
                      key={id}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm transition-all ${activeSection === id ? 'bg-white font-bold text-teal-600 shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
                      onClick={() => setActiveSection(id)}
                    >
                      {sectionLabels[id]}
                      <ChevronRight size={14} />
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          {/* Main Editor */}
          <main className="max-w-[850px] flex-1 pt-10 pb-20">
            {/* Basic Info */}
            {activeSection === 'basic' && (
              <Section title="Basic Information" desc="Core product details.">
                <FormRow>
                  <Field label="Tour Title" full>
                    <input
                      value={product.title}
                      onChange={(e) => update('title', e.target.value)}
                      placeholder="e.g., Luxury Bosphorus Yacht Cruise"
                    />
                  </Field>
                </FormRow>
                <FormRow>
                  <Field label="Custom URL Slug (Optional)" full>
                    <input
                      value={product.slug || ''}
                      onChange={(e) => update('slug', e.target.value)}
                      placeholder="e.g. bosphorus-sunset-cruise"
                    />
                    <span
                      style={{
                        fontSize: '0.8rem',
                        color: '#666',
                        marginTop: '4px',
                        display: 'block',
                      }}
                    >
                      Leave blank to auto-generate from title. Example: /tours/your-custom-slug
                    </span>
                  </Field>
                </FormRow>
                <FormRow>
                  <Field label="Reference Code">
                    <input
                      value={product.refCode}
                      onChange={(e) => update('refCode', e.target.value)}
                      placeholder="SL-YC-001"
                    />
                  </Field>
                  <Field label="Category">
                    <select
                      value={product.category}
                      onChange={(e) => update('category', e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </FormRow>
                <FormRow>
                  <Field label="Is Group Combo?">
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={product.isGroupCombo}
                        onChange={(e) => {
                          update('isGroupCombo', e.target.checked);
                          if (!e.target.checked) update('comboTourIds', []);
                        }}
                        style={{ width: 18, height: 18 }}
                      />
                      This is a Combo Tour (Includes multiple tours)
                    </label>
                  </Field>
                  {product.isGroupCombo && (
                    <Field label="Tours Included in Combo Tour">
                      <select
                        multiple
                        value={product.comboTourIds?.map(String) || []}
                        onChange={(e) => {
                          const vals = Array.from(e.target.selectedOptions, (option) =>
                            Number(option.value)
                          );
                          update('comboTourIds', vals);
                        }}
                        style={{ height: '80px' }}
                      >
                        {availableTours
                          .filter((t: any) => t.id !== product.id)
                          .map((t: any) => (
                            <option key={t.id} value={t.id}>
                              {t.title} ({t.basePrice}€)
                            </option>
                          ))}
                      </select>
                      <small
                        style={{
                          color: '#94a3b8',
                          fontSize: '0.75rem',
                          display: 'block',
                          marginTop: '4px',
                        }}
                      >
                        Hold CMD/CTRL to select multiple
                      </small>
                    </Field>
                  )}
                </FormRow>
                <FormRow>
                  <Field label={t('pricing_type') || 'Pricing Type'}>
                    <select
                      value={product.pricingType}
                      onChange={(e) => update('pricingType', e.target.value)}
                    >
                      <option value="PER_PERSON">{t('per_person_label') || 'Per Person'}</option>
                      <option value="PER_HOUR">{t('per_hour_label') || 'Per Hour'}</option>
                    </select>
                  </Field>
                  <Field label={t('duration') || 'Duration'}>
                    <input
                      value={product.duration}
                      onChange={(e) => update('duration', e.target.value)}
                      placeholder="2h 30m"
                    />
                  </Field>
                </FormRow>

                {product.pricingType === 'PER_HOUR' ? (
                  <FormRow>
                    <Field
                      label={
                        product.isGroupCombo
                          ? 'Combo Sale Price (€)'
                          : t('base_price_hour') || 'Base Price (Per Hour) (€)'
                      }
                    >
                      <input
                        type="number"
                        value={product.basePrice}
                        onChange={(e) => update('basePrice', Number(e.target.value))}
                      />
                    </Field>
                    <Field label={(t('discount_amount') || 'Discount Amount') + ' (€)'}>
                      <input
                        type="number"
                        value={product.basePriceDiscount}
                        onChange={(e) => update('basePriceDiscount', Number(e.target.value))}
                      />
                    </Field>
                  </FormRow>
                ) : (
                  <>
                    <FormRow>
                      <Field label={(t('adult_price') || 'Adult Price') + ' (€)'}>
                        <input
                          type="number"
                          value={product.adultPrice}
                          onChange={(e) => update('adultPrice', Number(e.target.value))}
                        />
                      </Field>
                      <Field label={(t('adult_discount') || 'Adult Discount') + ' (€)'}>
                        <input
                          type="number"
                          value={product.adultDiscount}
                          onChange={(e) => update('adultDiscount', Number(e.target.value))}
                        />
                      </Field>
                    </FormRow>
                    <FormRow>
                      <Field label={(t('child_price') || 'Child Price') + ' (€)'}>
                        <input
                          type="number"
                          value={product.childPrice}
                          onChange={(e) => update('childPrice', Number(e.target.value))}
                        />
                      </Field>
                      <Field label={(t('child_discount') || 'Child Discount') + ' (€)'}>
                        <input
                          type="number"
                          value={product.childDiscount}
                          onChange={(e) => update('childDiscount', Number(e.target.value))}
                        />
                      </Field>
                    </FormRow>
                    <FormRow>
                      <Field label={(t('infant_price') || 'Infant Price') + ' (€)'}>
                        <input
                          type="number"
                          value={product.infantPrice}
                          onChange={(e) => update('infantPrice', Number(e.target.value))}
                        />
                      </Field>
                      <Field label={(t('infant_discount') || 'Infant Discount') + ' (€)'}>
                        <input
                          type="number"
                          value={product.infantDiscount}
                          onChange={(e) => update('infantDiscount', Number(e.target.value))}
                        />
                      </Field>
                    </FormRow>
                  </>
                )}
                <FormRow>
                  <Field label="Short Description" full>
                    <textarea
                      value={product.shortDesc}
                      onChange={(e) => update('shortDesc', e.target.value)}
                      rows={1}
                      placeholder="Brief one-liner…"
                    />
                  </Field>
                </FormRow>
              </Section>
            )}

            {/* Description */}
            {activeSection === 'description' && (
              <Section title="Full Description" desc="Detailed tour description and video.">
                <Field label="Full Description" full>
                  <textarea
                    value={product.fullDesc}
                    onChange={(e) => update('fullDesc', e.target.value)}
                    rows={12}
                    placeholder="Describe the tour experience in detail…"
                  />
                </Field>
                <Field label="Video URL (optional)" full>
                  <input
                    value={product.videoUrl}
                    onChange={(e) => update('videoUrl', e.target.value)}
                    placeholder="https://youtube.com/..."
                  />
                </Field>
              </Section>
            )}

            {/* Media & Gallery */}
            {activeSection === 'media' && (
              <Section title="Media & Gallery" desc="Main image and photo gallery.">
                <Field label="Main Image" full>
                  <div className="">
                    {product.mainImage ? (
                      <div className="">
                        <div className="relative w-full">
                          <Image
                            src={product.mainImage}
                            alt={galleryMeta[product.mainImage]?.alt || 'Main image'}
                            width={800}
                            height={450}
                            style={{
                              width: '100%',
                              height: 'auto',
                              maxHeight: '350px',
                              objectFit: 'cover',
                              borderRadius: '16px',
                              border: '1px solid #e2e8f0',
                            }}
                            unoptimized
                          />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginTop: '0.75rem',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[0.82rem] font-semibold text-slate-600 hover:bg-slate-50"
                            onClick={() => openGalleryModal('main')}
                          >
                            Change Image
                          </button>
                          <button
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[0.82rem] font-semibold text-red-600 hover:bg-red-100"
                            onClick={() => update('mainImage', '')}
                          >
                            <XIcon size={14} /> Remove
                          </button>
                          {galleryMeta[product.mainImage] && (
                            <span
                              style={{ fontSize: '0.8rem', color: '#64748b', marginLeft: 'auto' }}
                            >
                              Alt: {galleryMeta[product.mainImage]?.alt || '(none)'}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition-colors hover:border-teal-400 hover:bg-teal-50 hover:text-teal-600"
                        onClick={() => openGalleryModal('main')}
                      >
                        <ImageIcon size={32} />
                        <span>Select Main Image</span>
                        <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                          Browse Global Gallery
                        </span>
                      </div>
                    )}
                  </div>
                </Field>
                <Field label="Vertical Video URL (Optional)" full>
                  <div style={{ marginBottom: '0.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                    Add a YouTube Shorts or direct MP4 link for an engaging vertical video gallery
                    view.
                  </div>
                  <input
                    type="text"
                    value={product.verticalVideo || ''}
                    onChange={(e) => update('verticalVideo', e.target.value)}
                    placeholder="https://youtube.com/shorts/... or https://.../video.mp4"
                  />
                </Field>
                <Field label="Gallery Images" full>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-5">
                    {product.gallery.map((img, i) => {
                      const meta = galleryMeta[img];
                      const isEditing = editingGalleryAlt === img;
                      return (
                        <div key={i} className="">
                          <div
                            className="group relative aspect-square cursor-pointer overflow-hidden rounded-[14px] border border-slate-200 shadow-sm transition-transform hover:scale-[1.03]"
                            style={{ position: 'relative', opacity: draggedIdx === i ? 0.5 : 1 }}
                            draggable
                            onDragStart={(e) => handleDragStart(e, i)}
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDrop(e, i)}
                          >
                            <div className="absolute top-1.5 left-1.5 z-10 flex cursor-grab rounded bg-white/80 p-1">
                              <GripVertical size={14} color="#333" />
                            </div>
                            <Image
                              src={img}
                              alt={meta?.alt || ''}
                              fill
                              style={{ objectFit: 'cover' }}
                              unoptimized
                            />
                            <button
                              className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-black/70 text-white transition-all hover:scale-110 hover:bg-red-500"
                              onClick={() => {
                                const g = [...product.gallery];
                                g.splice(i, 1);
                                update('gallery', g);
                              }}
                            >
                              <XIcon size={12} />
                            </button>
                          </div>
                          {/* Alt text display / edit */}
                          <div
                            style={{
                              marginTop: '0.35rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              minHeight: '24px',
                            }}
                          >
                            {isEditing ? (
                              <>
                                <input
                                  type="text"
                                  value={editingGalleryAltValue}
                                  onChange={(e) => setEditingGalleryAltValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveGalleryAlt(img);
                                    if (e.key === 'Escape') setEditingGalleryAlt(null);
                                  }}
                                  autoFocus
                                  style={{
                                    flex: 1,
                                    fontSize: '0.75rem',
                                    padding: '2px 6px',
                                    borderRadius: 6,
                                    border: '1px solid #cbd5e1',
                                    outline: 'none',
                                  }}
                                  placeholder="Alt text..."
                                />
                                <button
                                  onClick={() => saveGalleryAlt(img)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#16a34a',
                                    padding: 0,
                                    display: 'flex',
                                  }}
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  onClick={() => setEditingGalleryAlt(null)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#94a3b8',
                                    padding: 0,
                                    display: 'flex',
                                  }}
                                >
                                  <XIcon size={14} />
                                </button>
                              </>
                            ) : (
                              <>
                                <span
                                  style={{
                                    flex: 1,
                                    fontSize: '0.72rem',
                                    color: '#64748b',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {meta?.alt || img.split('/').pop() || 'image'}
                                </span>
                                {meta && (
                                  <button
                                    onClick={() => {
                                      setEditingGalleryAlt(img);
                                      setEditingGalleryAltValue(meta.alt || '');
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      cursor: 'pointer',
                                      color: '#94a3b8',
                                      padding: 0,
                                      display: 'flex',
                                      flexShrink: 0,
                                    }}
                                    title="Edit alt text"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div
                      className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition-colors hover:border-teal-400 hover:bg-teal-50 hover:text-teal-600"
                      onClick={() => openGalleryModal('gallery')}
                      title="Add from Gallery"
                    >
                      <Plus size={24} />
                    </div>
                  </div>
                </Field>
              </Section>
            )}

            {/* Locations */}
            {activeSection === 'locations' && (
              <Section title="Locations" desc="Select which locations this tour covers.">
                <div className="flex flex-wrap gap-3.5">
                  {locationsList.map((d: any) => (
                    <label
                      key={d.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-[30px] border px-5 py-2.5 text-sm font-medium transition-all ${product.locations.includes(d.name) ? 'border-teal-500 bg-teal-500 text-white shadow-md' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'}`}
                    >
                      <input
                        type="checkbox"
                        hidden
                        checked={product.locations.includes(d.name)}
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
                  {locationsList.length === 0 && (
                    <p style={{ color: '#94a3b8' }}>
                      No locations. Add some in Admin → Manage Locations.
                    </p>
                  )}
                </div>
              </Section>
            )}

            {/* Highlights / Inclusions / Exclusions */}
            {activeSection === 'highlights' && (
              <Section title="Highlights & Lists" desc="What makes this tour special.">
                <DynamicList
                  label="Highlights"
                  items={product.highlights}
                  onChange={(v) => update('highlights', v)}
                />
                <DynamicList
                  label="Inclusions"
                  items={product.inclusions}
                  onChange={(v) => update('inclusions', v)}
                />
                <DynamicList
                  label="Exclusions"
                  items={product.exclusions}
                  onChange={(v) => update('exclusions', v)}
                />
              </Section>
            )}

            {/* Tour Content */}
            {activeSection === 'content' && (
              <Section title="Tour Content" desc="Structured OTA-style content blocks for the PDP.">
                <div
                  style={{
                    marginBottom: '2rem',
                    padding: '1.25rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: 16,
                    background: '#f8fafc',
                  }}
                >
                  <h3
                    style={{
                      fontSize: '1rem',
                      marginBottom: '1rem',
                      color: '#1e293b',
                      fontWeight: 700,
                    }}
                  >
                    About This Activity
                  </h3>
                  <FormRow>
                    <Field label="Cancellation">
                      <input
                        value={product.tourContent?.aboutActivity.cancellation || ''}
                        onChange={(e) =>
                          update('tourContent.aboutActivity.cancellation', e.target.value)
                        }
                        placeholder="Free cancellation"
                      />
                    </Field>
                    <Field label="Ticket Type">
                      <input
                        value={product.tourContent?.aboutActivity.ticketType || ''}
                        onChange={(e) =>
                          update('tourContent.aboutActivity.ticketType', e.target.value)
                        }
                        placeholder="Mobile ticket"
                      />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label="Confirmation">
                      <input
                        value={product.tourContent?.aboutActivity.confirmation || ''}
                        onChange={(e) =>
                          update('tourContent.aboutActivity.confirmation', e.target.value)
                        }
                        placeholder="Instant confirmation"
                      />
                    </Field>
                    <Field label="Pickup">
                      <input
                        value={product.tourContent?.aboutActivity.pickup || ''}
                        onChange={(e) => update('tourContent.aboutActivity.pickup', e.target.value)}
                        placeholder="Pickup available from selected areas"
                      />
                    </Field>
                  </FormRow>
                  <FormRow>
                    <Field label="Accessibility" full>
                      <input
                        value={product.tourContent?.aboutActivity.accessibility || ''}
                        onChange={(e) =>
                          update('tourContent.aboutActivity.accessibility', e.target.value)
                        }
                        placeholder="Not wheelchair accessible"
                      />
                    </Field>
                  </FormRow>
                </div>

                <div
                  style={{
                    padding: '1.25rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: 16,
                    background: '#fff',
                  }}
                >
                  <h3
                    style={{
                      fontSize: '1rem',
                      marginBottom: '1rem',
                      color: '#1e293b',
                      fontWeight: 700,
                    }}
                  >
                    Important Information Blocks
                  </h3>
                  <DynamicList
                    label="What to Bring"
                    items={product.tourContent?.important.whatToBring || ['']}
                    onChange={(v) => update('tourContent.important.whatToBring', v)}
                  />
                  <DynamicList
                    label="Not Allowed"
                    items={product.tourContent?.important.notAllowed || ['']}
                    onChange={(v) => update('tourContent.important.notAllowed', v)}
                  />
                  <DynamicList
                    label="Not Suitable For"
                    items={product.tourContent?.important.notSuitableFor || ['']}
                    onChange={(v) => update('tourContent.important.notSuitableFor', v)}
                  />
                  <DynamicList
                    label="Know Before You Go"
                    items={product.tourContent?.important.knowBeforeYouGo || ['']}
                    onChange={(v) => update('tourContent.important.knowBeforeYouGo', v)}
                  />
                </div>
              </Section>
            )}

            {/* Rules */}
            {activeSection === 'rules' && (
              <Section title="Rules & Policies" desc="Suitability, refund, and general policies.">
                <Field label="Pet Policy" full>
                  <select
                    value={product.rules.petPolicy}
                    onChange={(e) => update('rules.petPolicy', e.target.value)}
                  >
                    <option>Not Allowed</option>
                    <option>Small Pets Allowed</option>
                    <option>All Pets Welcome</option>
                  </select>
                </Field>
                <Field label="Refund Policy" full>
                  <input
                    value={product.rules.refundPolicy}
                    onChange={(e) => update('rules.refundPolicy', e.target.value)}
                  />
                </Field>
                <Field label="Know Before You Go" full>
                  <textarea
                    value={product.rules.knowBefore}
                    onChange={(e) => update('rules.knowBefore', e.target.value)}
                    rows={4}
                  />
                </Field>
                <Field label="Not Suitable For" full>
                  <div className="flex flex-wrap gap-5">
                    {[
                      'Pregnant Women',
                      'Heart Conditions',
                      'Wheelchair Users',
                      'Children under 3',
                    ].map((item) => (
                      <label
                        key={item}
                        className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600"
                      >
                        <input
                          type="checkbox"
                          checked={product.rules.notSuitable.includes(item)}
                          onChange={() => {
                            const ns = product.rules.notSuitable.includes(item)
                              ? product.rules.notSuitable.filter((x) => x !== item)
                              : [...product.rules.notSuitable, item];
                            update('rules.notSuitable', ns);
                          }}
                        />{' '}
                        {item}
                      </label>
                    ))}
                  </div>
                </Field>
              </Section>
            )}

            {/* Itinerary */}
            {activeSection === 'itinerary' && (
              <Section title="Route & Itinerary" desc="Click on the map to add stops.">
                <div
                  style={{
                    height: 400,
                    borderRadius: 16,
                    marginBottom: '1.5rem',
                    border: '2px solid #eef2f6',
                    overflow: 'hidden',
                  }}
                >
                  <AdminItineraryMap
                    stops={product.itinerary}
                    onMapClick={handleItineraryMapClick}
                  />
                </div>
                <div className="flex flex-col gap-5">
                  {product.itinerary.map((stop, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-slate-300"
                    >
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-600">
                        {i + 1}
                      </div>
                      <div className="flex flex-1 flex-col gap-3">
                        <div className="flex gap-4">
                          <input
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-400"
                            value={stop.title}
                            placeholder="Stop name"
                            onChange={(e) => {
                              const it = [...product.itinerary];
                              it[i] = { ...it[i], title: e.target.value };
                              update('itinerary', it);
                            }}
                          />
                          <select
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-400"
                            value={stop.type}
                            onChange={(e) => {
                              const it = [...product.itinerary];
                              it[i] = { ...it[i], type: e.target.value };
                              update('itinerary', it);
                            }}
                          >
                            <option>Sightseeing</option>
                            <option>Stop</option>
                            <option>Photo Stop</option>
                            <option>Activity</option>
                          </select>
                          <input
                            className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-400"
                            value={stop.duration}
                            placeholder="Duration"
                            onChange={(e) => {
                              const it = [...product.itinerary];
                              it[i] = { ...it[i], duration: e.target.value };
                              update('itinerary', it);
                            }}
                          />
                        </div>
                        <input
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-400"
                          value={stop.info || ''}
                          placeholder="Location info (e.g. address) — shown to visitors on map click"
                          onChange={(e) => {
                            const it = [...product.itinerary];
                            it[i] = { ...it[i], info: e.target.value };
                            update('itinerary', it);
                          }}
                        />
                      </div>
                      <button
                        className="flex size-[38px] shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600"
                        onClick={() => {
                          update(
                            'itinerary',
                            product.itinerary.filter((_, j) => j !== i)
                          );
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {product.itinerary.length === 0 && (
                    <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>
                      Click on the map to add route stops.
                    </p>
                  )}
                </div>
              </Section>
            )}

            {/* Logistics */}
            {activeSection === 'logistics' && (
              <Section title="Logistics & Guides" desc="Transport and professional guide settings.">
                <FormRow>
                  <Field label="Transport Type">
                    <select
                      value={product.logistics.transport}
                      onChange={(e) => update('logistics.transport', e.target.value)}
                    >
                      <option>Boat</option>
                      <option>Bus</option>
                      <option>Walking</option>
                      <option>Van</option>
                      <option>Mixed</option>
                    </select>
                  </Field>
                </FormRow>

                <div
                  style={{
                    marginTop: '2rem',
                    padding: '1.5rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    background: '#f8fafc',
                  }}
                >
                  <h3
                    style={{
                      fontSize: '1.1rem',
                      marginBottom: '1.5rem',
                      color: '#1e293b',
                      fontWeight: 600,
                    }}
                  >
                    Professional Guide Options
                  </h3>

                  {/* Question 1 */}
                  <div style={{ marginBottom: '2rem' }}>
                    <label
                      style={{
                        display: 'block',
                        fontWeight: 600,
                        marginBottom: '0.8rem',
                        color: '#475569',
                      }}
                    >
                      Do you offer in-person, audio or written guides?
                    </label>
                    <div style={{ display: 'flex', gap: '1.5rem' }}>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="hasGuides"
                          checked={product.guideInfo?.hasGuides === true}
                          onChange={() => update('guideInfo.hasGuides', true)}
                        />
                        Yes
                      </label>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="hasGuides"
                          checked={product.guideInfo?.hasGuides === false}
                          onChange={() => update('guideInfo.hasGuides', false)}
                        />
                        No
                      </label>
                    </div>
                  </div>

                  {product.guideInfo?.hasGuides && (
                    <>
                      {/* Question 2 */}
                      <div style={{ marginBottom: '2rem' }}>
                        <label
                          style={{
                            display: 'block',
                            fontWeight: 600,
                            marginBottom: '0.8rem',
                            color: '#475569',
                          }}
                        >
                          Are your in-person guides official or independent?
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name="inPersonType"
                              checked={product.guideInfo.inPersonType === 'OFFICIAL'}
                              onChange={() => update('guideInfo.inPersonType', 'OFFICIAL')}
                            />
                            Official
                          </label>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name="inPersonType"
                              checked={product.guideInfo.inPersonType === 'INDEPENDENT'}
                              onChange={() => update('guideInfo.inPersonType', 'INDEPENDENT')}
                            />
                            Independent
                          </label>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name="inPersonType"
                              checked={product.guideInfo.inPersonType === 'NONE'}
                              onChange={() => update('guideInfo.inPersonType', 'NONE')}
                            />
                            I do not have in-person guides
                          </label>
                        </div>
                      </div>

                      {/* Question 3: Table */}
                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontWeight: 600,
                            marginBottom: '1rem',
                            color: '#475569',
                          }}
                        >
                          What type of guide is included?
                        </label>

                        <div style={{ overflowX: 'auto' }}>
                          <table
                            style={{
                              width: '100%',
                              borderCollapse: 'collapse',
                              textAlign: 'center',
                              marginBottom: '1rem',
                              background: 'white',
                              borderRadius: 8,
                              overflow: 'hidden',
                            }}
                          >
                            <thead>
                              <tr
                                style={{ borderBottom: '2px solid #e2e8f0', background: '#f1f5f9' }}
                              >
                                <th
                                  style={{
                                    textAlign: 'left',
                                    padding: '1rem',
                                    color: '#64748b',
                                    fontWeight: 600,
                                    fontSize: '0.9rem',
                                  }}
                                >
                                  Languages
                                </th>
                                <th
                                  style={{
                                    padding: '1rem',
                                    color: '#64748b',
                                    fontWeight: 600,
                                    fontSize: '0.9rem',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: 4,
                                    }}
                                  >
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                      <circle cx="12" cy="7" r="4"></circle>
                                    </svg>
                                    In-person
                                  </div>
                                </th>
                                <th
                                  style={{
                                    padding: '1rem',
                                    color: '#64748b',
                                    fontWeight: 600,
                                    fontSize: '0.9rem',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: 4,
                                    }}
                                  >
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
                                      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 9 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
                                    </svg>
                                    Audio
                                  </div>
                                </th>
                                <th
                                  style={{
                                    padding: '1rem',
                                    color: '#64748b',
                                    fontWeight: 600,
                                    fontSize: '0.9rem',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: 4,
                                    }}
                                  >
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                      <polyline points="14 2 14 8 20 8"></polyline>
                                      <line x1="16" y1="13" x2="8" y2="13"></line>
                                      <line x1="16" y1="17" x2="8" y2="17"></line>
                                      <polyline points="10 9 9 9 8 9"></polyline>
                                    </svg>
                                    Written
                                  </div>
                                </th>
                                <th style={{ padding: '1rem', width: '40px' }}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {product.guideInfo.supportedLangs.map((lang, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                  <td
                                    style={{ textAlign: 'left', padding: '1rem', color: '#334155' }}
                                  >
                                    {lang.language}
                                  </td>
                                  <td style={{ padding: '1rem' }}>
                                    <input
                                      type="checkbox"
                                      checked={lang.inPerson}
                                      disabled={product.guideInfo?.inPersonType === 'NONE'}
                                      onChange={(e) => {
                                        const newLangs = [
                                          ...(product.guideInfo?.supportedLangs || []),
                                        ];
                                        newLangs[idx].inPerson = e.target.checked;
                                        update('guideInfo.supportedLangs', newLangs);
                                      }}
                                      style={{
                                        width: 18,
                                        height: 18,
                                        accentColor: '#0f766e',
                                        cursor: 'pointer',
                                      }}
                                    />
                                  </td>
                                  <td style={{ padding: '1rem' }}>
                                    <input
                                      type="checkbox"
                                      checked={lang.audio}
                                      onChange={(e) => {
                                        const newLangs = [
                                          ...(product.guideInfo?.supportedLangs || []),
                                        ];
                                        newLangs[idx].audio = e.target.checked;
                                        update('guideInfo.supportedLangs', newLangs);
                                      }}
                                      style={{
                                        width: 18,
                                        height: 18,
                                        accentColor: '#0f766e',
                                        cursor: 'pointer',
                                      }}
                                    />
                                  </td>
                                  <td style={{ padding: '1rem' }}>
                                    <input
                                      type="checkbox"
                                      checked={lang.written}
                                      onChange={(e) => {
                                        const newLangs = [
                                          ...(product.guideInfo?.supportedLangs || []),
                                        ];
                                        newLangs[idx].written = e.target.checked;
                                        update('guideInfo.supportedLangs', newLangs);
                                      }}
                                      style={{
                                        width: 18,
                                        height: 18,
                                        accentColor: '#0f766e',
                                        cursor: 'pointer',
                                      }}
                                    />
                                  </td>
                                  <td style={{ padding: '0.5rem' }}>
                                    <button
                                      className="flex size-[38px] shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600"
                                      type="button"
                                      onClick={() => {
                                        const newLangs = product.guideInfo?.supportedLangs.filter(
                                          (_, i) => i !== idx
                                        );
                                        update('guideInfo.supportedLangs', newLangs);
                                      }}
                                      style={{
                                        background: 'transparent',
                                        color: '#94a3b8',
                                        border: 'none',
                                      }}
                                    >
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
                              const alreadyExists = product.guideInfo?.supportedLangs.some(
                                (l) => l.language === e.target.value
                              );
                              if (alreadyExists) return toast('Language already added', 'error');
                              const newLangs = [
                                ...(product.guideInfo?.supportedLangs || []),
                                {
                                  language: e.target.value,
                                  inPerson: false,
                                  audio: true,
                                  written: true,
                                },
                              ];
                              update('guideInfo.supportedLangs', newLangs);
                            }}
                            style={{
                              width: '100%',
                              padding: '0.8rem 1rem',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              outline: 'none',
                              color: '#475569',
                              fontSize: '0.95rem',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="" disabled>
                              Add another language v
                            </option>
                            {[
                              'English',
                              'Spanish',
                              'French',
                              'German',
                              'Italian',
                              'Arabic',
                              'Russian',
                              'Turkish',
                              'Chinese (Simplified)',
                              'Greek',
                              'Romanian',
                              'Portuguese',
                              'Japanese',
                            ].map((l) => (
                              <option key={l} value={l}>
                                {l}
                              </option>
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
              <Section
                title="Tell us how and where you meet your travelers"
                desc="Meeting points and pickup rules"
              >
                <Field label="How do you meet your travelers?" full>
                  <select
                    value={product.meetingInfo?.meetingType}
                    onChange={(e) => update('meetingInfo.meetingType', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.8rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                    }}
                  >
                    <option value="PICKUP_ONLY">We pick up all travelers</option>
                    <option value="MEET_AT_POINT">
                      No, we meet all travelers at a meeting point
                    </option>
                    <option value="MEET_OR_PICKUP">
                      We can pick them up or meet them at a meeting point
                    </option>
                  </select>
                </Field>

                {(product.meetingInfo?.meetingType === 'PICKUP_ONLY' ||
                  product.meetingInfo?.meetingType === 'MEET_OR_PICKUP') && (
                  <div
                    style={{
                      marginTop: '2rem',
                      padding: '1.5rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      background: '#f8fafc',
                    }}
                  >
                    <h3
                      style={{
                        fontSize: '1.1rem',
                        marginBottom: '1.5rem',
                        color: '#1e293b',
                        fontWeight: 600,
                      }}
                    >
                      Now tell us where you pick up travelers
                    </h3>

                    <div style={{ marginBottom: '1.5rem' }}>
                      <label
                        style={{
                          display: 'block',
                          fontWeight: 600,
                          marginBottom: '0.8rem',
                          color: '#475569',
                        }}
                      >
                        Do you pickup from general areas?
                      </label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            checked={product.meetingInfo.pickupGeneralAreas === true}
                            onChange={() => update('meetingInfo.pickupGeneralAreas', true)}
                          />{' '}
                          Yes
                        </label>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            checked={product.meetingInfo.pickupGeneralAreas === false}
                            onChange={() => update('meetingInfo.pickupGeneralAreas', false)}
                          />{' '}
                          No
                        </label>
                      </div>
                    </div>

                    {product.meetingInfo.pickupGeneralAreas && (
                      <div style={{ marginBottom: '1.5rem' }}>
                        <label
                          style={{
                            display: 'block',
                            fontWeight: 600,
                            marginBottom: '0.8rem',
                            color: '#475569',
                          }}
                        >
                          Enter any specific locations you pick up from ⚠
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                          {['Hotel', 'Port', 'Airport', 'Other'].map((loc) => (
                            <label
                              key={loc}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={product.meetingInfo?.pickupSpecificLocs.includes(loc)}
                                onChange={(e) => {
                                  const locs = e.target.checked
                                    ? [...(product.meetingInfo?.pickupSpecificLocs || []), loc]
                                    : (product.meetingInfo?.pickupSpecificLocs || []).filter(
                                        (l: string) => l !== loc
                                      );
                                  update('meetingInfo.pickupSpecificLocs', locs);
                                }}
                              />{' '}
                              {loc}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ marginBottom: '1.5rem' }}>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={product.meetingInfo?.allowCustomPickup}
                          onChange={(e) =>
                            update('meetingInfo.allowCustomPickup', e.target.checked)
                          }
                        />
                        Allow travelers to specify their own pickup point
                      </label>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                      <label
                        style={{
                          display: 'block',
                          fontWeight: 600,
                          marginBottom: '0.8rem',
                          color: '#475569',
                        }}
                      >
                        How long before departure does your pickup start?
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '300px' }}>
                        <input
                          type="number"
                          style={{
                            flex: 1,
                            padding: '0.8rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                          value={product.meetingInfo?.pickupStartValue}
                          onChange={(e) =>
                            update('meetingInfo.pickupStartValue', Number(e.target.value))
                          }
                        />
                        <select
                          style={{
                            flex: 1,
                            padding: '0.8rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                          value={product.meetingInfo?.pickupStartUnit}
                          onChange={(e) => update('meetingInfo.pickupStartUnit', e.target.value)}
                        >
                          <option value="minutes">minutes</option>
                          <option value="hours">hours</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                      <Field
                        label="Add any additional pickup details you'd like travelers to know (Optional)"
                        full
                      >
                        <span
                          style={{
                            fontSize: '0.8rem',
                            color: '#64748b',
                            display: 'block',
                            marginBottom: 4,
                          }}
                        >
                          This will be displayed on both the product page and travelers&apos;
                          tickets.
                        </span>
                        <textarea
                          rows={4}
                          value={product.meetingInfo?.pickupDetails}
                          onChange={(e) => update('meetingInfo.pickupDetails', e.target.value)}
                          placeholder="E.g. how to find the pickup location, how travelers can find you."
                        />
                      </Field>
                    </div>
                  </div>
                )}

                {(product.meetingInfo?.meetingType === 'MEET_AT_POINT' ||
                  product.meetingInfo?.meetingType === 'MEET_OR_PICKUP') && (
                  <div
                    style={{
                      marginTop: '2rem',
                      padding: '1.5rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      background: '#f8fafc',
                    }}
                  >
                    <h3
                      style={{
                        fontSize: '1.1rem',
                        marginBottom: '1.5rem',
                        color: '#1e293b',
                        fontWeight: 600,
                      }}
                    >
                      Now tell us where you meet travelers
                    </h3>

                    {product.meetingInfo?.meetingPoints.map((mp, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '1.5rem',
                          background: 'white',
                          borderRadius: 12,
                          border: '1px solid #e2e8f0',
                          marginBottom: '1rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '1rem',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              color: '#0f766e',
                              fontWeight: 600,
                            }}
                          >
                            <MapPin size={18} /> Meeting Point
                          </div>
                          <button
                            className="flex size-[38px] shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600"
                            type="button"
                            onClick={() => {
                              const newPoints = product.meetingInfo?.meetingPoints.filter(
                                (_, i) => i !== idx
                              );
                              update('meetingInfo.meetingPoints', newPoints);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <input
                          style={{
                            width: '100%',
                            padding: '0.8rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            marginBottom: '1rem',
                          }}
                          value={mp.address}
                          onChange={(e) => {
                            const points = [...(product.meetingInfo?.meetingPoints || [])];
                            points[idx].address = e.target.value;
                            update('meetingInfo.meetingPoints', points);
                          }}
                          placeholder="Search address or enter name..."
                        />

                        <textarea
                          style={{
                            width: '100%',
                            padding: '0.8rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                          rows={4}
                          value={mp.instructions}
                          onChange={(e) => {
                            const points = [...(product.meetingInfo?.meetingPoints || [])];
                            points[idx].instructions = e.target.value;
                            update('meetingInfo.meetingPoints', points);
                          }}
                          placeholder="*Please check in at our office next to the pier..."
                        />
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        const points = [
                          ...(product.meetingInfo?.meetingPoints || []),
                          {
                            address: `Meeting Point ${(product.meetingInfo?.meetingPoints || []).length + 1}`,
                            instructions: '',
                            lat: 41.0337,
                            lng: 28.9921,
                          },
                        ];
                        update('meetingInfo.meetingPoints', points);
                      }}
                      style={{
                        background: 'transparent',
                        color: '#0f766e',
                        border: 'none',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      + Add a meeting point manually
                    </button>

                    <div style={{ marginTop: '2.5rem' }}>
                      <h4 style={{ fontSize: '1.05rem', color: '#1e293b', marginBottom: '0.5rem' }}>
                        Set Location on Map
                      </h4>
                      <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
                        Click anywhere on the map to instantly drop a new meeting point.
                      </p>
                      <div
                        style={{
                          height: 350,
                          borderRadius: 16,
                          border: '2px solid #eef2f6',
                          background: '#f8fafc',
                          overflow: 'hidden',
                        }}
                      >
                        <AdminMeetingMap
                          points={product.meetingInfo?.meetingPoints || []}
                          onMapClick={handleMeetingMapClick}
                        />
                      </div>
                    </div>

                    <div style={{ marginTop: '2rem', marginBottom: '1.5rem' }}>
                      <label
                        style={{
                          display: 'block',
                          fontWeight: 600,
                          marginBottom: '0.8rem',
                          color: '#475569',
                        }}
                      >
                        Does this tour end back at the meeting point(s)?
                      </label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            checked={product.meetingInfo?.endAtMeetingPoint === true}
                            onChange={() => update('meetingInfo.endAtMeetingPoint', true)}
                          />{' '}
                          Yes
                        </label>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            checked={product.meetingInfo?.endAtMeetingPoint === false}
                            onChange={() => update('meetingInfo.endAtMeetingPoint', false)}
                          />{' '}
                          No
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </Section>
            )}

            {activeSection === 'visibility' && (
              <Section
                title="SEO / Publish"
                desc="Control search readiness, preview state, and homepage visibility."
              >
                <Field label="Feature on Homepage" full>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={product.isFeatured || false}
                      onChange={(e) => update('isFeatured', e.target.checked)}
                      style={{ width: 18, height: 18 }}
                    />
                    Show in homepage Best Sellers section
                  </label>
                  <span
                    style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4, display: 'block' }}
                  >
                    Up to 8 tours can be featured. Currently {featuredCount} featured.
                  </span>
                </Field>
                <Field label="Homepage Badge" full>
                  <input
                    value={product.customTag || ''}
                    onChange={(e) => update('customTag', e.target.value)}
                    placeholder="e.g. Most Popular, Best Value"
                  />
                </Field>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h4 className="text-sm font-bold text-slate-900">Slug preview</h4>
                    <p className="mt-2 text-sm text-slate-600">
                      /tours/
                      {product.slug || product.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h4 className="text-sm font-bold text-slate-900">Preview status</h4>
                    <p className="mt-2 text-sm text-slate-600">
                      {product.id
                        ? 'This tour can be previewed from the sticky header.'
                        : 'Save the tour once to unlock preview and linked option management.'}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {[
                    { label: 'Title ready', ready: Boolean(product.title.trim()) },
                    { label: 'Main image ready', ready: Boolean(product.mainImage) },
                    {
                      label: 'Highlights ready',
                      ready: (product.highlights || []).some((item) => item.trim().length > 0),
                    },
                    {
                      label: 'Meeting data ready',
                      ready: Boolean(product.meetingInfo?.meetingType),
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-2xl border p-4 ${item.ready ? 'border-green-200 bg-green-50 text-green-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{item.label}</span>
                        {item.ready ? <Check size={18} /> : <Edit3 size={18} />}
                      </div>
                      <p className="mt-2 text-sm">
                        {item.ready
                          ? 'Ready for publish checks.'
                          : 'Still incomplete for a clean publish.'}
                      </p>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {activeSection === 'booking' && (
              <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
                <h3 className="mb-2 text-[1.4rem] font-extrabold tracking-tight text-slate-900">
                  Booking Setup
                </h3>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">Tour options</h4>
                      <p className="mt-1 text-sm text-slate-600">
                        {tourOptionsCount > 0
                          ? `${tourOptionsCount} option${tourOptionsCount === 1 ? '' : 's'} configured for this tour.`
                          : 'No option variants configured yet.'}
                      </p>
                    </div>
                    {product.id ? (
                      <Link
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
                        href={`/admin/tours/${product.id}/options`}
                      >
                        Manage options
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-slate-400">
                        Save the tour first to manage options
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Important Info (for travelers)
                  </label>
                  {(product.importantInfo || ['']).map((info, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <input
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400"
                        value={info}
                        onChange={(e) => {
                          const arr = [...(product.importantInfo || [''])];
                          arr[i] = e.target.value;
                          setProduct((p) => ({ ...p, importantInfo: arr }));
                        }}
                        placeholder="e.g. Bring your passport"
                      />
                      {(product.importantInfo || []).length > 1 && (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          onClick={() =>
                            setProduct((p) => ({
                              ...p,
                              importantInfo: (p.importantInfo || []).filter((_, j) => j !== i),
                            }))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    onClick={() =>
                      setProduct((p) => ({ ...p, importantInfo: [...(p.importantInfo || []), ''] }))
                    }
                  >
                    <Plus size={14} /> Add Info
                  </button>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Booking Questions
                  </label>
                  {(product.bookingQuestions || []).map((q, i) => (
                    <div
                      key={i}
                      style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}
                    >
                      <input
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400"
                        value={q.question}
                        onChange={(e) => {
                          const arr = [...(product.bookingQuestions || [])];
                          arr[i] = { ...arr[i], question: e.target.value };
                          setProduct((p) => ({ ...p, bookingQuestions: arr }));
                        }}
                        placeholder="e.g. Any dietary requirements?"
                        style={{ flex: 1 }}
                      />
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: '0.8rem',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) => {
                            const arr = [...(product.bookingQuestions || [])];
                            arr[i] = { ...arr[i], required: e.target.checked };
                            setProduct((p) => ({ ...p, bookingQuestions: arr }));
                          }}
                        />{' '}
                        Required
                      </label>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        onClick={() =>
                          setProduct((p) => ({
                            ...p,
                            bookingQuestions: (p.bookingQuestions || []).filter((_, j) => j !== i),
                          }))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    onClick={() =>
                      setProduct((p) => ({
                        ...p,
                        bookingQuestions: [
                          ...(p.bookingQuestions || []),
                          { question: '', required: false },
                        ],
                      }))
                    }
                  >
                    <Plus size={14} /> Add Question
                  </button>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm font-bold text-slate-700">Add-ons</label>
                  {(product.addons || []).map((addon, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'grid',
                        gap: 8,
                        marginBottom: 8,
                        gridTemplateColumns: '1.6fr 0.6fr 0.9fr auto',
                        alignItems: 'center',
                      }}
                    >
                      <input
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400"
                        value={addon.label}
                        onChange={(e) => {
                          const arr = [...(product.addons || [])];
                          arr[i] = { ...arr[i], label: e.target.value };
                          setProduct((p) => ({ ...p, addons: arr }));
                        }}
                        placeholder="e.g. Hotel pickup"
                      />
                      <input
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400"
                        type="number"
                        value={addon.price}
                        onChange={(e) => {
                          const arr = [...(product.addons || [])];
                          arr[i] = { ...arr[i], price: Number(e.target.value) };
                          setProduct((p) => ({ ...p, addons: arr }));
                        }}
                        placeholder="25"
                      />
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.8rem',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={addon.perPerson}
                          onChange={(e) => {
                            const arr = [...(product.addons || [])];
                            arr[i] = { ...arr[i], perPerson: e.target.checked };
                            setProduct((p) => ({ ...p, addons: arr }));
                          }}
                        />
                        Per person
                      </label>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        onClick={() =>
                          setProduct((p) => ({
                            ...p,
                            addons: (p.addons || []).filter((_, j) => j !== i),
                          }))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    onClick={() =>
                      setProduct((p) => ({
                        ...p,
                        addons: [...(p.addons || []), { label: '', price: 0, perPerson: false }],
                      }))
                    }
                  >
                    <Plus size={14} /> Add add-on
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'operations' && (
              <Section
                title="Operations / OTA"
                desc="Channel readiness, IDs, and internal commercial notes."
              >
                <FormRow>
                  <Field label="Viator ID">
                    <input
                      value={product.business.viatorId}
                      onChange={(e) => update('business.viatorId', e.target.value)}
                      placeholder="VIATOR-123"
                    />
                  </Field>
                  <Field label="GetYourGuide ID">
                    <input
                      value={product.business.gygId}
                      onChange={(e) => update('business.gygId', e.target.value)}
                      placeholder="GYG-123"
                    />
                  </Field>
                </FormRow>

                <FormRow>
                  <Field label="Season mode">
                    <select
                      value={product.business.seasonMode}
                      onChange={(e) => update('business.seasonMode', e.target.value)}
                    >
                      <option value="year-round">Year-round</option>
                      <option value="summer">Summer</option>
                      <option value="winter">Winter</option>
                      <option value="custom">Custom season logic</option>
                    </select>
                  </Field>
                  <Field label="OTA reference price">
                    <input
                      type="number"
                      value={product.otaPrice || ''}
                      onChange={(e) => update('otaPrice', parseFloat(e.target.value) || 0)}
                      placeholder="89.99"
                    />
                  </Field>
                </FormRow>

                <FormRow>
                  <Field label="Commission note — Amir">
                    <input
                      value={product.business.commAmir}
                      onChange={(e) => update('business.commAmir', e.target.value)}
                      placeholder="e.g. 12% channel commission"
                    />
                  </Field>
                  <Field label="Commission note — Aziz">
                    <input
                      value={product.business.commAziz}
                      onChange={(e) => update('business.commAziz', e.target.value)}
                      placeholder="e.g. 8% partner share"
                    />
                  </Field>
                </FormRow>

                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  {[
                    { label: 'Slug ready', ready: Boolean(product.slug || product.title) },
                    { label: 'Main image ready', ready: Boolean(product.mainImage) },
                    {
                      label: 'Highlights ready',
                      ready: (product.highlights || []).some((item) => item.trim().length > 0),
                    },
                    { label: 'Options configured', ready: tourOptionsCount > 0 },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-2xl border p-4 ${item.ready ? 'border-green-200 bg-green-50 text-green-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{item.label}</span>
                        {item.ready ? <Check size={18} /> : <Edit3 size={18} />}
                      </div>
                      <p className="mt-2 text-sm">
                        {item.ready
                          ? 'Ready for channel operations.'
                          : 'Needs attention before broader distribution.'}
                      </p>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </main>
        </div>

        {/* Gallery Selector Modal */}
        {isGalleryModalOpen && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
            onClick={() => setIsGalleryModalOpen(false)}
          >
            <div
              className="flex h-[80vh] w-full max-w-[900px] flex-col rounded-3xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-8 py-6">
                <h3>Select {galleryModalMode === 'main' ? 'Main Image' : 'Gallery Images'}</h3>
                <button
                  className="flex size-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100"
                  onClick={() => setIsGalleryModalOpen(false)}
                >
                  <XIcon size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto bg-slate-50 p-8">
                {galleryItems.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    <ImageIcon size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                    <p>No images found in your Global Gallery.</p>
                    <button
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700"
                      style={{ marginTop: '1rem' }}
                      onClick={() => router.push('/admin/add-gallery')}
                    >
                      Go to Gallery Manager
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
                    {galleryItems.map((img: any) => {
                      const isSelected =
                        galleryModalMode === 'main'
                          ? product.mainImage === img.url
                          : product.gallery.includes(img.url);

                      return (
                        <div
                          key={img.id}
                          className={`cursor-pointer overflow-hidden rounded-xl border bg-white transition-all ${isSelected ? 'scale-[0.98] border-2 border-teal-500' : 'border-slate-200 hover:border-slate-300 hover:shadow-md'}`}
                          onClick={() => handleGallerySelect(img.url)}
                        >
                          <Image
                            src={img.url}
                            alt={img.alt}
                            className="h-[140px] w-full object-cover"
                            width={400}
                            height={280}
                            style={{ width: '100%', height: '140px', objectFit: 'cover' }}
                            unoptimized
                          />
                          <div className="truncate p-3 text-xs text-slate-500">{img.alt}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 bg-white p-6">
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                  {galleryModalMode === 'gallery'
                    ? 'Click multiple images to add them. Close when done.'
                    : 'Click an image to select it.'}
                </span>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700"
                  onClick={() => setIsGalleryModalOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </GoogleMapsProvider>
  );
}

// Sub-components
function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
      <h2 className="mb-2 text-[1.4rem] font-extrabold tracking-tight text-slate-900">{title}</h2>
      <p className="mb-8 text-[0.95rem] leading-relaxed text-slate-500">{desc}</p>
      {children}
    </div>
  );
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 grid grid-cols-2 gap-6">{children}</div>;
}

function Field({
  label,
  children,
  full,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100/50';
  const styledChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;
    const type = (child as React.ReactElement<any>).type as string;
    if (['input', 'select', 'textarea'].includes(type)) {
      return React.cloneElement(child as React.ReactElement<{ className?: string }>, {
        className:
          `${inputCls} ${(child as React.ReactElement<{ className?: string }>).props.className || ''}`.trim(),
      });
    }
    return child;
  });
  return (
    <div className={full ? 'relative col-span-full mb-6' : 'relative mb-6'}>
      <label className="mb-1.5 block text-sm font-bold text-slate-700">{label}</label>
      {styledChildren}
    </div>
  );
}

function DynamicList({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-6">
      <div className="mb-4 flex items-center gap-2 text-[0.95rem] font-extrabold text-slate-800">
        {label}
      </div>
      <div className="flex flex-col gap-3">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="size-2 shrink-0 rounded-full bg-slate-300" />
            <input
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              value={item}
              onChange={(e) => {
                const copy = [...items];
                copy[i] = e.target.value;
                onChange(copy);
              }}
              placeholder={`Enter ${label.toLowerCase()} detail...`}
            />
            {items.length > 1 && (
              <button
                className="flex size-[38px] shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                title="Remove"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        <button
          className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-teal-400 hover:text-teal-600"
          style={{
            marginTop: '0.5rem',
            padding: '0.75rem',
            fontSize: '0.85rem',
            width: 'auto',
            alignSelf: 'flex-start',
          }}
          onClick={() => onChange([...items, ''])}
        >
          <Plus size={16} /> Add another item
        </button>
      </div>
    </div>
  );
}
