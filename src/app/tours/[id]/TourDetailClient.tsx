'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { toursApi, reviewsApi } from '@/lib/api-client';
import { sanitizeHtml } from '@/lib/security';
import { toast } from '@/components/Toast';
import '@/styles/details.css';
import {
  Heart, Star, Clock, MapPin, Users, Languages, ChevronLeft, ChevronRight,
  Check, X, Play, Minus, Plus, Ship, Anchor, CircleDot, Octagon, MessageSquare,
  Search, SearchX, ArrowRight, Share2, Facebook, Twitter, Mail, MessageCircle,
  Link as LinkIcon, Copy, LayoutGrid, Trophy, Ticket, ChevronDown, Headphones, Info, Camera, PlayCircle
} from 'lucide-react';

/* ═══════════════ DatePicker (portal-based calendar) ═══════════════ */
function DatePicker({ value, min, onChange, availableDays, inline }: {
  value: string; min: string; onChange: (d: string) => void;
  availableDays?: number[]; inline?: boolean;
}) {
  const [month, setMonth] = useState(() => { const d = value ? new Date(value + 'T00:00:00') : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const days = availableDays || [0, 1, 2, 3, 4, 5, 6];
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const minDate = min ? new Date(min + 'T00:00:00') : null;
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isAvailable = (day: number) => {
    const dt = new Date(month.getFullYear(), month.getMonth(), day);
    if (minDate && dt < minDate) return false;
    return days.includes(dt.getDay());
  };
  const isSelected = (day: number) => {
    if (!value) return false;
    const sel = new Date(value + 'T00:00:00');
    return sel.getFullYear() === month.getFullYear() && sel.getMonth() === month.getMonth() && sel.getDate() === day;
  };
  const pick = (day: number) => {
    const m = String(month.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    onChange(`${month.getFullYear()}-${m}-${d}`);
  };

  return (
    <div style={{ padding: inline ? 0 : '1rem', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: '0.25rem 0.5rem' }}>‹</button>
        <strong style={{ fontSize: '0.95rem' }}>
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </strong>
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: '0.25rem 0.5rem' }}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center', fontSize: '0.78rem' }}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
          <div key={d} style={{ fontWeight: 700, color: '#94a3b8', padding: '0.3rem 0' }}>{d}</div>
        ))}
        {cells.map((day, i) => day === null ? <div key={`e${i}`} /> : (
          <button key={day} type="button" disabled={!isAvailable(day)}
            onClick={() => isAvailable(day) && pick(day)}
            style={{
              padding: '0.45rem', borderRadius: '50%', border: 'none', cursor: isAvailable(day) ? 'pointer' : 'default',
              background: isSelected(day) ? 'var(--primary)' : 'transparent',
              color: isSelected(day) ? 'white' : isAvailable(day) ? '#1e293b' : '#cbd5e1',
              fontWeight: isSelected(day) ? 700 : 500, fontSize: '0.82rem',
              transition: 'all 0.15s',
            }}
          >{day}</button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════ Touch Swipe Hook ═══════════════ */
function useTouchSwipe(onLeft: () => void, onRight: () => void) {
  const startX = useRef(0);
  return {
    onTouchStart: (e: React.TouchEvent) => { startX.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      const diff = e.changedTouches[0].clientX - startX.current;
      if (Math.abs(diff) > 50) { diff > 0 ? onRight() : onLeft(); }
    },
  };
}

/* ═══════════════ Video helpers ═══════════════ */
function extractYouTubeId(url: string): string {
  try {
    if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0];
    if (url.includes('youtube.com/shorts/')) return url.split('youtube.com/shorts/')[1].split('?')[0];
    if (url.includes('youtube.com')) return new URL(url).searchParams.get('v') || '';
  } catch { /* ignore */ }
  return '';
}

function getVideoPlatform(url: string): 'youtube' | 'instagram' | 'tiktok' | 'mp4' | 'unknown' {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/instagram\.com/i.test(url)) return 'instagram';
  if (/tiktok\.com/i.test(url)) return 'tiktok';
  if (/\.mp4$/i.test(url)) return 'mp4';
  return 'unknown';
}

function humanizeLabel(value: string) {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, char => char.toUpperCase());
}

/* ═══════════════ Popup positioning helper ═══════════════ */
function snapshotPopupPos(ref: React.RefObject<HTMLElement | null>): React.CSSProperties {
  if (!ref.current) return {};
  const r = ref.current.getBoundingClientRect();
  return { position: 'fixed', top: r.bottom + 8, left: r.left, width: r.width, zIndex: 100003 };
}

export default function TourDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useCart();
  const { user, isAdmin } = useAuth();
  const uiText = useCallback((key: string, fallback: string) => {
    const raw = t(key);
    if (!raw || raw === key) return fallback;
    return humanizeLabel(raw);
  }, [t]);

  const paramId = params.id as string;
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    toursApi.get(paramId).then(res => {
      setTour(res.tour || res);
    }).catch(() => {
      setTour(null);
    }).finally(() => setLoading(false));
  }, [paramId]);

  // === ALL UI HOOKS — must be before any conditional return (React Rules of Hooks) ===

  /* Booking Form */
  const [counts, setCounts] = useState({ adult: 2, child: 0, infant: 0, hours: 1 });
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split('T')[0]);

  /* GYG Booking Widget: Options, availability, time, language, add-ons */
  const [selectedOptionId, setSelectedOptionId] = useState<number>(0);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [bookingAnswers, setBookingAnswers] = useState<Record<string, string>>({});

  /* GYG Booking dropdown pills */
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [guestsPos, setGuestsPos] = useState<React.CSSProperties>({});
  const [datePos, setDatePos] = useState<React.CSSProperties>({});
  const [langPos, setLangPos] = useState<React.CSSProperties>({});
  const guestsPillRef = useRef<HTMLButtonElement>(null);
  const datePillRef = useRef<HTMLButtonElement>(null);
  const langPillRef = useRef<HTMLButtonElement>(null);

  /* Gallery swipe index for mobile */
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  /* Lightbox & Video & Share */
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [lightboxGridView, setLightboxGridView] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [reviewLightboxOpen, setReviewLightboxOpen] = useState(false);
  const [reviewLightboxImages, setReviewLightboxImages] = useState<string[]>([]);
  const [reviewLightboxIdx, setReviewLightboxIdx] = useState(0);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const pathname = usePathname();

  /* Similar tours */
  const [allTours, setAllTours] = useState<any[]>([]);

  /* Reviews */
  const [reviews, setReviews] = useState<any[]>([]);
  useEffect(() => { if (tour) setReviews((tour as any).reviews || []); }, [tour]);
  const [reviewForm, setReviewForm] = useState<{rating: number; text: string; images: string[]}>({ rating: 5, text: '', images: [] });
  const [inlineReplyId, setInlineReplyId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');

  /* Maps */
  const mapRef = useRef<HTMLDivElement>(null);
  const meetingMapRef = useRef<HTMLDivElement>(null);

  /* Itinerary animation refs */
  const itineraryRef = useRef<HTMLDivElement>(null);

  /* Touch swipe for lightboxes */
  const gallerySwipe = useTouchSwipe(
    () => setLightboxIdx(i => (i + 1) % (lightboxItemsMemo.length || 1)),
    () => setLightboxIdx(i => (i - 1 + (lightboxItemsMemo.length || 1)) % (lightboxItemsMemo.length || 1))
  );
  const reviewSwipe = useTouchSwipe(
    () => setReviewLightboxIdx(i => (i + 1) % (reviewLightboxImages.length || 1)),
    () => setReviewLightboxIdx(i => (i - 1 + (reviewLightboxImages.length || 1)) % (reviewLightboxImages.length || 1))
  );

  /* Fetch similar tours */
  useEffect(() => {
    toursApi.list({ limit: '20' }).then((res: any) => setAllTours(res.tours || [])).catch(() => { toast('Benzer turlar yüklenemedi', 'error'); });
  }, []);

  /* Body scroll lock when lightbox or popup is open */
  useEffect(() => {
    const anyOpen = lightboxOpen || guestsOpen || dateOpen || langOpen;
    if (anyOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [lightboxOpen, guestsOpen, dateOpen, langOpen]);

  /* Keyboard shortcuts for lightbox */
  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setLightboxOpen(false); setLightboxGridView(false); }
      if (e.key === 'ArrowLeft') setLightboxIdx(i => (i - 1 + (lightboxItemsMemo.length || 1)) % (lightboxItemsMemo.length || 1));
      if (e.key === 'ArrowRight') setLightboxIdx(i => (i + 1) % (lightboxItemsMemo.length || 1));
      if (e.key === 'g' || e.key === 'G') setLightboxGridView(v => !v);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxOpen]);

  /* Itinerary scroll animation */
  useEffect(() => {
    if (!itineraryRef.current) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.replace('itinerary-step--hidden', 'itinerary-step--visible');
      });
    }, { threshold: 0.15 });
    const steps = itineraryRef.current.querySelectorAll('.itinerary-step--hidden');
    steps.forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [tour]);
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined' || !tour) return;
    let mapInstance: any = null;
    let meetingMapInstance: any = null;
    const itinerary: any[] = (tour as any).itinerary?.length > 0 ? (tour as any).itinerary : [
      { title: 'Meeting point', desc: 'Kabataş İskelesi', icon: 'map-pin', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', icon: 'ship', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', icon: 'anchor', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ];
    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      // @ts-expect-error -- CSS import for leaflet styles
      await import('leaflet/dist/leaflet.css');
      if (!mapRef.current) return;
      const points = itinerary.filter((i: any) => i.coords).map((i: any) => i.coords);
      if (points.length === 0) return;
      mapInstance = L.map(mapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);
      const bounds = L.latLngBounds(points);
      const usedCoords: Record<string, number> = {};
      itinerary.forEach((item: any, idx: number) => {
        if (!item.coords) return;
        let lat = item.coords[0], lng = item.coords[1];
        const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
        if (usedCoords[key]) { lat += 0.00015 * usedCoords[key]; lng += 0.00015 * usedCoords[key]; usedCoords[key]++; } else { usedCoords[key] = 1; }
        const isStart = item.type === 'pin-start' || idx === 0;
        const color = isStart ? '#ff5a5f' : '#c56161';
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:${color}; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;">${idx + 1}</div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([lat, lng], { icon }).addTo(mapInstance).bindPopup(`<strong>${idx + 1}. ${item.title || 'Stop'}</strong><br><span style="color:#666">${item.desc || ''}</span>`);
      });
      L.polyline(points, { color: '#c56161', weight: 10, opacity: 0.1, lineCap: 'round' }).addTo(mapInstance);
      L.polyline(points, { color: '#c56161', weight: 4, opacity: 0.8, lineCap: 'round', lineJoin: 'round' }).addTo(mapInstance);
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
    };
    const loadMeetingMap = async () => {
      const L = (await import('leaflet')).default;
      if (!meetingMapRef.current) return;
      const meetingPoints = (tour as any).meetingInfo?.meetingPoints || [];
      if (meetingPoints.length === 0) return;
      const mPoints = meetingPoints.filter((mp: any) => mp.lat && mp.lng);
      if (mPoints.length === 0) return;
      if (meetingMapInstance) return;
      meetingMapInstance = L.map(meetingMapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(meetingMapInstance);
      const mBounds = L.latLngBounds(mPoints.map((mp: any) => [mp.lat, mp.lng]));
      mPoints.forEach((mp: any, idx: number) => {
        void idx;
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:#0f766e; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([mp.lat, mp.lng], { icon }).addTo(meetingMapInstance).bindPopup(`<strong>${mp.address || 'Meeting Point'}</strong>`);
      });
      meetingMapInstance.fitBounds(mBounds, { padding: [50, 50], maxZoom: 15 });
    };
    loadMap();
    loadMeetingMap();
    return () => { 
      if (mapInstance) { mapInstance.remove(); mapInstance = null; } 
      if (meetingMapInstance) { meetingMapInstance.remove(); meetingMapInstance = null; }
    };
  }, [tour]);
  // === END OF HOOKS ===

  /* Lightbox items — must be before conditional returns (Rules of Hooks) */
  const lightboxItemsMemo = useMemo(() => {
    if (!tour) return [];
    const mainImg = (tour as any).mainImage || (tour as any).image;
    const galleryImgs = [mainImg, ...((tour as any).gallery || [])].filter(Boolean);
    const items: { src: string; type: 'image' | 'video' }[] = [];
    galleryImgs.forEach((img: string) => items.push({ src: img, type: 'image' }));
    if ((tour as any).videoUrl) items.push({ src: (tour as any).videoUrl, type: 'video' });
    if ((tour as any).videos?.length) ((tour as any).videos as string[]).forEach((v: string) => items.push({ src: v, type: 'video' }));
    return items;
  }, [tour]);

  /* Tour add-ons */
  const tourAddons: any[] = useMemo(() => {
    const raw = (tour as any)?.addons;
    if (!Array.isArray(raw)) return [];
    return raw.map((addon: any, idx: number) => ({
      id: String(addon?.id || addon?.label || idx),
      label: String(addon?.label || `Addon ${idx + 1}`),
      price: Number(addon?.price) || 0,
      perPerson: Boolean(addon?.perPerson),
    }));
  }, [tour]);

  /* Booking questions normalized from admin JSON */
  const bookingQuestionsList: { question: string; required: boolean }[] = useMemo(() => {
    const raw = (tour as any)?.bookingQuestions;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((q: any) => {
        if (typeof q === 'string') return { question: q, required: true };
        return {
          question: String(q?.question || '').trim(),
          required: Boolean(q?.required),
        };
      })
      .filter((q: any) => q.question.length > 0);
  }, [tour]);

  /* Time slots */
  const timeSlots: string[] = useMemo(() => {
    if (!tour) return [];
    const opts: any[] = (tour as any).options || [];
    const activeOpt = opts.length > 0 ? opts[selectedOptionId] : null;
    if (activeOpt?.timeSlots?.length) return activeOpt.timeSlots;
    if ((tour as any).schedule?.slots?.length) return (tour as any).schedule.slots;
    return [];
  }, [tour, selectedOptionId]);

  /* Available languages */
  const availableLanguages: string[] = useMemo(() => {
    if (!tour) return ['English'];
    const opts: any[] = (tour as any).options || [];
    const activeOpt = opts.length > 0 ? opts[selectedOptionId] : null;
    if (activeOpt?.languages?.length) return activeOpt.languages;
    if ((tour as any).guideInfo?.supportedLangs?.length) return (tour as any).guideInfo.supportedLangs.map((l: any) => l.language);
    return ['English'];
  }, [tour, selectedOptionId]);

  /* Guest photos aggregated from reviews */
  const guestPhotos = useMemo(() => {
    const photos: string[] = [];
    reviews.forEach((r: any) => { if (r.images?.length) photos.push(...r.images); });
    return photos.slice(0, 8);
  }, [reviews]);

  if (loading) return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <div style={{ width: 48, height: 48, border: '3px solid #fee2e2', borderTopColor: '#309cc7', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!tour) return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Tour Not Found</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>The tour you&apos;re looking for doesn&apos;t exist or has been removed.</p>
      <Link href="/tours" className="btn btn-primary">Browse All Tours</Link>
    </div>
  );

  const data = {
    ...tour,
    reviews_count: Array.isArray(tour.reviews) ? tour.reviews.length : (tour.reviewCount || 0),
    location: tour.location?.name || '',
    category: tour.category?.name || '',
    duration: tour.durationText || tour.duration || '',
    shortDescription: tour.subtitle || tour.shortDescription || '',
    fullDesc: tour.fullDesc || tour.description || '',
    mainImage: tour.mainImage || tour.image,
    sideImages: tour.sideImages || [tour.image, tour.image],
    inclusions: tour.inclusions || tour.includes || [],
    exclusions: tour.exclusions || tour.excludes || [],
    highlights: tour.highlights || ['Premium Experience', 'Expert Local Guide', 'Bosphorus Views'],
    tourContent: tour.tourContent || {},
    itinerary: tour.itinerary?.length > 0 ? tour.itinerary : [
      { title: 'Meeting point', desc: 'Kabataş İskelesi', icon: 'map-pin', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', icon: 'ship', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', icon: 'anchor', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ],
  };

  const shortDescription = String(data.shortDescription || '').trim();
  const itineraryItems = (data.itinerary || []).map((item: any, idx: number) => ({
    title: humanizeLabel(String(item?.title || `Stop ${idx + 1}`)),
    description: String(item?.description || item?.desc || '').trim(),
    duration: humanizeLabel(String(item?.duration || 'Flexible')),
    label: humanizeLabel(String(item?.type || 'Stop')),
    coords: item?.coords || ((item?.lat !== undefined && item?.lng !== undefined) ? [item.lat, item.lng] : null),
  }));

  const aboutActivity = {
    cancellation: String(data.tourContent?.aboutActivity?.cancellation || 'Free cancellation'),
    ticketType: String(data.tourContent?.aboutActivity?.ticketType || 'Mobile ticket'),
    confirmation: String(data.tourContent?.aboutActivity?.confirmation || 'Instant confirmation'),
    pickup: String(
      data.tourContent?.aboutActivity?.pickup ||
      (data.meetingInfo?.meetingType === 'PICKUP_ONLY' || data.meetingInfo?.meetingType === 'MEET_OR_PICKUP'
        ? 'Pickup available'
        : 'Meet at starting point')
    ),
    accessibility: String(data.tourContent?.aboutActivity?.accessibility || ''),
  };

  const aboutActivityItems = [
    { icon: Clock, label: uiText('duration', 'Duration'), value: data.duration },
    { icon: Languages, label: uiText('language', 'Language'), value: availableLanguages.join(', ') },
    { icon: Check, label: uiText('cancellation', 'Cancellation'), value: aboutActivity.cancellation },
    { icon: Ticket, label: uiText('ticket_type', 'Ticket type'), value: aboutActivity.ticketType },
    { icon: Check, label: uiText('confirmation', 'Confirmation'), value: aboutActivity.confirmation },
    { icon: MapPin, label: uiText('pickup', 'Pickup'), value: aboutActivity.pickup },
    { icon: Users, label: uiText('accessibility', 'Accessibility'), value: aboutActivity.accessibility },
  ].filter(item => item.value && String(item.value).trim().length > 0);

  const importantGroups = [
    {
      title: uiText('what_to_bring', 'What to bring'),
      items: (data.tourContent?.important?.whatToBring || []).filter((item: string) => item?.trim()),
    },
    {
      title: uiText('not_allowed', 'Not allowed'),
      items: (data.tourContent?.important?.notAllowed || []).filter((item: string) => item?.trim()),
    },
    {
      title: uiText('not_suitable_for', 'Not suitable for'),
      items: (data.tourContent?.important?.notSuitableFor || []).filter((item: string) => item?.trim()),
    },
    {
      title: uiText('know_before_you_go', 'Know before you go'),
      items: (data.tourContent?.important?.knowBeforeYouGo || []).filter((item: string) => item?.trim()),
    },
  ].filter(group => group.items.length > 0);

  const gallery = [data.mainImage, ...(data.gallery || [])].filter(Boolean);
  const wishlisted = isInWishlist(data.id);

  const resolveImage = (url: string | null | undefined, fallback = '/images/placeholder.jpg'): string =>
    (url && url.trim() !== '') ? url : fallback;

  /* Tour options (variant cards) */
  const tourOptions: any[] = data.options || [];
  const activeOption = tourOptions.length > 0 ? tourOptions[selectedOptionId] : null;

  let originalPrice = 0;
  const packageToursList: any[] = [];
  // Package pricing would require additional API call; skip for now
  // if (data.isGroupPackage && data.packageTourIds?.length) { ... }

  /* Booking Form */
  const today = new Date().toISOString().split('T')[0];

  const updateCount = (type: string, inc: boolean) => {
    setCounts(prev => {
      const val = (prev as any)[type];
      if (inc) return { ...prev, [type]: val + 1 };
      if (type === 'adult' && val <= 1) return prev;
      if (type === 'hours' && val <= 1) return prev;
      if (val <= 0) return prev;
      return { ...prev, [type]: val - 1 };
    });
  };

  let totalPrice = 0;
  let addonsTotal = 0;

  /* Calculate add-ons total */
  tourAddons.forEach((addon: any) => {
    if (selectedAddons.includes(addon.id)) {
      addonsTotal += addon.perPerson ? addon.price * counts.adult : addon.price;
    }
  });

  if (data.pricingType === 'PER_HOUR') {
    const baseP = activeOption?.price || data.basePrice || 0;
    const baseDiscountPct = activeOption ? 0 : (data.basePriceDiscount || 0);
    totalPrice = counts.hours * Math.max(0, baseP * (1 - baseDiscountPct / 100)) + addonsTotal;
  } else {
    const adP = activeOption?.price || data.adultPrice || data.price || 0;
    const adDiscountPct = activeOption ? 0 : (data.adultDiscount || 0);
    const chP = activeOption?.childPrice || data.childPrice || 0;
    const chDiscountPct = activeOption ? 0 : (data.childDiscount || 0);
    const inP = data.infantPrice || 0;
    const inDiscountPct = data.infantDiscount || 0;
    totalPrice = (counts.adult * Math.max(0, adP * (1 - adDiscountPct / 100))) +
      (counts.child * Math.max(0, chP * (1 - chDiscountPct / 100))) +
      (counts.infant * Math.max(0, inP * (1 - inDiscountPct / 100))) +
      addonsTotal;
  }

  const handleBooking = () => {
    addToCart({
      tourId: data.id,
      title: data.title,
      image: data.mainImage,
      price: data.price,
      date: bookDate,
      adults: data.pricingType === 'PER_HOUR' ? 0 : counts.adult,
      children: data.pricingType === 'PER_HOUR' ? 0 : counts.child,
      infants: data.pricingType === 'PER_HOUR' ? 0 : counts.infant,
      hours: data.pricingType === 'PER_HOUR' ? counts.hours : 0,
      pricingType: data.pricingType || 'PER_PERSON',
      total: totalPrice,
      time: selectedTime || undefined,
      language: selectedLang || undefined,
      option: activeOption?.label || undefined,
      addons: selectedAddons,
      bookingAnswers,
    });
    toast(uiText('added_to_cart', 'Added to cart!'), 'success');
  };

  /* Lightbox & Video & Share */
  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(data?.title || '')}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent((data?.title || '') + ' ' + currentUrl)}`,
    email: `mailto:?subject=${encodeURIComponent(data?.title || '')}&body=${encodeURIComponent(currentUrl)}`
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
      const platform = getVideoPlatform(url);
      if (platform === 'youtube') {
        const vid = extractYouTubeId(url);
        if (vid) return `https://www.youtube.com/embed/${vid}`;
      }
      if (platform === 'instagram') {
        const match = url.match(/\/(reel|p)\/([^/?]+)/);
        if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
      }
      if (platform === 'tiktok') {
        const match = url.match(/\/video\/(\d+)/);
        if (match) return `https://www.tiktok.com/embed/v2/${match[1]}`;
      }
    } catch (e) {
      console.error("Error parsing video URL", e);
    }
    return url;
  };

  /* Reviews */

  const submitInlineReply = async (reviewId: string) => {
    if (!inlineReplyText.trim()) return;
    try {
      await reviewsApi.update(reviewId, { adminReply: inlineReplyText });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const t = res.tour || res;
      setReviews(t.reviews || []);
      setInlineReplyId(null);
      setInlineReplyText('');
      toast('Reply posted successfully!', 'success');
    } catch { toast('Failed to post reply', 'error'); }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (reviewForm.images.length + files.length > 3) {
      toast(uiText('max_3_images', 'Maximum 3 images allowed'), 'warning');
      return;
    }

    let processedCount = 0;
    const newImages: string[] = [];

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          const img = new (globalThis as any).Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const MAX_SIZE = 800;

            if (width > height && width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            } else if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            newImages.push(canvas.toDataURL('image/jpeg', 0.6));
            processedCount++;

            if (processedCount === files.length) {
              setReviewForm(prev => ({ ...prev, images: [...prev.images, ...newImages] }));
            }
          };
          img.src = ev.target.result as string;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast(uiText('login_required', 'Please login first'), 'warning'); return; }
    try {
      await reviewsApi.create({
        tourId: data.id,
        rating: reviewForm.rating,
        comment: reviewForm.text,
      });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const tourData = res.tour || res;
      setReviews(tourData.reviews || []);
      setReviewForm({ rating: 5, text: '', images: [] });
      toast(uiText('review_submitted', 'Review submitted successfully!'), 'success');
    } catch (err: any) {
      console.error("Review submission error: ", err);
      toast(uiText('review_error', 'Error submitting review.'), 'error');
    }
  };

  const reviewLabel = data.reviews_count === 1 ? uiText('review', 'Review') : uiText('reviews_label', 'Reviews');
  const avgRating = reviews.length > 0 ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1) : data.rating;

  return (
    <>
      {/* Breadcrumb */}
      <div className="container" style={{ paddingTop: '7rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem', color: '#999', marginBottom: '1rem' }}>
          <Link href="/" style={{ color: '#999', textDecoration: 'none' }}>{t('home') || 'Home'}</Link>
          <span>/</span>
          <Link href="/tours" style={{ color: '#999', textDecoration: 'none' }}>{t('all_tours') || 'Tours'}</Link>
          <span>/</span>
          <span style={{ color: 'var(--secondary)', fontWeight: 600 }}>{data.title}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="container gyg-main-content" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '3rem', alignItems: 'start', paddingBottom: '6rem' }}>
        {/* Left */}
        <div>
          {/* GYG Mosaic Gallery */}
          <div style={{ marginBottom: '1rem', position: 'relative' }}>
            {/* Mobile swipeable strip */}
            <div className="gallery-mobile-strip" style={{ display: 'none' }}>
              <div style={{ display: 'flex', scrollSnapType: 'x mandatory', overflowX: 'auto', gap: 0, borderRadius: 16, WebkitOverflowScrolling: 'touch' }}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const idx = Math.round(el.scrollLeft / el.clientWidth);
                  setActiveGalleryIdx(idx);
                }}>
                {gallery.map((img, i) => (
                  <div key={i} style={{ scrollSnapAlign: 'start', flexShrink: 0, width: '100%', height: 280, position: 'relative' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(i); }}>
                    <Image src={img} alt={`${data.title} ${i + 1}`} fill sizes="100vw" style={{ objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
              {gallery.length > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8 }}>
                  {gallery.slice(0, 5).map((_, i) => (
                    <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: activeGalleryIdx === i ? 'var(--primary)' : '#cbd5e1', transition: 'all 0.2s' }} />
                  ))}
                </div>
              )}
            </div>

            {/* Desktop mosaic: 4-slot layout */}
            <div className="gallery-desktop-mosaic" style={{ borderRadius: 24, overflow: 'hidden', height: 480 }}>
              {data.verticalVideo ? (
                // PREMIUM: Vertical Video + Photos
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', height: '100%' }}>
                  <div style={{ width: '100%', height: '100%', background: '#000' }}>
                    <iframe src={getEmbedUrl(data.verticalVideo)} style={{ width: '100%', height: '100%', border: 'none' }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                  </div>
                  {gallery.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
                      <div style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden', minHeight: 0 }}
                        onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}>
                        <Image src={gallery[0]} alt={data.title} fill sizes="50vw" style={{ objectFit: 'cover' }} />
                      </div>
                      {gallery.length > 1 && (
                        <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minHeight: 0 }}>
                          <div style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                            onClick={() => { setLightboxOpen(true); setLightboxIdx(1); }}>
                            <Image src={gallery[1]} alt="Gallery" fill sizes="25vw" style={{ objectFit: 'cover' }} />
                          </div>
                          {gallery[2] && (
                            <div style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                              onClick={() => { setLightboxOpen(true); setLightboxIdx(2); }}>
                              <Image src={gallery[2]} alt="Gallery" fill sizes="25vw" style={{ objectFit: 'cover' }} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : gallery.length >= 4 ? (
                // GYG 4-slot mosaic: left tall, center wide, right stacked
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '0.5rem', height: '100%' }}>
                  <div style={{ gridRow: '1 / 3', position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}>
                    <Image src={gallery[0]} alt={data.title} fill sizes="33vw" style={{ objectFit: 'cover' }} />
                  </div>
                  <div style={{ gridColumn: '2 / 4', position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(1); }}>
                    <Image src={gallery[1]} alt="Gallery" fill sizes="66vw" style={{ objectFit: 'cover' }} />
                    {data.videoUrl && (
                      <button onClick={(e) => { e.stopPropagation(); setVideoModalOpen(true); }}
                        style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.7)', border: 'none', color: 'white', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600 }}>
                        <Play size={14} fill="white" /> Video
                      </button>
                    )}
                  </div>
                  <div style={{ position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(2); }}>
                    <Image src={gallery[2]} alt="Gallery" fill sizes="33vw" style={{ objectFit: 'cover' }} />
                  </div>
                  <div style={{ position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(3); }}>
                    <Image src={gallery[3]} alt="Gallery" fill sizes="33vw" style={{ objectFit: 'cover' }} />
                    {gallery.length > 4 && (
                      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.1rem', fontWeight: 700 }}>
                        +{gallery.length - 4} more
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                // Standard: main + side
                <div style={{ display: 'grid', gridTemplateColumns: gallery.length > 1 ? '2fr 1fr' : '1fr', gap: '0.5rem', height: '100%' }}>
                  <div style={{ position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                    onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}>
                    <Image src={gallery[0]} alt={data.title} fill sizes="66vw" style={{ objectFit: 'cover' }} />
                  </div>
                  {gallery.length > 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
                      {gallery[1] && (
                        <div style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden', minHeight: 0 }}
                          onClick={() => { setLightboxOpen(true); setLightboxIdx(1); }}>
                          <Image src={gallery[1]} alt="Gallery" fill sizes="33vw" style={{ objectFit: 'cover' }} />
                        </div>
                      )}
                      {gallery[2] && (
                        <div style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden', minHeight: 0 }}
                          onClick={() => { setLightboxOpen(true); setLightboxIdx(2); }}>
                          <Image src={gallery[2]} alt="Gallery" fill sizes="33vw" style={{ objectFit: 'cover' }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* View All Photos Button */}
            <button 
              onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}
              style={{
                position: 'absolute', right: 20, bottom: 20,
                background: 'white', color: 'var(--secondary)',
                border: 'none', padding: '0.6rem 1.2rem',
                borderRadius: 8, fontWeight: 600, fontSize: '0.9rem',
                display: 'flex', alignItems: 'center', gap: 6,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)', cursor: 'pointer',
                transition: 'transform 0.2s', zIndex: 10
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <LayoutGrid size={16} /> {uiText('view_all_photos', 'View all photos')} ({gallery.length})
            </button>
          </div>

          {/* Short Description */}
          {shortDescription && (
            <div className="gyg-short-description">
              <p>{shortDescription}</p>
            </div>
          )}

          {/* GYG Header — Title, Meta, Actions, Trust Badges */}
          <div className="gyg-pdp-header">
            <div className="gyg-pdp-header-top">
              <div>
                <h1 className="gyg-pdp-title">{data.title}</h1>
                {data.isGroupPackage && (
                  <span className="gyg-pdp-combo-badge">🌟 Combo Deal</span>
                )}
                <div className="gyg-pdp-meta">
                  <span className="gyg-pdp-meta-item"><Star size={16} style={{ fill: '#ffb800', color: '#ffb800' }} /> {data.rating} ({data.reviews_count} {reviewLabel})</span>
                  <span className="gyg-pdp-meta-item"><Clock size={16} /> {data.duration}</span>
                  <span className="gyg-pdp-meta-item"><MapPin size={16} /> {data.location}</span>
                </div>
              </div>
              <div className="gyg-pdp-actions">
                {data.videoUrl && (
                  <button className="gyg-pdp-action-btn gyg-pdp-action-video" onClick={() => setVideoModalOpen(true)}>
                    <Play size={18} fill="currentColor" /> {uiText('watch_video', 'Watch video')}
                  </button>
                )}
                <button className={`gyg-pdp-action-btn${wishlisted ? ' active' : ''}`} onClick={() => toggleWishlist(data.id)}>
                  <Heart size={18} style={wishlisted ? { fill: '#ff5a5f', color: '#ff5a5f' } : {}} /> {uiText('save', 'Save')}
                </button>
                <button className="gyg-pdp-action-btn" onClick={() => setShareModalOpen(true)}>
                  <Share2 size={18} /> {uiText('share', 'Share')}
                </button>
              </div>
            </div>

            {/* GYG Trust Badges */}
            <div className="gyg-trust-badges">
              <div className="gyg-trust-badge">
                <Check size={16} className="gyg-trust-icon" />
                <span>Free cancellation</span>
              </div>
              {data.duration && (
                <div className="gyg-trust-badge">
                  <Clock size={16} className="gyg-trust-icon" />
                  <span>{data.duration}</span>
                </div>
              )}
              {data.guideInfo?.hasGuides && (
                <div className="gyg-trust-badge">
                  <Users size={16} className="gyg-trust-icon" />
                  <span>{uiText('live_guide', 'Live tour guide')}</span>
                </div>
              )}
              {data.audioGuide?.enabled && (
                <div className="gyg-trust-badge">
                  <Headphones size={16} className="gyg-trust-icon" />
                  <span>{uiText('audio_guide', 'Audio guide')}</span>
                </div>
              )}
              {availableLanguages.length > 0 && (
                <div className="gyg-trust-badge">
                  <Languages size={16} className="gyg-trust-icon" />
                  <span>{availableLanguages.slice(0, 2).join(', ')}{availableLanguages.length > 2 ? ` +${availableLanguages.length - 2}` : ''}</span>
                </div>
              )}
              <div className="gyg-trust-badge">
                <Ticket size={16} className="gyg-trust-icon" />
                <span>{data.pricingType === 'PER_HOUR' ? uiText('per_hour', 'Per hour') : data.pricingType === 'PER_GROUP' ? uiText('per_group', 'Per group') : uiText('per_person', 'Per person')}</span>
              </div>
            </div>
          </div>

          {/* About This Activity */}
          {aboutActivityItems.length > 0 && (
            <div className="gyg-section">
              <h3 className="gyg-section-title">{uiText('about_this_activity', 'About this activity')}</h3>
              <div className="gyg-activity-grid">
                {aboutActivityItems.map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={`${item.label}-${item.value}`} className="gyg-activity-card">
                      <div className="gyg-activity-icon"><Icon size={18} /></div>
                      <div>
                        <div className="gyg-activity-label">{item.label}</div>
                        <div className="gyg-activity-value">{humanizeLabel(String(item.value))}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Itinerary */}
          <div className="gyg-section">
            <h3 className="gyg-section-title">{uiText('itinerary', 'Itinerary')}</h3>
            <div className="gyg-itinerary-layout">
              <div ref={itineraryRef} className="gyg-itinerary-list">
                {itineraryItems.map((item: any, idx: number) => (
                  <div key={idx} className="gyg-itinerary-step itinerary-step--hidden">
                    <div className="gyg-itinerary-step-badge">{idx + 1}</div>
                    <div className="gyg-itinerary-step-body">
                      <div className="gyg-itinerary-step-top">
                        <span className="gyg-itinerary-step-label">{item.label}</span>
                        <span className="gyg-itinerary-step-duration">{item.duration}</span>
                      </div>
                      <h4>{item.title}</h4>
                      {item.description && <p>{item.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
              <div ref={mapRef} className="gyg-itinerary-map" />
            </div>
          </div>

          {/* Highlights */}
          <div className="gyg-section">
            <h3 className="gyg-section-title">{uiText('highlights', 'Highlights')}</h3>
            <ul className="gyg-highlights-list">
              {data.highlights.map((h: string, i: number) => (
                <li key={i} className="gyg-highlight-item">
                  <Check size={18} className="gyg-highlight-icon" /> {h}
                </li>
              ))}
            </ul>
          </div>

          {/* Full Description */}
          {data.fullDesc && (
            <div className="gyg-section">
              <h3 className="gyg-section-title">{uiText('description', 'Full description')}</h3>
              <div className="gyg-description-body" dangerouslySetInnerHTML={{ __html: sanitizeHtml(data.fullDesc) }} />
            </div>
          )}

          {/* Includes / Not Included */}
          {(data.inclusions?.length > 0 || data.exclusions?.length > 0) && (
            <div className="gyg-section">
              <div className="gyg-includes-grid">
                {data.inclusions?.length > 0 && (
                  <div>
                    <h4 className="gyg-includes-heading">{uiText('included', "What's included")}</h4>
                    <ul className="gyg-includes-list">
                      {data.inclusions.map((item: string, i: number) => (
                        <li key={i} className="gyg-include-item gyg-include-item--yes">
                          <Check size={16} /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {data.exclusions?.length > 0 && (
                  <div>
                    <h4 className="gyg-includes-heading">{uiText('not_included', 'Not included')}</h4>
                    <ul className="gyg-includes-list">
                      {data.exclusions.map((item: string, i: number) => (
                        <li key={i} className="gyg-include-item gyg-include-item--no">
                          <X size={16} /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Meeting & Pickup Options */}
          {data.meetingInfo && data.meetingInfo.meetingType && data.meetingInfo.meetingType !== 'NONE' && (
            <div className="gyg-section gyg-meeting-section">
              <h3 className="gyg-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={24} style={{ color: 'var(--primary)' }} />
                {uiText('meeting_points', 'Meeting points')}
              </h3>

              <div className="gyg-meeting-stack">
                {(data.meetingInfo.meetingType === 'PICKUP_ONLY' || data.meetingInfo.meetingType === 'MEET_OR_PICKUP') && (
                  <div className="gyg-meeting-card">
                    <h4 className="gyg-meeting-heading">
                      <Check size={18} style={{ color: '#0f766e' }} /> {uiText('pickup_from', 'Pickup from')}
                    </h4>
                    {data.meetingInfo.pickupGeneralAreas && data.meetingInfo.pickupSpecificLocs?.length > 0 && (
                      <div className="gyg-meeting-pill-row">
                        {data.meetingInfo.pickupSpecificLocs.map((loc: string) => (
                          <span key={loc} className="gyg-meeting-pill">
                            {humanizeLabel(loc)}
                          </span>
                        ))}
                      </div>
                    )}
                    {data.meetingInfo.pickupStartValue > 0 && (
                      <div className="gyg-meeting-copy">
                        Pickup starts <strong>{data.meetingInfo.pickupStartValue} {humanizeLabel(data.meetingInfo.pickupStartUnit)}</strong> before departure.
                      </div>
                    )}
                    {data.meetingInfo.pickupDetails && (
                      <div className="gyg-meeting-note">
                        {data.meetingInfo.pickupDetails}
                      </div>
                    )}
                  </div>
                )}

                {(data.meetingInfo.meetingType === 'MEET_AT_POINT' || data.meetingInfo.meetingType === 'MEET_OR_PICKUP') && data.meetingInfo.meetingPoints?.length > 0 && (
                  <div className="gyg-meeting-card">
                    <h4 className="gyg-meeting-heading">
                      <MapPin size={18} style={{ color: '#0f766e' }} /> {uiText('meet_at', 'Meet at')}
                    </h4>
                    <div className="gyg-meeting-point-list">
                      {data.meetingInfo.meetingPoints.map((mp: any, i: number) => (
                        <div key={i} className="gyg-meeting-point-card">
                          <strong>{mp.address}</strong>
                          {mp.instructions && <span>{mp.instructions}</span>}
                        </div>
                      ))}
                      {data.meetingInfo.meetingPoints.some((mp: any) => mp.lat && mp.lng) && (
                        <div className="gyg-meeting-map" ref={meetingMapRef} />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Important Information */}
          {(importantGroups.length > 0 || data.importantInfo?.length > 0) && (
            <div className="gyg-section">
              <h3 className="gyg-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Info size={22} style={{ color: 'var(--primary)' }} />
                {uiText('important_info', 'Important information')}
              </h3>
              {importantGroups.length > 0 ? (
                <div className="gyg-important-groups">
                  {importantGroups.map(group => (
                    <div key={group.title} className="gyg-important-group-card">
                      <h4>{group.title}</h4>
                      <ul className="gyg-important-list gyg-important-list--grouped">
                        {group.items.map((info: string, idx: number) => (
                          <li key={`${group.title}-${idx}`} className="gyg-important-item">
                            <div className="gyg-important-num">{idx + 1}</div>
                            <span>{humanizeLabel(info)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="gyg-important-list">
                  {data.importantInfo.map((info: string, idx: number) => (
                    <li key={idx} className="gyg-important-item">
                      <div className="gyg-important-num">{idx + 1}</div>
                      <span>{humanizeLabel(info)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Secondary Details */}
          {((tourOptions.length > 0 && availabilityChecked) || (data.isGroupPackage && packageToursList.length > 0) || (data.guideInfo?.hasGuides && data.guideInfo.supportedLangs?.length > 0) || data.audioGuide?.enabled) && (
            <>
              {/* GYG Options Panel — shown after availability check */}
              {tourOptions.length > 0 && availabilityChecked && (
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', marginBottom: '1rem', color: 'var(--secondary)' }}>
                    {uiText('choose_your_option', 'Choose your option')}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {tourOptions.map((opt: any, idx: number) => {
                      const active = idx === selectedOptionId;
                      return (
                        <div key={idx}
                          onClick={() => { setSelectedOptionId(idx); setSelectedTime(null); setSelectedLang(null); }}
                          style={{
                            border: active ? '2px solid var(--primary)' : '1.5px solid #e2e8f0',
                            borderRadius: 16, padding: '1.25rem', cursor: 'pointer',
                            background: active ? '#f0f9ff' : 'white',
                            transition: 'all 0.2s',
                          }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>{opt.label || `Option ${idx + 1}`}</h4>
                              {opt.description && <p style={{ margin: '0.3rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>{opt.description}</p>}
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--accent-warm)' }}>{formatPrice(opt.price)}</div>
                              <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{opt.pricingType === 'PER_GROUP' ? uiText('per_group', 'Per group') : uiText('per_person', 'Per person')}</div>
                            </div>
                          </div>
                          {active && opt.inclusions?.length > 0 && (
                            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                              {opt.inclusions.map((inc: string, i: number) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#475569', marginBottom: 4 }}>
                                  <Check size={14} style={{ color: '#22c55e' }} /> {inc}
                                </div>
                              ))}
                            </div>
                          )}
                          {active && opt.cancellation && (
                            <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: '#16a34a', fontWeight: 600 }}>
                              ✓ {opt.cancellation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Package Inclusions */}
              {data.isGroupPackage && packageToursList.length > 0 && (
                <div style={{ marginBottom: '3rem', padding: '2rem', background: '#f8fafc', borderRadius: 24, border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>{uiText('tours_included_in_package', 'Tours included in this combo')}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {packageToursList.map(pt => (
                      <Link href={`/tours/${pt.slug || pt.id}`} key={pt.id} style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'white', borderRadius: 16, textDecoration: 'none', color: 'inherit', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                        <img src={pt.image || pt.mainImage} alt={pt.title} style={{ width: 80, height: 80, borderRadius: 12, objectFit: 'cover' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                          <strong style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{pt.title}</strong>
                          <span style={{ color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={14} /> {pt.duration} • <span style={{ textDecoration: 'line-through' }}>{formatPrice(pt.price || pt.basePrice)}</span>
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Guide Options — reorganized with subsections */}
              {data.guideInfo?.hasGuides && data.guideInfo.supportedLangs?.length > 0 && (
                <div style={{ marginBottom: '3rem', padding: '1.5rem', background: '#f8fafc', borderRadius: 20, border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.2rem', color: '#1e293b' }}>
                    <Check size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--primary)' }} />
                    {uiText('guide_options', 'Guide options')}
                  </h3>

                  {data.guideInfo.inPersonType === 'OFFICIAL' && (
                    <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e', fontWeight: 600 }}>
                      <Check size={18} /> {uiText('official_guide', 'Official guide available')}
                    </div>
                  )}

                  {data.guideInfo.supportedLangs.some((l: any) => l.inPerson) && (
                    <div style={{ marginBottom: '1rem' }}>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                        In-person guide
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {data.guideInfo.supportedLangs.filter((l: any) => l.inPerson).map((lang: any, i: number) => (
                          <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>{lang.language}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.guideInfo.supportedLangs.some((l: any) => l.audio) && (
                    <div style={{ marginBottom: '1rem' }}>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                        Audio guide
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {data.guideInfo.supportedLangs.filter((l: any) => l.audio).map((lang: any, i: number) => (
                          <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>{lang.language}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.guideInfo.supportedLangs.some((l: any) => l.written) && (
                    <div>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                        Written guide
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {data.guideInfo.supportedLangs.filter((l: any) => l.written).map((lang: any, i: number) => (
                          <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>{lang.language}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Audio Guide Section */}
              {data.audioGuide?.enabled && (
                <div style={{ marginBottom: '3rem', padding: '1.5rem', background: 'linear-gradient(135deg, #f0f9ff 0%, #f8fafc 100%)', borderRadius: 20, border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', marginBottom: '1rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Headphones size={22} style={{ color: 'var(--primary)' }} />
                    {uiText('audio_guide', 'Audio guide')}
                  </h3>
                  {data.audioGuide.description && (
                    <p style={{ color: '#475569', marginBottom: '1rem', lineHeight: 1.7 }}>{data.audioGuide.description}</p>
                  )}
                  {data.audioGuide.languages?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {data.audioGuide.languages.map((lang: string, i: number) => (
                        <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>
                          {lang}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Guest Photos */}
          {guestPhotos.length > 0 && (
            <div className="gyg-section">
              <h3 className="gyg-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Camera size={22} style={{ color: 'var(--primary)' }} />
                {uiText('guest_photos', 'Guest photos')}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.5rem' }}>
                {guestPhotos.map((photo: string, i: number) => (
                  <div key={i} style={{ position: 'relative', paddingBottom: '100%', borderRadius: 12, overflow: 'hidden', cursor: 'pointer' }}
                    onClick={() => { setReviewLightboxImages(guestPhotos); setReviewLightboxIdx(i); setReviewLightboxOpen(true); }}>
                    <Image src={photo} alt={`Guest photo ${i + 1}`} fill sizes="150px" style={{ objectFit: 'cover', transition: 'transform 0.3s' }} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="gyg-section">
            <h3 className="gyg-section-title">
              {uiText('reviews_title', 'Guest reviews')} ({reviews.length})
            </h3>

            <div className="gyg-reviews-summary">
              <div className="gyg-reviews-score">
                <div className="gyg-reviews-big-num">{avgRating}</div>
                <div style={{ color: '#ffb800' }}>{'★'.repeat(Math.round(Number(avgRating)))}</div>
              </div>
              <p style={{ color: '#666', margin: 0 }}>{(t('based_on_reviews') && t('based_on_reviews') !== 'based_on_reviews' ? t('based_on_reviews').replace('{count}', String(reviews.length)) : `Based on ${reviews.length} reviews`)}</p>
            </div>

            {reviews.map((rev: any, idx: number) => {
              const colors = ['purple', 'blue', 'orange', 'green'];
              const bgColors: Record<string, string> = { purple: '#9b59b6', blue: '#3498db', orange: '#e67e22', green: '#27ae60' };
              const col = colors[idx % colors.length];
              return (
                <div key={rev.id || idx} style={{ padding: '1.5rem', marginBottom: '1rem', background: 'white', borderRadius: 16, border: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: bgColors[col], display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700 }}>
                      {(rev.user?.name || rev.userName)?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--primary)' }}>{rev.user?.name || rev.userName || 'Guest'}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#999' }}>{rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : rev.date} - {uiText('verified_booking', 'Verified booking')}</div>
                    </div>
                  </div>
                  <div style={{ color: '#ffb800', marginBottom: '0.5rem' }}>{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</div>
                  <p style={{ color: '#4b5563', lineHeight: 1.8 }}>{rev.comment || rev.text}</p>
                  
                  {rev.images && rev.images.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '1rem', flexWrap: 'wrap' }}>
                      {rev.images.map((img: string, i: number) => (
                        <div 
                          key={i} 
                          onClick={() => {
                            setReviewLightboxImages(rev.images);
                            setReviewLightboxIdx(i);
                            setReviewLightboxOpen(true);
                          }}
                          style={{ width: 80, height: 80, borderRadius: 8, overflow: 'hidden', cursor: 'pointer', border: '1px solid #eee' }}
                        >
                          <img src={img} alt="Review attachment" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Admin Reply */}
                  {rev.adminReply && (
                    <div style={{ marginTop: '1.5rem', background: '#f8fafc', padding: '1.5rem', borderRadius: 12, borderLeft: '4px solid var(--primary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.5rem' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' }}>
                          S
                        </div>
                        <div>
                          <strong style={{ color: '#1e293b', display: 'block', fontSize: '0.95rem' }}>{rev.adminName || 'SeaLand Trip'}</strong>
                          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{rev.adminReplyDate} - Manager</span>
                        </div>
                      </div>
                      <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, margin: 0, paddingLeft: '2.8rem' }}>
                        {rev.adminReply}
                      </p>
                    </div>
                  )}

                  {/* Inline Admin Reply Form */}
                  {isAdmin && (
                    <div style={{ marginTop: '1rem' }}>
                      {inlineReplyId === rev.id ? (
                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <textarea
                            value={inlineReplyText}
                            onChange={(e) => setInlineReplyText(e.target.value)}
                            placeholder="Write your official response..."
                            rows={3}
                            style={{ width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', resize: 'vertical', fontFamily: 'inherit', marginBottom: '0.5rem', outline: 'none' }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn btn-ghost" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setInlineReplyId(null)}>Cancel</button>
                            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => submitInlineReply(rev.id)}>Post Reply</button>
                          </div>
                        </div>
                      ) : (
                        <button
                          className="btn btn-ghost"
                          style={{ color: 'var(--primary)', fontSize: '0.85rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            setInlineReplyId(rev.id);
                            setInlineReplyText(rev.adminReply || '');
                          }}
                        >
                          <MessageSquare size={14} /> {rev.adminReply ? 'Edit Reply' : 'Reply to Review'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Review Form */}
            {user && (
              <form onSubmit={submitReview} style={{ marginTop: '2rem', padding: '2rem', background: '#fafafa', borderRadius: 20 }}>
                <h4 style={{ marginBottom: '1rem' }}>{uiText('write_review', 'Write a review')}</h4>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>{uiText('overall_rating', 'Overall')}</label>
                    <select value={reviewForm.rating} onChange={e => setReviewForm(p => ({ ...p, rating: Number(e.target.value) }))} style={{ padding: '0.5rem', borderRadius: 8, border: '1px solid #ddd' }}>
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}
                    </select>
                  </div>
                </div>

                {/* Image Upload Area */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', marginBottom: 8 }}>
                    {uiText('add_photos', 'Add photos')} <span style={{ color: '#999', fontSize: '0.8rem', fontWeight: 400 }}>(Max 3)</span>
                  </label>
                  
                  {reviewForm.images.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {reviewForm.images.map((img, idx) => (
                        <div key={idx} style={{ position: 'relative', width: 80, height: 80, borderRadius: 8, overflow: 'hidden', border: '1px solid #ddd' }}>
                          <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button 
                            type="button" 
                            onClick={() => setReviewForm(p => ({ ...p, images: p.images.filter((_, i) => i !== idx) }))}
                            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 12 }}>
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {reviewForm.images.length < 3 && (
                    <div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        multiple 
                        onChange={handleImageUpload} 
                        id="review-image-upload" 
                        style={{ display: 'none' }} 
                      />
                      <label 
                        htmlFor="review-image-upload" 
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.5rem 1rem', background: 'white', border: '1px dashed #ccc', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem', color: '#666', transition: 'all 0.2s' }}>
                        <Plus size={16} /> {uiText('upload_photo', 'Upload photo')}
                      </label>
                    </div>
                  )}
                </div>

                <textarea value={reviewForm.text} onChange={e => setReviewForm(p => ({ ...p, text: e.target.value }))} placeholder={uiText('review_placeholder', 'Share your experience...')}
                  rows={4} required style={{ width: '100%', padding: '1rem', borderRadius: 12, border: '1px solid #ddd', outline: 'none', resize: 'vertical', marginBottom: '1rem' }} />
                <button type="submit" className="btn btn-primary" style={{ padding: '1rem 2rem' }}>{uiText('submit_review', 'Submit review')}</button>
              </form>
            )}
          </div>
        </div>

        {/* ── Right column: GYG-style Booking Widget ── */}
        <div className="tour-detail-sidebar" style={{ position: 'sticky', top: 90, alignSelf: 'start' }}>
          <div className="booking-widget" style={{ background: 'white', borderRadius: 24, boxShadow: '0 10px 40px rgba(0,0,0,0.08)', overflow: 'hidden' }}>

            {/* Header: price */}
            <div style={{ padding: '1.5rem 1.5rem 1rem' }}>
              {data.customTag && (
                <span style={{ display: 'inline-block', background: 'var(--secondary)', color: 'white', padding: '3px 10px', borderRadius: 20, fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  {data.customTag}
                </span>
              )}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>From</span>
                {(() => {
                  const base = activeOption ? activeOption.price : (data.adultPrice || data.price || data.basePrice || 0);
                  const disc = activeOption ? 0 : (data.adultDiscount || data.basePriceDiscount || 0);
                  const final_price = disc > 0 ? base * (1 - disc / 100) : base;
                  const otaP = data.otaPrice || 0;
                  return (<>
                    {otaP > 0 && otaP > final_price && (
                      <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.9rem' }}>
                        {formatPrice(otaP)} <span style={{ fontSize: '0.6rem', opacity: 0.7 }}>on GYG</span>
                      </span>
                    )}
                    {disc > 0 && !otaP && <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '1rem' }}>{formatPrice(base)}</span>}
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: data.isGroupPackage ? '#ff3b30' : 'var(--secondary)' }}>{formatPrice(final_price)}</span>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                      {activeOption?.pricingType === 'PER_GROUP' ? '/ group' : data.pricingType === 'PER_HOUR' ? '/ hour' : '/ person'}
                    </span>
                    {otaP > 0 && otaP > final_price && (
                      <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
                        🏷️ Save {Math.round((1 - final_price / otaP) * 100)}% direct
                      </span>
                    )}
                    {disc > 0 && !otaP && (
                      <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700 }}>SAVE {disc}%</span>
                    )}
                  </>);
                })()}
              </div>
              {/* Loyalty points preview */}
              {(() => {
                const base = activeOption ? activeOption.price : (data.adultPrice || data.price || 0);
                const pts = Math.floor(base * counts.adult * 10);
                if (pts <= 0) return null;
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: '0.5rem', padding: '0.4rem 0.6rem', background: '#fef9c3', borderRadius: 8, fontSize: '0.75rem', color: '#854d0e' }}>
                    <Trophy size={12} /> Earn <strong>{pts} SeaLand Club points</strong> with this booking
                  </div>
                );
              })()}
            </div>

            {/* Step 1: Guests pill */}
            <div style={{ padding: '0 1.5rem', marginBottom: '0.5rem' }}>
              <button type="button" ref={guestsPillRef}
                onClick={() => { const opening = !guestsOpen; setGuestsOpen(opening); setDateOpen(false); setLangOpen(false); if (opening) setGuestsPos(snapshotPopupPos(guestsPillRef)); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '0.75rem 1rem', background: guestsOpen ? '#f0f9ff' : '#f8fafc', border: guestsOpen ? '2px solid var(--primary)' : '1.5px solid #e2e8f0', borderRadius: 12, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, color: '#1e293b', textAlign: 'left' }}>
                <Users size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span style={{ flex: 1 }}>
                  {data.pricingType === 'PER_HOUR'
                    ? `${counts.hours} hour${counts.hours !== 1 ? 's' : ''}`
                    : `Adult × ${counts.adult}${counts.child > 0 ? `, Child × ${counts.child}` : ''}${counts.infant > 0 ? `, Infant × ${counts.infant}` : ''}`
                  }
                </span>
                <ChevronDown size={16} style={{ color: '#94a3b8', transform: guestsOpen ? 'rotate(180deg)' : '', transition: '0.2s' }} />
              </button>

              {/* Guests popup */}
              {guestsOpen && typeof document !== 'undefined' && createPortal(
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setGuestsOpen(false)} />
                  <div style={{ ...guestsPos, zIndex: 100003 }}>
                    <div style={{ background: 'white', borderRadius: 16, boxShadow: '0 20px 40px rgba(0,0,0,0.15)', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
                      {data.pricingType === 'PER_HOUR' ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0' }}>
                          <div><span style={{ fontWeight: 700 }}>Hours</span><br /><span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Minimum 1 hour</span></div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                            <button type="button" disabled={counts.hours <= 1} onClick={() => updateCount('hours', false)}
                              style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={13} /></button>
                            <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{counts.hours}</span>
                            <button type="button" onClick={() => updateCount('hours', true)}
                              style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={13} /></button>
                          </div>
                        </div>
                      ) : (
                        [
                          { type: 'adult', label: 'Adult', sub: 'Age 13+', min: 1 },
                          { type: 'child', label: 'Child', sub: 'Age 2–12', min: 0 },
                          { type: 'infant', label: 'Infant', sub: 'Under 2', min: 0 },
                        ].map(({ type, label, sub, min }) => (
                          <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: type !== 'infant' ? '1px solid #f1f5f9' : 'none' }}>
                            <div><span style={{ fontWeight: 700 }}>{label}</span><br /><span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>({sub})</span></div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                              <button type="button" disabled={(counts as any)[type] <= min} onClick={() => updateCount(type, false)}
                                style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={13} /></button>
                              <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{(counts as any)[type]}</span>
                              <button type="button" onClick={() => updateCount(type, true)}
                                style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={13} /></button>
                            </div>
                          </div>
                        ))
                      )}
                      <button type="button" onClick={() => setGuestsOpen(false)}
                        style={{ width: '100%', marginTop: '0.75rem', padding: '0.7rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>
                        Continue
                      </button>
                    </div>
                  </div>
                </>,
                document.body
              )}
            </div>

            {/* Step 2: Date pill */}
            <div style={{ padding: '0 1.5rem', marginBottom: '0.5rem' }}>
              <button type="button" ref={datePillRef}
                onClick={() => { const opening = !dateOpen; setDateOpen(opening); setGuestsOpen(false); setLangOpen(false); if (opening) setDatePos(snapshotPopupPos(datePillRef)); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '0.75rem 1rem', background: dateOpen ? '#f0f9ff' : '#f8fafc', border: dateOpen ? '2px solid var(--primary)' : '1.5px solid #e2e8f0', borderRadius: 12, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, color: '#1e293b', textAlign: 'left' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <span style={{ flex: 1 }}>
                  {bookDate
                    ? new Date(bookDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
                    : 'Select date'}
                </span>
                <ChevronDown size={16} style={{ color: '#94a3b8', transform: dateOpen ? 'rotate(180deg)' : '', transition: '0.2s' }} />
              </button>

              {dateOpen && typeof document !== 'undefined' && createPortal(
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setDateOpen(false)} />
                  <div style={{ ...datePos, zIndex: 100003 }}>
                    <div style={{ background: 'white', borderRadius: 16, boxShadow: '0 20px 40px rgba(0,0,0,0.15)', padding: '0.75rem', border: '1px solid #e2e8f0' }}>
                      <DatePicker
                        value={bookDate}
                        min={today}
                        inline={true}
                        onChange={(d) => { setBookDate(d); setAvailabilityChecked(false); setSelectedTime(null); setDateOpen(false); }}
                        availableDays={data.schedule?.days || data.availableDays || [0, 1, 2, 3, 4, 5, 6]}
                      />
                    </div>
                  </div>
                </>,
                document.body
              )}
            </div>

            {/* Language pill */}
            <div style={{ padding: '0 1.5rem', marginBottom: '0.75rem' }}>
              <button type="button" ref={langPillRef}
                onClick={() => { const opening = !langOpen; setLangOpen(opening); setGuestsOpen(false); setDateOpen(false); if (opening) setLangPos(snapshotPopupPos(langPillRef)); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '0.75rem 1rem', background: langOpen ? '#f0f9ff' : '#f8fafc', border: langOpen ? '2px solid var(--primary)' : '1.5px solid #e2e8f0', borderRadius: 12, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, color: '#1e293b', textAlign: 'left' }}>
                <Languages size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span style={{ flex: 1 }}>
                  {(() => {
                    const flagMap: Record<string, string> = { English: '🇬🇧', Turkish: '🇹🇷', Russian: '🇷🇺', German: '🇩🇪', French: '🇫🇷', Spanish: '🇪🇸', Arabic: '🇸🇦', Italian: '🇮🇹' };
                    const lang = selectedLang || availableLanguages[0] || 'English';
                    return `${flagMap[lang] || '🌐'} ${lang}`;
                  })()}
                </span>
                <ChevronDown size={16} style={{ color: '#94a3b8', transform: langOpen ? 'rotate(180deg)' : '', transition: '0.2s' }} />
              </button>

              {langOpen && typeof document !== 'undefined' && createPortal(
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setLangOpen(false)} />
                  <div style={{ ...langPos, zIndex: 100003 }}>
                    <div style={{ background: 'white', borderRadius: 16, boxShadow: '0 20px 40px rgba(0,0,0,0.15)', padding: '0.5rem', border: '1px solid #e2e8f0' }}>
                      {availableLanguages.map((lang: string) => {
                        const flagMap: Record<string, string> = { English: '🇬🇧', Turkish: '🇹🇷', Russian: '🇷🇺', German: '🇩🇪', French: '🇫🇷', Spanish: '🇪🇸', Arabic: '🇸🇦', Italian: '🇮🇹', Chinese: '🇨🇳', Japanese: '🇯🇵', Korean: '🇰🇷' };
                        const active = (selectedLang || availableLanguages[0]) === lang;
                        return (
                          <button key={lang} type="button"
                            onClick={() => { setSelectedLang(lang); setLangOpen(false); }}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.8rem', background: active ? '#f0f9ff' : 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: active ? 700 : 500, color: '#1e293b', textAlign: 'left' }}>
                            <span>{flagMap[lang] || '🌐'} {lang}</span>
                            {active && <Check size={14} strokeWidth={3} style={{ color: 'var(--primary)' }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>,
                document.body
              )}
            </div>

            {/* Check Availability CTA */}
            {!availabilityChecked && (
              <div style={{ padding: '0 1.5rem 1.25rem' }}>
                <button type="button" onClick={() => {
                  setAvailabilityChecked(true);
                  if (!selectedTime && timeSlots.length > 0) setSelectedTime(timeSlots[0]);
                  if (!selectedLang && availableLanguages.length > 0) setSelectedLang(availableLanguages[0]);
                }} style={{ width: '100%', padding: '1rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '1rem', cursor: 'pointer' }}>
                  Check Availability
                </button>
              </div>
            )}

            {/* Steps revealed after availability check */}
            {availabilityChecked && (
              <div>
                {/* Time slots */}
                {timeSlots.length > 0 && (
                  <div style={{ padding: '0 1.5rem', marginBottom: '0.75rem' }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '0.4rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', background: 'var(--primary)', color: 'white', fontSize: '0.65rem', fontWeight: 800, marginRight: 6 }}>3</span>
                      Select time
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {timeSlots.map((slot: string) => (
                        <button key={slot} type="button" onClick={() => setSelectedTime(slot)}
                          style={{ padding: '0.4rem 0.8rem', borderRadius: 8, border: selectedTime === slot ? '2px solid var(--primary)' : '1.5px solid #e2e8f0', background: selectedTime === slot ? '#f0f9ff' : 'white', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: '#1e293b' }}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add-ons */}
                {tourAddons.length > 0 && (
                  <div style={{ padding: '0 1.5rem', marginBottom: '0.75rem' }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '0.4rem' }}>Optional extras</p>
                    {tourAddons.map((addon: any) => {
                      const checked = selectedAddons.includes(addon.id);
                      return (
                        <label key={addon.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.4rem 0', cursor: 'pointer', fontSize: '0.85rem' }}>
                          <input type="checkbox" checked={checked}
                            onChange={() => setSelectedAddons(prev => checked ? prev.filter(id => id !== addon.id) : [...prev, addon.id])}
                            style={{ display: 'none' }} />
                          <span style={{ width: 18, height: 18, borderRadius: 4, border: checked ? 'none' : '1.5px solid #cbd5e1', background: checked ? 'var(--primary)' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {checked && <Check size={10} strokeWidth={3} color="white" />}
                          </span>
                          <span style={{ flex: 1, color: '#334155' }}>{addon.label}</span>
                          <span style={{ fontWeight: 700, color: '#64748b' }}>+{formatPrice(addon.price)}{addon.perPerson ? '/pp' : ''}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Booking questions */}
                {bookingQuestionsList.length > 0 && (
                  <div style={{ padding: '0 1.5rem', marginBottom: '0.75rem' }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '0.4rem' }}>Required info</p>
                    {bookingQuestionsList.map((q: { question: string; required: boolean }) => (
                      <div key={q.question} style={{ marginBottom: '0.5rem' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: 3 }}>
                          {q.question}{q.required ? ' *' : ''}
                        </label>
                        <input type="text" value={bookingAnswers[q.question] || ''} onChange={e => setBookingAnswers(prev => ({ ...prev, [q.question]: e.target.value }))}
                          placeholder="Your answer..." style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box' }} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Price breakdown */}
                <div style={{ padding: '0 1.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ background: '#f8fafc', borderRadius: 12, padding: '0.75rem' }}>
                    {activeOption?.pricingType === 'PER_GROUP' ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569' }}>
                        <span>{activeOption.label}</span>
                        <span>{formatPrice(activeOption.price)}</span>
                      </div>
                    ) : (
                      <>
                        {counts.adult > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: 4 }}>
                            <span>{counts.adult} Adult{counts.adult !== 1 ? 's' : ''} × {formatPrice(activeOption?.price || data.adultPrice || data.price || 0)}</span>
                            <span>{formatPrice(counts.adult * (activeOption?.price || data.adultPrice || data.price || 0))}</span>
                          </div>
                        )}
                        {counts.child > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: 4 }}>
                            <span>{counts.child} Child{counts.child !== 1 ? 'ren' : ''} × {formatPrice(activeOption?.childPrice || data.childPrice || 0)}</span>
                            <span>{formatPrice(counts.child * (activeOption?.childPrice || data.childPrice || 0))}</span>
                          </div>
                        )}
                        {counts.infant > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: 4 }}>
                            <span>{counts.infant} Infant{counts.infant !== 1 ? 's' : ''}</span>
                            <span style={{ color: '#16a34a' }}>Free</span>
                          </div>
                        )}
                      </>
                    )}
                    {addonsTotal > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: 4 }}>
                        <span>Extras</span><span>+{formatPrice(addonsTotal)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem', color: 'var(--secondary)', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0', marginTop: '0.3rem' }}>
                      <span>Total</span>
                      <span>{formatPrice(totalPrice || (data.adultPrice || data.price || data.basePrice || 0))}</span>
                    </div>
                  </div>
                </div>

                {/* CTAs */}
                <div style={{ padding: '0 1.5rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button type="button" onClick={handleBooking}
                    style={{ width: '100%', padding: '1rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '1rem', cursor: 'pointer' }}>
                    Add to Cart
                  </button>
                  <button type="button" onClick={() => { handleBooking(); router.push('/checkout'); }}
                    style={{ width: '100%', padding: '1rem', background: 'var(--secondary)', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '1rem', cursor: 'pointer' }}>
                    Book Now
                  </button>
                </div>
              </div>
            )}

            {/* Trust signals */}
            <div style={{ padding: '0.75rem 1.5rem 1rem', borderTop: '1px solid #f1f5f9' }}>
              {[
                { title: 'Free cancellation', sub: 'Up to 24h before — full refund' },
                { title: 'Instant confirmation', sub: 'Your spot is secured immediately' },
                { title: 'No hidden fees', sub: 'Price shown is final' },
              ].map((item) => (
                <div key={item.title} style={{ display: 'flex', gap: 8, marginBottom: '0.5rem' }}>
                  <span style={{ color: '#22c55e', fontWeight: 700, fontSize: '0.9rem' }}>✓</span>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#1e293b', display: 'block' }}>{item.title}</span>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Plan your adventure links */}
          <div style={{ padding: '1rem 1.25rem', background: 'white', borderRadius: 14, border: '1px solid #e5e7eb', marginTop: '0.75rem' }}>
            <p style={{ fontSize: '0.78rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Plan your adventure:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <Link href="/contact" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}>
                <MessageCircle size={17} /> Contact Operator
              </Link>
              <button onClick={() => { navigator.clipboard?.writeText(typeof window !== 'undefined' ? window.location.href : ''); toast('Link copied!', 'success'); }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left' }}>
                <LinkIcon size={17} /> Share tour
              </button>
            </div>
          </div>
        </div>{/* end right column */}
      </div>{/* end grid container */}

      {/* Similar Experiences */}
      {(() => {
        const similar = allTours
          .filter((t2: any) => t2.id !== data.id && ((t2.category?.name || (typeof t2.category === 'string' ? t2.category : '')) === data.category || (t2.location?.name || (typeof t2.location === 'string' ? t2.location : '')) === data.location))
          .slice(0, 4);
        if (similar.length === 0) return null;
        return (
          <div className="container" style={{ paddingBottom: '4rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.8rem', fontWeight: 700, color: 'var(--secondary)', marginBottom: '1.5rem' }}>
              You Might Also Like
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.5rem' }}>
              {similar.map((st: any) => {
                const dp = st.adultDiscount > 0 ? (st.adultPrice || st.price) * (1 - st.adultDiscount / 100) : null;
                return (
                  <Link key={st.id} href={`/tours/${st.slug || st.id}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', borderRadius: 16, overflow: 'hidden', border: '1px solid #e2e8f0', background: 'white', transition: 'transform 0.2s, box-shadow 0.2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 12px 32px rgba(0,0,0,0.1)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
                    <div style={{ position: 'relative', height: 180, overflow: 'hidden', flexShrink: 0 }}>
                      <Image src={resolveImage(st.mainImage || st.image)} alt={st.title} fill sizes="280px" style={{ objectFit: 'cover' }} />
                      {st.badge && (
                        <span style={{ position: 'absolute', top: 10, left: 10, background: 'var(--secondary)', color: 'white', fontSize: '0.65rem', fontWeight: 800, padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase' }}>{st.badge}</span>
                      )}
                    </div>
                    <div style={{ padding: '1rem', flex: 1 }}>
                      <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.3rem' }}>{st.category?.name || (typeof st.category === 'string' ? st.category : '')}</p>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--secondary)', lineHeight: 1.3, marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{st.title}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: '0.5rem' }}>
                        <span style={{ color: '#f59e0b', fontSize: '0.85rem' }}>★</span>
                        <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>{st.rating}</span>
                        <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>({st.reviewCount || st.reviews?.length || 0})</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {dp ? (
                          <>
                            <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.82rem' }}>{formatPrice(st.adultPrice || st.price)}</span>
                            <span style={{ fontWeight: 800, color: 'var(--accent-warm)', fontSize: '1rem' }}>{formatPrice(dp)}</span>
                          </>
                        ) : (
                          <span style={{ fontWeight: 800, color: 'var(--accent-warm)', fontSize: '1rem' }}>From {formatPrice(st.adultPrice || st.price || st.basePrice)}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Mobile sticky bottom booking bar */}
      <div className="tour-mobile-book-bar" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', borderTop: '1px solid #e2e8f0', padding: '0.75rem 1.25rem', display: 'none', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', zIndex: 1000 }}>
        <div>
          <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>From</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent-warm)', lineHeight: 1 }}>{formatPrice(totalPrice || data.basePrice || data.price)}</div>
        </div>
        <button className="btn btn-primary" style={{ flex: 1, maxWidth: 220, padding: '0.85rem 1.5rem' }}
          onClick={() => document.querySelector('.booking-widget')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          Reserve Now
        </button>
      </div>

      {/* ── GYG Enhanced Lightbox (portal) ── */}
      {lightboxOpen && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 100000, display: 'flex', flexDirection: 'column' }}>
          {/* Top bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1.25rem', background: 'rgba(0,0,0,0.5)', flexShrink: 0 }}>
            <span style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem' }}>
              {lightboxGridView ? `${lightboxItemsMemo.length} items` : `${lightboxIdx + 1} / ${lightboxItemsMemo.length}`}
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => setLightboxGridView(v => !v)}
                style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title={lightboxGridView ? 'Single view' : 'Grid view'}>
                <LayoutGrid size={18} />
              </button>
              <button onClick={() => setLightboxOpen(false)}
                style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={20} />
              </button>
            </div>
          </div>

          {lightboxGridView ? (
            /* Grid view */
            <div style={{ flex: 1, overflow: 'auto', padding: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.5rem' }}>
                {lightboxItemsMemo.map((item, i) => (
                  <div key={i} onClick={() => { setLightboxIdx(i); setLightboxGridView(false); }}
                    style={{ position: 'relative', aspectRatio: '4/3', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', border: '2px solid transparent' }}>
                    {item.type === 'video' ? (
                      <div style={{ width: '100%', height: '100%', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <PlayCircle size={40} style={{ color: 'white', opacity: 0.8 }} />
                      </div>
                    ) : (
                      <img src={item.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Single view with nav */
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}
              onClick={() => setLightboxOpen(false)} {...gallerySwipe}>
              <button onClick={(e) => { e.stopPropagation(); setLightboxIdx(i => (i - 1 + lightboxItemsMemo.length) % lightboxItemsMemo.length); }}
                style={{ position: 'absolute', left: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                <ChevronLeft size={24} />
              </button>

              {(() => {
                const item = lightboxItemsMemo[lightboxIdx];
                if (!item) return null;
                if (item.type === 'video') {
                  const platform = getVideoPlatform(item.src);
                  if (platform === 'mp4') {
                    return <video src={item.src} controls autoPlay style={{ maxWidth: '85vw', maxHeight: '80vh', borderRadius: 12 }} onClick={e => e.stopPropagation()} />;
                  }
                  return (
                    <div style={{ width: '85vw', maxWidth: 1000, aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                      <iframe src={getEmbedUrl(item.src)} title="Video" style={{ width: '100%', height: '100%', border: 'none' }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                    </div>
                  );
                }
                return <img src={item.src} alt="" style={{ maxWidth: '85vw', maxHeight: '80vh', objectFit: 'contain', borderRadius: 12 }} onClick={e => e.stopPropagation()} />;
              })()}

              <button onClick={(e) => { e.stopPropagation(); setLightboxIdx(i => (i + 1) % lightboxItemsMemo.length); }}
                style={{ position: 'absolute', right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                <ChevronRight size={24} />
              </button>
            </div>
          )}

          {/* Keyboard hints */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', padding: '0.5rem', flexShrink: 0 }}>
            {[{ key: '←→', label: 'Navigate' }, { key: 'G', label: 'Grid' }, { key: 'Esc', label: 'Close' }].map(h => (
              <span key={h.key} style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem' }}>
                <kbd style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 4, marginRight: 4, fontFamily: 'monospace' }}>{h.key}</kbd>
                {h.label}
              </span>
            ))}
          </div>
        </div>,
        document.body
      )}

      {/* ── Review Image Lightbox (portal) ── */}
      {reviewLightboxOpen && reviewLightboxImages.length > 0 && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setReviewLightboxOpen(false)} {...reviewSwipe}>
          {reviewLightboxImages.length > 1 && (
            <button onClick={(e) => { e.stopPropagation(); setReviewLightboxIdx(i => (i - 1 + reviewLightboxImages.length) % reviewLightboxImages.length); }}
              style={{ position: 'absolute', left: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronLeft size={24} />
            </button>
          )}
          <img src={reviewLightboxImages[reviewLightboxIdx]} alt="" style={{ maxWidth: '85vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 12 }} onClick={e => e.stopPropagation()} />
          {reviewLightboxImages.length > 1 && (
            <button onClick={(e) => { e.stopPropagation(); setReviewLightboxIdx(i => (i + 1) % reviewLightboxImages.length); }}
              style={{ position: 'absolute', right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronRight size={24} />
            </button>
          )}
          <button onClick={() => setReviewLightboxOpen(false)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} />
          </button>
          {reviewLightboxImages.length > 1 && (
            <div style={{ position: 'absolute', bottom: 20, color: 'white', fontWeight: 600 }}>{reviewLightboxIdx + 1} / {reviewLightboxImages.length}</div>
          )}
        </div>,
        document.body
      )}

      {/* ── Share Modal (portal) ── */}
      {shareModalOpen && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShareModalOpen(false)}>
          <div style={{ width: '90%', maxWidth: '450px', background: 'white', borderRadius: 24, padding: '2rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setShareModalOpen(false)}
              style={{ position: 'absolute', top: 15, right: 15, background: '#f1f5f9', border: 'none', color: '#64748b', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} />
            </button>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--secondary)', textAlign: 'center' }}>{uiText('share_tour', 'Share this tour')}</h3>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', background: '#f8fafc', padding: '0.4rem', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <div style={{ flex: 1, padding: '0.6rem 1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <LinkIcon size={16} /> {currentUrl}
              </div>
              <button onClick={handleCopyLink} style={{ padding: '0.6rem 1.2rem', background: copied ? '#22c55e' : 'var(--secondary)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, transition: '0.2s' }}>
                {copied ? <><Check size={16} /> {uiText('copied', 'Copied!')}</> : <><Copy size={16} /> {uiText('copy_link', 'Copy')}</>}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <a href={shareUrls.facebook} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#1877f2', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Facebook size={20} /> Facebook
              </a>
              <a href={shareUrls.twitter} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#000000', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Twitter size={20} /> X
              </a>
              <a href={shareUrls.whatsapp} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#25d366', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <MessageCircle size={20} /> WhatsApp
              </a>
              <a href={shareUrls.email} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#ef4444', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Mail size={20} /> Email
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Video Modal (portal) ── */}
      {videoModalOpen && data.videoUrl && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setVideoModalOpen(false)}>
          <button onClick={() => setVideoModalOpen(false)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100001 }}>
            <X size={20} />
          </button>
          <div style={{ width: '90%', maxWidth: '1000px', aspectRatio: '16/9', background: '#000', borderRadius: 12, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            {(() => {
              const platform = getVideoPlatform(data.videoUrl);
              if (platform === 'mp4') {
                return <video src={data.videoUrl} controls autoPlay style={{ width: '100%', height: '100%' }} />;
              }
              return (
                <iframe src={getEmbedUrl(data.videoUrl)} title="Tour Video" style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              );
            })()}
          </div>
        </div>,
        document.body
      )}

      {/* ── WhatsApp Floating Button ── */}
      <a href="https://wa.me/905551234567" target="_blank" rel="noopener noreferrer" className="float-whatsapp"
        style={{ position: 'fixed', bottom: 90, right: 24, zIndex: 999, width: 56, height: 56, borderRadius: '50%', background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(37,211,102,0.4)', transition: 'transform 0.2s' }}
        onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.1)')}
        onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}
