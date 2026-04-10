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
import { TourOptionsSection } from './components/TourOptionsSection';
import { SimilarToursSection } from './components/SimilarToursSection';
import {
  ActivityOverviewSection,
  ExperienceSection,
  ItinerarySection,
} from './components/ContentSections';
import { CustomerPhotosSection, ReviewsSummary, ReviewCard } from './components/ReviewComponents';
import {
  humanizeLabel,
  extractYouTubeId,
  getVideoPlatform,
  getEmbedUrl,
  RenderStars,
} from './components/pdpUtils';
import { DatePicker } from './components/DatePicker';
import { GalleryLightbox, LightboxItem } from './components/GalleryLightbox';
import { ReviewLightbox } from './components/ReviewLightbox';
import { ShareModal } from './components/ShareModal';
import { VideoModal } from './components/VideoModal';
import { useTouchSwipe } from './hooks/useTouchSwipe';
import {
  Heart,
  Star,
  Clock,
  MapPin,
  Users,
  Languages,
  Check,
  X,
  Play,
  Minus,
  Plus,
  Ship,
  Anchor,
  CircleDot,
  Octagon,
  Search,
  SearchX,
  ArrowRight,
  Share2,
  MessageCircle,
  Link as LinkIcon,
  LayoutGrid,
  Trophy,
  Ticket,
  ChevronDown,
  Headphones,
  Info,
} from 'lucide-react';

/*  Popup positioning helper  */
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
  const uiText = useCallback(
    (key: string, fallback: string) => {
      const raw = t(key);
      if (!raw || raw === key) return fallback;
      return humanizeLabel(raw);
    },
    [t]
  );

  const paramId = params.id as string;
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    toursApi
      .get(paramId)
      .then((res) => {
        setTour(res.tour || res);
      })
      .catch(() => {
        setTour(null);
      })
      .finally(() => setLoading(false));
  }, [paramId]);

  // === ALL UI HOOKS  must be before any conditional return (React Rules of Hooks) ===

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
  useEffect(() => {
    if (tour) setReviews((tour as any).reviews || []);
  }, [tour]);
  useEffect(() => {
    if (!tour) return;
    const options: any[] = (tour as any).options || (tour as any).tourOptions || [];
    if (options.length === 0) {
      setSelectedOptionId(0);
      return;
    }

    const defaultIndex = options.findIndex((option: any) => option?.isDefault);
    const popularIndex = options.findIndex((option: any) => option?.isPopular);
    setSelectedOptionId(defaultIndex >= 0 ? defaultIndex : popularIndex >= 0 ? popularIndex : 0);
  }, [tour]);
  const [reviewForm, setReviewForm] = useState<{ rating: number; text: string; images: string[] }>({
    rating: 5,
    text: '',
    images: [],
  });
  const [inlineReplyId, setInlineReplyId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');

  /* Maps */
  const mapRef = useRef<HTMLDivElement>(null);
  const meetingMapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  /* Itinerary animation refs */
  const itineraryRef = useRef<HTMLDivElement>(null);

  /* Touch swipe for lightboxes */
  const gallerySwipe = useTouchSwipe(
    () => setLightboxIdx((i) => (i + 1) % (lightboxItemsMemo.length || 1)),
    () =>
      setLightboxIdx(
        (i) => (i - 1 + (lightboxItemsMemo.length || 1)) % (lightboxItemsMemo.length || 1)
      )
  );
  const reviewSwipe = useTouchSwipe(
    () => setReviewLightboxIdx((i) => (i + 1) % (reviewLightboxImages.length || 1)),
    () =>
      setReviewLightboxIdx(
        (i) => (i - 1 + (reviewLightboxImages.length || 1)) % (reviewLightboxImages.length || 1)
      )
  );

  /* Fetch similar tours */
  useEffect(() => {
    toursApi
      .list({ limit: '20' })
      .then((res: any) => setAllTours(res.tours || []))
      .catch(() => {
        toast('Failed to load similar tours', 'error');
      });
  }, []);

  /* Body scroll lock when any overlay/popup is open */
  useEffect(() => {
    const anyOpen =
      lightboxOpen ||
      reviewLightboxOpen ||
      videoModalOpen ||
      shareModalOpen ||
      guestsOpen ||
      dateOpen ||
      langOpen;
    if (anyOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    lightboxOpen,
    reviewLightboxOpen,
    videoModalOpen,
    shareModalOpen,
    guestsOpen,
    dateOpen,
    langOpen,
  ]);

  /* Keep popovers tidy on viewport changes and support Escape for transient UI */
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setGuestsOpen(false);
      setDateOpen(false);
      setLangOpen(false);
      setShareModalOpen(false);
      setVideoModalOpen(false);
      setReviewLightboxOpen(false);
    };
    const closePopovers = () => {
      setGuestsOpen(false);
      setDateOpen(false);
      setLangOpen(false);
    };

    window.addEventListener('keydown', onEsc);
    window.addEventListener('resize', closePopovers);
    window.addEventListener('scroll', closePopovers, { passive: true });
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('resize', closePopovers);
      window.removeEventListener('scroll', closePopovers);
    };
  }, []);

  /* Sync PDP top offset with actual fixed/sticky header height */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;

    const measureHeaderOffset = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          'header, nav, [data-sticky-header], [class*="header" i], [class*="navbar" i]'
        )
      );

      let maxBottom = 0;
      for (const el of candidates) {
        const cs = window.getComputedStyle(el);
        const isTopAnchored =
          (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
        if (!isTopAnchored) continue;
        const r = el.getBoundingClientRect();
        if (r.height <= 0) continue;
        maxBottom = Math.max(maxBottom, r.bottom);
      }

      // Fallback: inspect the topmost element stack if no obvious header candidate is found.
      if (!maxBottom) {
        const probe = document.elementFromPoint(
          Math.floor(window.innerWidth / 2),
          1
        ) as HTMLElement | null;
        let cur: HTMLElement | null = probe;
        while (cur && cur !== document.body) {
          const cs = window.getComputedStyle(cur);
          const isTopAnchored =
            (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
          if (isTopAnchored) {
            const r = cur.getBoundingClientRect();
            if (r.height > 0) {
              maxBottom = Math.max(maxBottom, r.bottom);
              break;
            }
          }
          cur = cur.parentElement;
        }
      }

      const desktopOffset = Math.max(72, Math.min(180, Math.ceil(maxBottom) + 8));
      const mobileOffset = Math.max(64, Math.min(140, Math.ceil(maxBottom) + 6));
      root.style.setProperty('--header-offset', `${desktopOffset}px`);
      root.style.setProperty('--header-offset-mobile', `${mobileOffset}px`);
    };

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measureHeaderOffset();
      });
    };

    measureHeaderOffset();
    const timeoutId = window.setTimeout(scheduleMeasure, 450);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
    };
  }, []);

  /* Keyboard shortcuts for lightbox */
  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxGridView(false);
      }
      if (e.key === 'ArrowLeft')
        setLightboxIdx(
          (i) => (i - 1 + (lightboxItemsMemo.length || 1)) % (lightboxItemsMemo.length || 1)
        );
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % (lightboxItemsMemo.length || 1));
      if (e.key === 'g' || e.key === 'G') setLightboxGridView((v) => !v);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxOpen]);

  /* Itinerary scroll animation */
  useEffect(() => {
    if (!itineraryRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).style.opacity = '1';
            (entry.target as HTMLElement).style.transform = 'translateY(0)';
          }
        });
      },
      { threshold: 0.15 }
    );
    const steps = itineraryRef.current.querySelectorAll('[data-itinerary-step]');
    steps.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [tour]);
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined' || !tour) return;
    let mapInstance: any = null;
    let meetingMapInstance: any = null;
    const itinerary: any[] =
      (tour as any).itinerary?.length > 0
        ? (tour as any).itinerary
        : [
            {
              title: 'Meeting point',
              desc: 'Kabatas Iskelesi',
              icon: 'map-pin',
              type: 'pin-start',
              duration: '15 min before',
              coords: [41.0337, 28.9921],
            },
            {
              title: 'Tour Experience',
              desc: 'Enjoy the beautiful sights of Istanbul',
              icon: 'ship',
              duration: '2 hours',
              coords: [41.045, 29.015],
            },
            {
              title: 'Return',
              desc: 'Back to original meeting point',
              icon: 'anchor',
              type: 'pin-start',
              duration: 'End of tour',
              coords: [41.0337, 28.9921],
            },
          ];
    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      // @ts-expect-error -- CSS import for leaflet styles
      await import('leaflet/dist/leaflet.css');
      if (!mapRef.current) return;
      const points = itinerary.filter((i: any) => i.coords).map((i: any) => i.coords);
      if (points.length === 0) return;
      mapInstance = L.map(mapRef.current as HTMLElement, {
        scrollWheelZoom: false,
        zoomControl: true,
        attributionControl: false,
      });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(
        mapInstance
      );
      const bounds = L.latLngBounds(points);
      const usedCoords: Record<string, number> = {};
      itinerary.forEach((item: any, idx: number) => {
        if (!item.coords) return;
        let lat = item.coords[0],
          lng = item.coords[1];
        const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
        if (usedCoords[key]) {
          lat += 0.00015 * usedCoords[key];
          lng += 0.00015 * usedCoords[key];
          usedCoords[key]++;
        } else {
          usedCoords[key] = 1;
        }
        const isStart = item.type === 'pin-start' || idx === 0;
        const color = isStart ? '#ff5a5f' : '#c56161';
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:${color}; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;">${idx + 1}</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
        L.marker([lat, lng], { icon })
          .addTo(mapInstance)
          .bindPopup(
            `<strong>${idx + 1}. ${item.title || 'Stop'}</strong><br><span style="color:#666">${item.desc || ''}</span>`
          );
      });
      L.polyline(points, { color: '#c56161', weight: 10, opacity: 0.1, lineCap: 'round' }).addTo(
        mapInstance
      );
      L.polyline(points, {
        color: '#c56161',
        weight: 4,
        opacity: 0.8,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(mapInstance);
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
      setMapLoaded(true);
    };
    const loadMeetingMap = async () => {
      const L = (await import('leaflet')).default;
      if (!meetingMapRef.current) return;
      const meetingPoints = (tour as any).meetingInfo?.meetingPoints || [];
      if (meetingPoints.length === 0) return;
      const mPoints = meetingPoints.filter((mp: any) => mp.lat && mp.lng);
      if (mPoints.length === 0) return;
      if (meetingMapInstance) return;
      meetingMapInstance = L.map(meetingMapRef.current as HTMLElement, {
        scrollWheelZoom: false,
        zoomControl: true,
        attributionControl: false,
      });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(
        meetingMapInstance
      );
      const mBounds = L.latLngBounds(mPoints.map((mp: any) => [mp.lat, mp.lng]));
      mPoints.forEach((mp: any, idx: number) => {
        void idx;
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:#0f766e; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
        L.marker([mp.lat, mp.lng], { icon })
          .addTo(meetingMapInstance)
          .bindPopup(`<strong>${mp.address || 'Meeting Point'}</strong>`);
      });
      meetingMapInstance.fitBounds(mBounds, { padding: [50, 50], maxZoom: 15 });
    };
    loadMap();
    loadMeetingMap();
    return () => {
      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }
      if (meetingMapInstance) {
        meetingMapInstance.remove();
        meetingMapInstance = null;
      }
    };
  }, [tour]);
  // === END OF HOOKS ===

  /* Lightbox items  must be before conditional returns (Rules of Hooks) */
  const lightboxItemsMemo = useMemo(() => {
    if (!tour) return [];
    const mainImg = (tour as any).mainImage || (tour as any).image;
    const galleryImgs = [mainImg, ...((tour as any).gallery || [])].filter(Boolean);
    const items: { src: string; type: 'image' | 'video' }[] = [];
    galleryImgs.forEach((img: string) => items.push({ src: img, type: 'image' }));
    if ((tour as any).videoUrl) items.push({ src: (tour as any).videoUrl, type: 'video' });
    if ((tour as any).videos?.length)
      ((tour as any).videos as string[]).forEach((v: string) =>
        items.push({ src: v, type: 'video' })
      );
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
    const opts: any[] = (tour as any).options || (tour as any).tourOptions || [];
    const activeOpt = opts.length > 0 ? opts[selectedOptionId] : null;
    if (activeOpt?.timeSlots?.length) return activeOpt.timeSlots;
    if ((tour as any).schedule?.slots?.length) return (tour as any).schedule.slots;
    return [];
  }, [tour, selectedOptionId]);

  /* Available languages */
  const availableLanguages: string[] = useMemo(() => {
    if (!tour) return ['English'];
    const opts: any[] = (tour as any).options || (tour as any).tourOptions || [];
    const activeOpt = opts.length > 0 ? opts[selectedOptionId] : null;
    if (activeOpt?.languages?.length) return activeOpt.languages;
    if ((tour as any).guideInfo?.supportedLangs?.length)
      return (tour as any).guideInfo.supportedLangs.map((l: any) => l.language);
    return ['English'];
  }, [tour, selectedOptionId]);

  /* Guest photos aggregated from reviews */
  const guestPhotos = useMemo(() => {
    const photos: string[] = [];
    reviews.forEach((r: any) => {
      if (r.images?.length) photos.push(...r.images);
    });
    return photos.slice(0, 8);
  }, [reviews]);

  if (loading)
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <div className="border-marine/20 border-t-marine h-12 w-12 animate-spin rounded-full border-4" />
        <p className="text-muted-foreground">{uiText('loading', 'Loading experience...')}</p>
      </div>
    );

  if (!tour)
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <div className="bg-muted text-muted-foreground flex h-16 w-16 items-center justify-center rounded-full">
          <SearchX size={30} />
        </div>
        <h2 className="text-foreground text-2xl font-bold">Tour Not Found</h2>
        <p className="text-muted-foreground max-w-md">
          The tour you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link
          href="/tours"
          className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 font-bold text-white transition-colors"
        >
          Browse All Tours
        </Link>
      </div>
    );

  const data = {
    ...tour,
    reviews_count: Array.isArray(tour.reviews) ? tour.reviews.length : tour.reviewCount || 0,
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
    options: tour.options || tour.tourOptions || [],
    itinerary:
      tour.itinerary?.length > 0
        ? tour.itinerary
        : [
            {
              title: 'Meeting point',
              desc: 'Kabatas Iskelesi',
              icon: 'map-pin',
              type: 'pin-start',
              duration: '15 min before',
              coords: [41.0337, 28.9921],
            },
            {
              title: 'Tour Experience',
              desc: 'Enjoy the beautiful sights of Istanbul',
              icon: 'ship',
              duration: '2 hours',
              coords: [41.045, 29.015],
            },
            {
              title: 'Return',
              desc: 'Back to original meeting point',
              icon: 'anchor',
              type: 'pin-start',
              duration: 'End of tour',
              coords: [41.0337, 28.9921],
            },
          ],
  };

  const shortDescription = String(data.shortDescription || '').trim();
  const itineraryItems = (data.itinerary || []).map((item: any, idx: number) => ({
    title: humanizeLabel(String(item?.title || `Stop ${idx + 1}`)),
    description: String(item?.description || item?.desc || '').trim(),
    duration: humanizeLabel(String(item?.duration || 'Flexible')),
    label: humanizeLabel(String(item?.type || 'Stop')),
    coords:
      item?.coords ||
      (item?.lat !== undefined && item?.lng !== undefined ? [item.lat, item.lng] : null),
  }));

  const aboutActivity = {
    cancellation: String(data.tourContent?.aboutActivity?.cancellation || 'Free cancellation'),
    ticketType: String(data.tourContent?.aboutActivity?.ticketType || 'Mobile ticket'),
    confirmation: String(data.tourContent?.aboutActivity?.confirmation || 'Instant confirmation'),
    pickup: String(
      data.tourContent?.aboutActivity?.pickup ||
        (data.meetingInfo?.meetingType === 'PICKUP_ONLY' ||
        data.meetingInfo?.meetingType === 'MEET_OR_PICKUP'
          ? 'Pickup available'
          : 'Meet at starting point')
    ),
    accessibility: String(data.tourContent?.aboutActivity?.accessibility || ''),
  };

  const aboutActivityItems = [
    { icon: Clock, label: uiText('duration', 'Duration'), value: data.duration },
    {
      icon: Languages,
      label: uiText('language', 'Language'),
      value: availableLanguages.join(', '),
    },
    {
      icon: Check,
      label: uiText('cancellation', 'Cancellation'),
      value: aboutActivity.cancellation,
    },
    { icon: Ticket, label: uiText('ticket_type', 'Ticket type'), value: aboutActivity.ticketType },
    {
      icon: Check,
      label: uiText('confirmation', 'Confirmation'),
      value: aboutActivity.confirmation,
    },
    { icon: MapPin, label: uiText('pickup', 'Pickup'), value: aboutActivity.pickup },
    {
      icon: Users,
      label: uiText('accessibility', 'Accessibility'),
      value: aboutActivity.accessibility,
    },
  ].filter((item) => item.value && String(item.value).trim().length > 0);

  const importantGroups = [
    {
      title: uiText('what_to_bring', 'What to bring'),
      items: (data.tourContent?.important?.whatToBring || []).filter((item: string) =>
        item?.trim()
      ),
    },
    {
      title: uiText('not_allowed', 'Not allowed'),
      items: (data.tourContent?.important?.notAllowed || []).filter((item: string) => item?.trim()),
    },
    {
      title: uiText('not_suitable_for', 'Not suitable for'),
      items: (data.tourContent?.important?.notSuitableFor || []).filter((item: string) =>
        item?.trim()
      ),
    },
    {
      title: uiText('know_before_you_go', 'Know before you go'),
      items: (data.tourContent?.important?.knowBeforeYouGo || []).filter((item: string) =>
        item?.trim()
      ),
    },
  ].filter((group) => group.items.length > 0);

  const gallery = [data.mainImage, ...(data.gallery || [])].filter(Boolean);
  const wishlisted = isInWishlist(data.id);

  const resolveImage = (
    url: string | null | undefined,
    fallback = '/images/placeholder.jpg'
  ): string => (url && url.trim() !== '' ? url : fallback);

  /* Tour options (variant cards) */
  const tourOptions: any[] = data.options || data.tourOptions || [];
  const activeOption = tourOptions.length > 0 ? tourOptions[selectedOptionId] : null;

  let originalPrice = 0;
  const packageToursList: any[] = [];
  // Package pricing would require additional API call; skip for now
  // if (data.isGroupPackage && data.packageTourIds?.length) { ... }

  /* Booking Form */
  const today = new Date().toISOString().split('T')[0];

  const updateCount = (type: string, inc: boolean) => {
    setCounts((prev) => {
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
    const baseDiscountPct = activeOption ? 0 : data.basePriceDiscount || 0;
    totalPrice = counts.hours * Math.max(0, baseP * (1 - baseDiscountPct / 100)) + addonsTotal;
  } else {
    const adP = activeOption?.price || data.adultPrice || data.price || 0;
    const adDiscountPct = activeOption ? 0 : data.adultDiscount || 0;
    const chP = activeOption?.childPrice || data.childPrice || 0;
    const chDiscountPct = activeOption ? 0 : data.childDiscount || 0;
    const inP = data.infantPrice || 0;
    const inDiscountPct = data.infantDiscount || 0;
    totalPrice =
      counts.adult * Math.max(0, adP * (1 - adDiscountPct / 100)) +
      counts.child * Math.max(0, chP * (1 - chDiscountPct / 100)) +
      counts.infant * Math.max(0, inP * (1 - inDiscountPct / 100)) +
      addonsTotal;
  }

  const handleBooking = () => {
    if (timeSlots.length > 0 && !selectedTime) {
      toast(uiText('select_time_first', 'Please select a time slot first.'), 'warning');
      return false;
    }
    if (availableLanguages.length > 0 && !selectedLang) {
      toast(uiText('select_language_first', 'Please select a language first.'), 'warning');
      return false;
    }
    const missingRequired = bookingQuestionsList.filter(
      (q) => q.required && !(bookingAnswers[q.question] || '').trim()
    );
    if (missingRequired.length > 0) {
      toast(
        uiText('complete_required_info', 'Please complete the required booking information.'),
        'warning'
      );
      return false;
    }

    addToCart({
      tourId: data.id,
      title: data.title,
      image: data.mainImage,
      price: data.price,
      date: bookDate,
      adultCount: data.pricingType === 'PER_HOUR' ? 0 : counts.adult,
      childCount: data.pricingType === 'PER_HOUR' ? 0 : counts.child,
      infantCount: data.pricingType === 'PER_HOUR' ? 0 : counts.infant,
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
    return true;
  };

  /* Lightbox & Video & Share */
  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /* Reviews */

  const submitInlineReply = async (reviewId: string) => {
    if (!inlineReplyText.trim()) return;
    try {
      await reviewsApi.update(reviewId, { adminReply: inlineReplyText });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const t = typeof res === 'object' && res !== null && 'tour' in res ? res.tour : res;
      setReviews(t?.reviews || []);
      setInlineReplyId(null);
      setInlineReplyText('');
      toast('Reply posted successfully!', 'success');
    } catch {
      toast('Failed to post reply', 'error');
    }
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

    files.forEach((file) => {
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
              setReviewForm((prev) => ({ ...prev, images: [...prev.images, ...newImages] }));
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
    if (!user) {
      toast(uiText('login_required', 'Please login first'), 'warning');
      return;
    }
    try {
      await reviewsApi.create({
        tourId: data.id,
        rating: reviewForm.rating,
        comment: reviewForm.text,
        photos: reviewForm.images,
      });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const tourData = typeof res === 'object' && res !== null && 'tour' in res ? res.tour : res;
      setReviews(tourData?.reviews || []);
      setReviewForm({ rating: 5, text: '', images: [] });
      toast(uiText('review_submitted', 'Review submitted successfully!'), 'success');
    } catch (err: any) {
      console.error('Review submission error: ', err);
      toast(uiText('review_error', 'Error submitting review.'), 'error');
    }
  };

  const reviewLabel =
    data.reviews_count === 1 ? uiText('review', 'Review') : uiText('reviews_label', 'Reviews');
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s: number, r: any) => s + r.overallRating, 0) / reviews.length).toFixed(1)
      : data.rating;
  const policyFaqs = [
    {
      q: uiText('faq_cancellation_title', 'What is the cancellation policy?'),
      a:
        aboutActivity.cancellation ||
        uiText(
          'faq_cancellation_default',
          'You can cancel up to 24 hours before the experience for a full refund.'
        ),
    },
    {
      q: uiText('faq_confirmation_title', 'How will I receive my confirmation?'),
      a:
        aboutActivity.confirmation ||
        uiText('faq_confirmation_default', 'Confirmation is sent instantly after booking.'),
    },
    {
      q: uiText('faq_meeting_title', 'Where do we meet?'),
      a:
        data.meetingInfo?.pickupDetails ||
        uiText('faq_meeting_default', 'Meeting details are shared after booking.'),
    },
  ];

  return (
    <div className="tour-detail-grid mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
      {/*  Breadcrumbs  */}
      <nav className="text-muted-foreground mb-4 flex flex-wrap items-center gap-1 text-sm">
        <Link href="/" className="hover:text-foreground">
          {uiText('home', 'Home')}
        </Link>
        <span className="select-none">&gt;</span>
        <Link href="/tours" className="hover:text-foreground">
          {uiText('tours', 'Tours')}
        </Link>
        {data.category && (
          <>
            <span className="select-none">&gt;</span>
            <span>{data.category}</span>
          </>
        )}
        <span className="select-none">&gt;</span>
        <span className="text-foreground font-semibold">{data.title}</span>
      </nav>

      {/*  LEFT COLUMN: Main Content  */}
      <div className="tour-detail-main-content">
        {/*  Headline Value Block (Above Gallery)  */}
        <div className="mb-4">
          <div>
            {data.badge && (
              <span
                className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase ${data.isGroupPackage ? 'bg-coral/10 text-coral' : 'bg-teal/10 text-teal'}`}
              >
                {data.isGroupPackage && 'Combo: '}
                {data.badge}
              </span>
            )}
            <h1 className="text-foreground mb-2 text-2xl leading-tight font-black md:text-3xl">
              {data.title}
            </h1>
            {shortDescription && (
              <p className="text-muted-foreground mb-3 text-base">{shortDescription}</p>
            )}
            <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-3 text-sm">
              {data.rating > 0 && (
                <span className="text-foreground flex items-center gap-1.5 font-semibold">
                  <Star size={15} fill="var(--color-star)" stroke="none" />
                  <span className="font-bold">{avgRating}</span>
                  <RenderStars
                    rating={Number(avgRating)}
                    className="flex gap-0.5 text-amber-400"
                    size={13}
                  />
                  <span className="text-muted-foreground font-normal">
                    ({data.reviews_count} {reviewLabel})
                  </span>
                </span>
              )}
              {data.location && (
                <span className="flex items-center gap-1">
                  <MapPin size={15} /> {data.location}
                </span>
              )}
              {data.duration && (
                <span className="flex items-center gap-1">
                  <Clock size={15} /> {data.duration}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className={`border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${wishlisted ? 'text-coral' : 'text-muted-foreground'}`}
                onClick={() => toggleWishlist(data.id)}
              >
                <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />{' '}
                {wishlisted ? uiText('saved', 'Saved') : uiText('save', 'Save')}
              </button>
              <button
                className="border-border text-muted-foreground hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors"
                onClick={() => setShareModalOpen(true)}
              >
                <Share2 size={16} /> {uiText('share', 'Share')}
              </button>
              {data.videoUrl && (
                <button
                  className="border-border text-muted-foreground hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors"
                  onClick={() => setVideoModalOpen(true)}
                >
                  <Play size={16} /> {uiText('watch_video', 'Video')}
                </button>
              )}
            </div>
          </div>
        </div>

        {/*  Experience Gallery  */}
        <section className="mb-6 overflow-hidden rounded-2xl">
          {/* Mobile swipeable strip */}
          <div className="flex gap-3 overflow-x-auto pb-2 md:hidden" {...gallerySwipe}>
            {gallery.map((img: string, i: number) => (
              <div
                key={i}
                className="relative h-64 w-[85vw] shrink-0 cursor-pointer overflow-hidden rounded-xl"
                onClick={() => {
                  setLightboxIdx(i);
                  setLightboxOpen(true);
                }}
              >
                <Image
                  src={resolveImage(img)}
                  alt={`${data.title} - ${i + 1}`}
                  fill
                  sizes="85vw"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            ))}
          </div>

          {/* Desktop mosaic */}
          <div
            className={[
              'hidden gap-2 md:grid',
              data.verticalVideo
                ? 'grid-cols-[1fr_2fr]'
                : gallery.length >= 5
                  ? 'grid-cols-[2fr_1fr_1fr]'
                  : 'grid-cols-[2fr_1fr]',
            ].join(' ')}
          >
            {/* Hero / main image or vertical video */}
            {data.verticalVideo ? (
              <div
                className="relative cursor-pointer overflow-hidden rounded-2xl"
                style={{ aspectRatio: '9/16' }}
                onClick={() => {
                  setVideoModalOpen(true);
                }}
              >
                <video
                  src={data.verticalVideo}
                  muted
                  loop
                  autoPlay
                  playsInline
                  style={{ objectFit: 'cover' }}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="text-foreground flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg">
                    <Play size={24} />
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="relative cursor-pointer overflow-hidden rounded-2xl"
                style={{ aspectRatio: gallery.length >= 5 ? '4/3' : '16/9' }}
                onClick={() => {
                  setLightboxIdx(0);
                  setLightboxOpen(true);
                }}
              >
                <Image
                  src={resolveImage(data.mainImage)}
                  alt={data.title}
                  fill
                  sizes="(min-width:768px) 55vw, 100vw"
                  style={{ objectFit: 'cover' }}
                  priority
                />
              </div>
            )}

            {/* Side thumbnails */}
            {(data.verticalVideo ? gallery : gallery.slice(1))
              .slice(0, gallery.length >= 5 ? 4 : 2)
              .map((img: string, i: number) => (
                <div
                  key={i}
                  className="relative cursor-pointer overflow-hidden rounded-xl"
                  style={{ aspectRatio: '1' }}
                  onClick={() => {
                    setLightboxIdx(data.verticalVideo ? i : i + 1);
                    setLightboxOpen(true);
                  }}
                >
                  <Image
                    src={resolveImage(img)}
                    alt={`${data.title} - ${i + 2}`}
                    fill
                    sizes="(min-width:768px) 25vw, 50vw"
                    style={{ objectFit: 'cover' }}
                  />
                  {/* Video badge on video url thumbnail */}
                  {i === 0 && data.videoUrl && !data.verticalVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="text-foreground flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow">
                        <Play size={20} />
                      </div>
                    </div>
                  )}
                </div>
              ))}

            {/* View all photos button */}
            {gallery.length > 3 && (
              <button
                className="text-foreground absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold shadow-md backdrop-blur-sm transition-colors hover:bg-white"
                onClick={() => {
                  setLightboxIdx(0);
                  setLightboxOpen(true);
                  setLightboxGridView(true);
                }}
              >
                <LayoutGrid size={14} /> {gallery.length} {uiText('photos', 'photos')}
              </button>
            )}
          </div>
        </section>

        {/*  Two-column layout  */}
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          {/*  LEFT COLUMN: Main Content  */}
          <div className="min-w-0">
            {/*  Tour Options  */}
            {tourOptions.length > 0 && (
              <TourOptionsSection
                options={tourOptions}
                selectedDate={bookDate}
                selectedTime={selectedTime || ''}
                formatPrice={formatPrice}
                onSelectOption={(id) => {
                  const idx = tourOptions.findIndex((o: any) => o.id === id);
                  if (idx !== -1) {
                    setSelectedOptionId(idx);
                    setSelectedTime(null);
                    setSelectedLang(null);
                  }
                }}
                onContinue={(id) => {
                  const idx = tourOptions.findIndex((o: any) => o.id === id);
                  if (idx !== -1) {
                    setSelectedOptionId(idx);
                    setSelectedTime(null);
                    setSelectedLang(null);
                  }
                  document
                    .querySelector('[data-booking-card]')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            )}

            {/*  Trust Meta Row  */}
            <div className="border-border mb-6 flex flex-wrap gap-4 border-b pb-6">
              {aboutActivityItems.slice(0, 5).map((item) => (
                <div key={item.label} className="flex items-center gap-1.5 text-sm">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.label.includes('Cancel') ? 'bg-green-50 text-green-600' : 'bg-muted text-muted-foreground'}`}
                  >
                    <item.icon size={16} />
                  </div>
                  <span className="text-foreground">{item.value}</span>
                </div>
              ))}
            </div>

            {/*  Quick Facts Chips  */}
            <div className="mb-6 flex flex-wrap gap-2">
              {aboutActivityItems.map((item) => (
                <div
                  key={item.label}
                  className="bg-muted flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"
                >
                  <item.icon size={14} className="text-muted-foreground" />
                  <span>
                    <strong>{item.label}:</strong> {item.value}
                  </span>
                </div>
              ))}
            </div>

            {/*  Activity Overview Grid  */}
            <ActivityOverviewSection
              duration={data.durationText || data.duration}
              languages={availableLanguages}
              isPrivate={data.pricingType === 'PER_GROUP'}
              instantConfirmation={aboutActivity.confirmation?.toLowerCase().includes('instant')}
            />

            {/*  Experience Section (Highlights + Description + Inclusions)  */}
            <ExperienceSection
              highlights={data.highlights || []}
              fullDesc={data.fullDesc}
              inclusions={data.inclusions || []}
              exclusions={data.exclusions || []}
              t={t}
            />

            {/*  Itinerary  */}
            <ItinerarySection
              steps={itineraryItems}
              mapRef={mapRef}
              itineraryRef={itineraryRef}
              mapLoaded={mapLoaded}
              t={t}
            />

            {/*  Important Information  */}
            {(importantGroups.length > 0 || data.importantInfo?.length > 0) && (
              <section className="border-border mb-10 border-b pb-10">
                <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                  <Info size={22} /> {uiText('important_info', 'Important information')}
                </h3>
                {importantGroups.length > 0 ? (
                  <div className="flex flex-col gap-5">
                    {importantGroups.map((group) => (
                      <div key={group.title} className="bg-muted/30 rounded-xl p-4">
                        <div className="text-foreground mb-2 font-semibold">{group.title}</div>
                        <ul className="flex flex-col gap-2">
                          {group.items.map((info: string, idx: number) => (
                            <li
                              key={`${group.title}-${idx}`}
                              className="flex items-start gap-2 text-sm"
                            >
                              <div className="bg-marine/10 text-marine flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                                {idx + 1}
                              </div>
                              <span>{humanizeLabel(info)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {data.importantInfo.map((info: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <div className="bg-marine/10 text-marine flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                          {idx + 1}
                        </div>
                        <span>{humanizeLabel(info)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/*  Meeting Point  */}
            {data.meetingInfo && (
              <section className="border-border mb-10 border-b pb-10">
                <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                  <MapPin size={22} /> {uiText('meeting_pickup', 'Meeting & pickup')}
                </h3>
                <div className="border-border bg-muted/30 rounded-2xl border p-5">
                  {data.meetingInfo.meetingType && (
                    <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
                      <MapPin size={14} /> {humanizeLabel(data.meetingInfo.meetingType)}
                    </div>
                  )}
                  {data.meetingInfo.pickupDetails && (
                    <p className="text-muted-foreground text-sm">
                      {data.meetingInfo.pickupDetails}
                    </p>
                  )}
                  {data.meetingInfo.meetingPoints?.length > 0 && (
                    <div>
                      {data.meetingInfo.meetingPoints.map((mp: any, i: number) => (
                        <div key={i} className="mt-3">
                          <div className="text-foreground font-semibold">{mp.address}</div>
                          {mp.instructions && (
                            <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                          )}
                        </div>
                      ))}
                      {data.meetingInfo.meetingPoints.some((mp: any) => mp.lat && mp.lng) && (
                        <div
                          className="mt-4 h-[280px] overflow-hidden rounded-xl"
                          ref={meetingMapRef}
                        />
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/*  Package Inclusions  */}
            {data.isGroupPackage && packageToursList.length > 0 && (
              <section className="border-border mb-10 border-b pb-10">
                <div>
                  <h3 className="text-foreground mb-4 text-lg font-bold">
                    {uiText('tours_included_in_package', 'Tours included in this combo')}
                  </h3>
                  <div className="flex flex-col gap-3">
                    {packageToursList.map((pt: any) => (
                      <Link
                        href={`/tours/${pt.slug || pt.id}`}
                        key={pt.id}
                        className="border-border hover:bg-muted/30 flex items-center gap-3 rounded-xl border p-3 transition-colors"
                      >
                        <Image
                          src={pt.image || pt.mainImage}
                          alt={pt.title}
                          className="h-[60px] w-[60px] shrink-0 rounded-lg object-cover"
                          width={60}
                          height={60}
                          style={{ objectFit: 'cover' }}
                          unoptimized
                        />
                        <div>
                          <div className="text-foreground font-semibold">{pt.title}</div>
                          <span className="text-muted-foreground flex items-center gap-1 text-sm">
                            <Clock size={14} /> {pt.duration} &bull;{' '}
                            <span style={{ textDecoration: 'line-through' }}>
                              {formatPrice(pt.price || pt.basePrice)}
                            </span>
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/*  Guide Options  */}
            {data.guideInfo?.hasGuides && data.guideInfo.supportedLangs?.length > 0 && (
              <section className="border-border mb-10 border-b pb-10">
                <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                  <Check size={22} /> {uiText('guide_options', 'Guide options')}
                </h3>
                <div className="border-border rounded-2xl border p-5">
                  {data.guideInfo.inPersonType === 'OFFICIAL' && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700">
                      <Check size={18} /> {uiText('official_guide', 'Official guide available')}
                    </div>
                  )}
                  {data.guideInfo.supportedLangs.some((l: any) => l.inPerson) && (
                    <div className="mb-3">
                      <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                        In-person guide
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.guideInfo.supportedLangs
                          .filter((l: any) => l.inPerson)
                          .map((lang: any, i: number) => (
                            <span
                              key={i}
                              className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                            >
                              {lang.language}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                  {data.guideInfo.supportedLangs.some((l: any) => l.audio) && (
                    <div className="mb-3">
                      <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                        Audio guide
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.guideInfo.supportedLangs
                          .filter((l: any) => l.audio)
                          .map((lang: any, i: number) => (
                            <span
                              key={i}
                              className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                            >
                              {lang.language}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                  {data.guideInfo.supportedLangs.some((l: any) => l.written) && (
                    <div>
                      <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                        Written guide
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.guideInfo.supportedLangs
                          .filter((l: any) => l.written)
                          .map((lang: any, i: number) => (
                            <span
                              key={i}
                              className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                            >
                              {lang.language}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/*  Audio Guide  */}
            {data.audioGuide?.enabled && (
              <section className="border-border mb-10 border-b pb-10">
                <div className="bg-muted/30 rounded-2xl p-5">
                  <div className="text-foreground mb-2 flex items-center gap-2 text-lg font-bold">
                    <Headphones size={22} /> {uiText('audio_guide', 'Audio guide')}
                  </div>
                  {data.audioGuide.description && (
                    <p className="text-muted-foreground text-sm">{data.audioGuide.description}</p>
                  )}
                  {data.audioGuide.languages?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {data.audioGuide.languages.map((lang: string, i: number) => (
                        <span
                          key={i}
                          className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* (Reviews moved below two-column layout) */}

            {/* FAQs & Policies */}
            <section className="border-border mb-10 border-b pb-10">
              <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                <Info size={22} /> {uiText('faqs_policies', 'FAQs & policies')}
              </h3>
              <div className="flex flex-col gap-4">
                {policyFaqs.map((item) => (
                  <div key={item.q} className="bg-muted/30 rounded-xl p-4">
                    <div className="text-foreground mb-1 font-semibold">{item.q}</div>
                    <p style={{ color: 'var(--text-body)', lineHeight: 1.6, margin: 0 }}>
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/*  RIGHT COLUMN: Sticky Booking Card  */}
        <aside className="tour-detail-sidebar tour-detail-sidebar-offset lg:sticky lg:self-start">
          <div
            className="border-border rounded-2xl border bg-white p-5 shadow-lg"
            data-booking-card
          >
            {/* Price header */}
            <div className="border-border mb-5 border-b pb-5">
              {data.customTag && (
                <span className="bg-coral/10 text-coral mb-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold">
                  {data.customTag}
                </span>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <span className="text-muted-foreground text-sm">From</span>
                {(() => {
                  const base = activeOption
                    ? activeOption.price
                    : data.adultPrice || data.price || data.basePrice || 0;
                  const disc = activeOption ? 0 : data.adultDiscount || data.basePriceDiscount || 0;
                  const finalPrice = disc > 0 ? base * (1 - disc / 100) : base;
                  const otaP = data.otaPrice || 0;
                  return (
                    <>
                      {otaP > 0 && otaP > finalPrice && (
                        <span className="text-muted-foreground text-sm line-through">
                          {formatPrice(otaP)} <span className="text-xs">on GYG</span>
                        </span>
                      )}
                      {disc > 0 && !otaP && (
                        <span className="text-muted-foreground text-sm line-through">
                          {formatPrice(base)}
                        </span>
                      )}
                      <span
                        className={`text-3xl font-black ${data.isGroupPackage ? 'text-coral' : 'text-foreground'}`}
                      >
                        {formatPrice(finalPrice)}
                      </span>
                      <span className="text-muted-foreground text-sm">
                        {activeOption?.pricingType === 'PER_GROUP'
                          ? '/ group'
                          : data.pricingType === 'PER_HOUR'
                            ? '/ hour'
                            : '/ person'}
                      </span>
                      {otaP > 0 && otaP > finalPrice && (
                        <span className="ml-auto rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-700">
                          Save {Math.round((1 - finalPrice / otaP) * 100)}% direct
                        </span>
                      )}
                      {disc > 0 && !otaP && (
                        <span className="ml-auto rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-700">
                          SAVE {disc}%
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
              {/* Loyalty points */}
              {(() => {
                const base = activeOption ? activeOption.price : data.adultPrice || data.price || 0;
                const pts = Math.floor(base * counts.adult * 10);
                if (pts <= 0) return null;
                return (
                  <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                    <Trophy size={12} /> Earn <strong>{pts} SeaLand Club points</strong> with this
                    booking
                  </div>
                );
              })()}
            </div>

            {/* Step 1: Guests pill */}
            <div className="mb-2">
              <button
                type="button"
                ref={guestsPillRef}
                className={`flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${guestsOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-white'}`}
                onClick={() => {
                  const opening = !guestsOpen;
                  setGuestsOpen(opening);
                  setDateOpen(false);
                  setLangOpen(false);
                  if (opening) setGuestsPos(snapshotPopupPos(guestsPillRef));
                }}
              >
                <Users size={16} className="text-marine" />
                <span className="flex-1 text-left">
                  {data.pricingType === 'PER_HOUR'
                    ? `${counts.hours} hour${counts.hours !== 1 ? 's' : ''}`
                    : `Adult x ${counts.adult}${counts.child > 0 ? `, Child x ${counts.child}` : ''}${counts.infant > 0 ? `, Infant x ${counts.infant}` : ''}`}
                </span>
                <ChevronDown
                  size={16}
                  className={`transition-transform ${guestsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {/* Guests popup */}
              {guestsOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <>
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                      onClick={() => setGuestsOpen(false)}
                    />
                    <div style={{ ...guestsPos, zIndex: 100003 }}>
                      <div className="border-border w-72 rounded-2xl border bg-white p-4 shadow-2xl">
                        {data.pricingType === 'PER_HOUR' ? (
                          <div className="flex items-center justify-between py-2">
                            <div>
                              <span className="text-foreground font-semibold">Hours</span>
                              <span className="text-muted-foreground ml-1 text-xs">
                                (Minimum 1 hour)
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border disabled:opacity-40"
                                disabled={counts.hours <= 1}
                                onClick={() => updateCount('hours', false)}
                              >
                                <Minus size={13} />
                              </button>
                              <span className="w-6 text-center font-bold">{counts.hours}</span>
                              <button
                                type="button"
                                className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border"
                                onClick={() => updateCount('hours', true)}
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          [
                            { type: 'adult', label: 'Adult', sub: 'Age 13+', min: 1 },
                            { type: 'child', label: 'Child', sub: 'Age 2-12', min: 0 },
                            { type: 'infant', label: 'Infant', sub: 'Under 2', min: 0 },
                          ].map(({ type, label, sub, min }) => (
                            <div key={type} className="flex items-center justify-between py-2">
                              <div>
                                <span className="text-foreground font-semibold">{label}</span>
                                <span className="text-muted-foreground ml-1 text-xs">({sub})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border disabled:opacity-40"
                                  disabled={(counts as any)[type] <= min}
                                  onClick={() => updateCount(type, false)}
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="w-6 text-center font-bold">
                                  {(counts as any)[type]}
                                </span>
                                <button
                                  type="button"
                                  className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border"
                                  onClick={() => updateCount(type, true)}
                                >
                                  <Plus size={13} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                        <button
                          type="button"
                          className="bg-marine hover:bg-marine/90 mt-3 w-full rounded-xl py-2.5 text-sm font-bold text-white transition-colors"
                          onClick={() => setGuestsOpen(false)}
                        >
                          Continue
                        </button>
                      </div>
                    </div>
                  </>,
                  document.body
                )}
            </div>

            {/* Step 2: Date pill */}
            <div className="mb-2">
              <button
                type="button"
                ref={datePillRef}
                className={`flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${dateOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-white'}`}
                onClick={() => {
                  const opening = !dateOpen;
                  setDateOpen(opening);
                  setGuestsOpen(false);
                  setLangOpen(false);
                  if (opening) setDatePos(snapshotPopupPos(datePillRef));
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--color-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span className="flex-1 text-left">
                  {bookDate
                    ? new Date(bookDate + 'T00:00:00').toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : 'Select date'}
                </span>
                <ChevronDown
                  size={16}
                  className={`transition-transform ${dateOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {dateOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <>
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                      onClick={() => setDateOpen(false)}
                    />
                    <div style={{ ...datePos, zIndex: 100003 }}>
                      <div className="border-border w-72 overflow-hidden rounded-2xl border bg-white shadow-2xl">
                        <DatePicker
                          value={bookDate}
                          min={today}
                          inline={true}
                          onChange={(d) => {
                            setBookDate(d);
                            setAvailabilityChecked(false);
                            setSelectedTime(null);
                            setDateOpen(false);
                          }}
                          availableDays={
                            data.schedule?.days || data.availableDays || [0, 1, 2, 3, 4, 5, 6]
                          }
                        />
                      </div>
                    </div>
                  </>,
                  document.body
                )}
            </div>

            {/* Step 3: Language pill */}
            <div className="mb-4">
              <button
                type="button"
                ref={langPillRef}
                className={`flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${langOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-white'}`}
                onClick={() => {
                  const opening = !langOpen;
                  setLangOpen(opening);
                  setGuestsOpen(false);
                  setDateOpen(false);
                  if (opening) setLangPos(snapshotPopupPos(langPillRef));
                }}
              >
                <Languages size={16} className="text-marine" />
                <span className="flex-1 text-left">
                  {(() => {
                    const lang = selectedLang || availableLanguages[0] || 'English';
                    return lang;
                  })()}
                </span>
                <ChevronDown
                  size={16}
                  className={`transition-transform ${langOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {langOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <>
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                      onClick={() => setLangOpen(false)}
                    />
                    <div style={{ ...langPos, zIndex: 100003 }}>
                      <div className="border-border w-52 overflow-hidden rounded-2xl border bg-white shadow-2xl">
                        {availableLanguages.map((lang: string) => {
                          const active = (selectedLang || availableLanguages[0]) === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => {
                                setSelectedLang(lang);
                                setLangOpen(false);
                              }}
                              style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 'var(--space-2) var(--space-3)',
                                background: active ? 'var(--color-primary-wash)' : 'transparent',
                                border: 'none',
                                borderRadius: 'var(--border-radius-sm)',
                                cursor: 'pointer',
                                fontSize: 'var(--text-body-sm)',
                                fontWeight: active ? 700 : 500,
                                color: 'var(--text-dark)',
                                textAlign: 'left',
                              }}
                            >
                              <span>{lang}</span>
                              {active && (
                                <Check
                                  size={14}
                                  strokeWidth={3}
                                  style={{ color: 'var(--color-primary)' }}
                                />
                              )}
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
              <div>
                <button
                  type="button"
                  className="bg-marine hover:bg-marine/90 w-full rounded-xl py-3 text-base font-bold text-white shadow-md transition-colors"
                  onClick={() => {
                    setAvailabilityChecked(true);
                    if (!selectedTime && timeSlots.length > 0) setSelectedTime(timeSlots[0]);
                    if (!selectedLang && availableLanguages.length > 0)
                      setSelectedLang(availableLanguages[0]);
                  }}
                >
                  Check Availability
                </button>
              </div>
            )}

            {/* Steps revealed after availability check */}
            {availabilityChecked && (
              <div className="mt-4">
                {/* Time slots */}
                {timeSlots.length > 0 && (
                  <div style={{ marginBottom: 'var(--space-4)' }}>
                    <p className="text-foreground mb-2 flex items-center gap-2 text-sm font-semibold">
                      <span className="bg-marine flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white">
                        4
                      </span>{' '}
                      Select time
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {timeSlots.map((slot: string) => (
                        <button
                          key={slot}
                          type="button"
                          className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${selectedTime === slot ? 'border-marine bg-marine text-white' : 'border-border text-foreground hover:border-marine/50 bg-white'}`}
                          onClick={() => setSelectedTime(slot)}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add-ons */}
                {tourAddons.length > 0 && (
                  <div style={{ marginBottom: 'var(--space-4)' }}>
                    <p className="text-foreground mb-2 text-sm font-semibold">Optional extras</p>
                    {tourAddons.map((addon: any) => {
                      const checked = selectedAddons.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className="hover:bg-muted/30 mb-2 flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedAddons((prev) =>
                                checked ? prev.filter((id) => id !== addon.id) : [...prev, addon.id]
                              )
                            }
                            style={{ display: 'none' }}
                          />
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${checked ? 'border-marine bg-marine' : 'border-border bg-white'}`}
                          >
                            {checked && <Check size={10} strokeWidth={3} color="white" />}
                          </span>
                          <span className="text-foreground flex-1 text-sm">{addon.label}</span>
                          <span className="text-marine text-sm font-bold">
                            +{formatPrice(addon.price)}
                            {addon.perPerson ? '/pp' : ''}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Booking questions */}
                {bookingQuestionsList.length > 0 && (
                  <div style={{ marginBottom: 'var(--space-4)' }}>
                    <p className="text-foreground mb-2 text-sm font-semibold">Required info</p>
                    {bookingQuestionsList.map((q: { question: string; required: boolean }) => (
                      <div key={q.question} className="mb-3">
                        <label className="text-foreground mb-1 block text-sm">
                          {q.question}
                          {q.required ? ' *' : ''}
                        </label>
                        <input
                          className="border-border focus:ring-marine/30 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2"
                          type="text"
                          value={bookingAnswers[q.question] || ''}
                          onChange={(e) =>
                            setBookingAnswers((prev) => ({ ...prev, [q.question]: e.target.value }))
                          }
                          placeholder="Your answer..."
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Price breakdown */}
                <div className="bg-muted/30 mb-4 rounded-xl p-4">
                  {activeOption?.pricingType === 'PER_GROUP' ? (
                    <div className="flex justify-between text-sm">
                      <span>{activeOption.label}</span>
                      <span className="font-bold">{formatPrice(activeOption.price)}</span>
                    </div>
                  ) : (
                    <>
                      {counts.adult > 0 && (
                        <div className="flex justify-between text-sm">
                          <span>
                            {counts.adult} Adult{counts.adult !== 1 ? 's' : ''} x{' '}
                            {formatPrice(activeOption?.price || data.adultPrice || data.price || 0)}
                          </span>
                          <span>
                            {formatPrice(
                              counts.adult *
                                (activeOption?.price || data.adultPrice || data.price || 0)
                            )}
                          </span>
                        </div>
                      )}
                      {counts.child > 0 && (
                        <div className="flex justify-between text-sm">
                          <span>
                            {counts.child} Child{counts.child !== 1 ? 'ren' : ''} x{' '}
                            {formatPrice(activeOption?.childPrice || data.childPrice || 0)}
                          </span>
                          <span>
                            {formatPrice(
                              counts.child * (activeOption?.childPrice || data.childPrice || 0)
                            )}
                          </span>
                        </div>
                      )}
                      {counts.infant > 0 && (
                        <div className="flex justify-between text-sm">
                          <span>
                            {counts.infant} Infant{counts.infant !== 1 ? 's' : ''}
                          </span>
                          <span className="text-green-600">Free</span>
                        </div>
                      )}
                    </>
                  )}
                  {addonsTotal > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Extras</span>
                      <span>+{formatPrice(addonsTotal)}</span>
                    </div>
                  )}
                  <div className="border-border text-foreground mt-3 flex justify-between border-t pt-3 text-base font-black">
                    <span>Total</span>
                    <span>
                      {formatPrice(
                        totalPrice || data.adultPrice || data.price || data.basePrice || 0
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* CTAs */}
            {availabilityChecked && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="border-marine text-marine hover:bg-marine/5 rounded-xl border-2 px-4 py-3 text-sm font-bold transition-colors"
                  onClick={handleBooking}
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  className="bg-marine hover:bg-marine/90 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition-colors"
                  onClick={() => {
                    if (handleBooking()) router.push('/checkout');
                  }}
                >
                  Book Now
                </button>
              </div>
            )}

            {/* Trust signals */}
            <div className="border-border mt-4 flex flex-col gap-3 border-t pt-4">
              {[
                { title: 'Free cancellation', sub: 'Up to 24h before - full refund' },
                { title: 'Instant confirmation', sub: 'Your spot is secured immediately' },
                { title: 'No hidden fees', sub: 'Price shown is final' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                  <div>
                    <span className="text-foreground block text-sm font-semibold">
                      {item.title}
                    </span>
                    <span className="text-muted-foreground text-xs">{item.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Plan your adventure links */}
          <div className="border-border mt-4 rounded-2xl border bg-white p-4">
            <p className="text-foreground mb-2 text-sm font-bold">Plan your adventure:</p>
            <Link
              href="/contact"
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors"
            >
              <MessageCircle size={17} /> Contact Operator
            </Link>
            <button
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors"
              onClick={() => {
                navigator.clipboard?.writeText(
                  typeof window !== 'undefined' ? window.location.href : ''
                );
                toast('Link copied!', 'success');
              }}
            >
              <LinkIcon size={17} /> Share tour
            </button>
          </div>
        </aside>
      </div>
      {/* end layout */}

      {/*  Reviews Section (full-width)  */}
      {reviews.length > 0 && (
        <section
          style={{
            borderTop: '1px solid #f1f5f9',
            padding: '5rem 2rem',
            maxWidth: 1280,
            margin: '0 auto',
          }}
        >
          <h2
            style={{
              fontSize: '1.5rem',
              fontWeight: 900,
              marginBottom: '2.5rem',
              color: '#0f172a',
            }}
          >
            {uiText('reviews_title', 'Customer reviews')} ({reviews.length})
          </h2>
          <CustomerPhotosSection
            reviews={reviews}
            onOpen={(imgs, idx) => {
              setReviewLightboxImages(imgs);
              setReviewLightboxIdx(idx);
              setReviewLightboxOpen(true);
            }}
          />
          <ReviewsSummary avgRating={avgRating} count={reviews.length} reviews={reviews} t={t} />
          <div>
            {reviews.map((rev: any, idx: number) => (
              <ReviewCard
                key={rev.id || idx}
                review={rev}
                index={idx}
                isAdmin={isAdmin}
                onOpenImages={(imgs, i) => {
                  setReviewLightboxImages(imgs);
                  setReviewLightboxIdx(i);
                  setReviewLightboxOpen(true);
                }}
                onReplyPosted={() => {
                  /* refreshed via parent */
                }}
                t={t}
              />
            ))}
          </div>
          {/* Show all + Write review */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginTop: '2rem',
              flexWrap: 'wrap',
            }}
          >
            {data.reviews_count > reviews.length && (
              <button
                style={{
                  padding: '0.75rem 2rem',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: 9999,
                  fontWeight: 700,
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: '0.9375rem',
                }}
              >
                Show all {data.reviews_count} reviews
              </button>
            )}
          </div>
          {user && (
            <form
              onSubmit={submitReview}
              className="border-border mt-10 rounded-2xl border bg-white p-6"
            >
              <h4 className="text-foreground mb-4 text-lg font-bold">
                {uiText('write_review', 'Write a review')}
              </h4>
              <div className="mb-4">
                <div>
                  <label>{uiText('overall_rating', 'Overall')}</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, rating: Number(e.target.value) }))
                    }
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} stars
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <textarea
                className="border-border focus:ring-marine/30 mb-4 w-full resize-none rounded-lg border p-3 text-sm outline-none focus:ring-2"
                value={reviewForm.text}
                onChange={(e) => setReviewForm((p) => ({ ...p, text: e.target.value }))}
                placeholder={uiText('review_placeholder', 'Share your experience...')}
                rows={4}
                required
              />
              <button
                type="submit"
                className="bg-marine hover:bg-marine/90 w-full rounded-xl px-6 py-3 text-base font-bold text-white shadow-md transition-colors"
              >
                {uiText('submit_review', 'Submit review')}
              </button>
            </form>
          )}
        </section>
      )}

      {/*  Similar Experiences  */}
      <SimilarToursSection
        allTours={allTours}
        currentId={data.id}
        currentCategory={data.category}
        currentLocation={data.location}
        t={t}
      />

      {/*  Mobile Sticky Bottom Booking Bar  */}
      <div className="border-border fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between border-t bg-white px-4 py-3 shadow-xl md:hidden">
        <div>
          <div className="text-muted-foreground text-xs">From</div>
          <div className="text-foreground text-lg font-black">
            {formatPrice(totalPrice || data.basePrice || data.price)}
          </div>
        </div>
        <button
          className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 text-base font-bold text-white shadow-md transition-colors"
          onClick={() =>
            document
              .querySelector('[data-booking-card]')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        >
          Reserve Now
        </button>
      </div>

      {/*  Lightbox (portal)  */}
      <GalleryLightbox
        open={lightboxOpen}
        items={lightboxItemsMemo}
        currentIdx={lightboxIdx}
        gridView={lightboxGridView}
        onClose={() => setLightboxOpen(false)}
        onSetIdx={setLightboxIdx}
        onToggleGrid={() => setLightboxGridView((v) => !v)}
        swipeHandlers={gallerySwipe}
      />

      {/*  Review Image Lightbox (portal)  */}
      <ReviewLightbox
        open={reviewLightboxOpen}
        images={reviewLightboxImages}
        currentIdx={reviewLightboxIdx}
        onClose={() => setReviewLightboxOpen(false)}
        onSetIdx={setReviewLightboxIdx}
        swipeHandlers={reviewSwipe}
      />

      {/*  Share Modal (portal)  */}
      <ShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        currentUrl={currentUrl}
        title={data?.title || ''}
        copied={copied}
        onCopyLink={handleCopyLink}
        uiText={uiText}
      />

      {/*  Video Modal (portal)  */}
      <VideoModal
        open={videoModalOpen}
        videoUrl={data.videoUrl || ''}
        onClose={() => setVideoModalOpen(false)}
      />

      {/*  WhatsApp Floating Button  */}
      <a
        href="https://wa.me/905551234567"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-2xl transition-transform hover:scale-110 md:bottom-6"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}
