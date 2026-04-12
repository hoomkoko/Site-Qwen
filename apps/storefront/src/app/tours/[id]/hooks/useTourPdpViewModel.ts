/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { toursApi, reviewsApi } from '@/lib/api-client';
import { Clock, Languages, Check, Ticket, MapPin, Users } from 'lucide-react';
import { humanizeLabel } from '../components/pdpUtils';
import type {
  TourPdpViewModel,
  TourOptionViewModel,
  ItineraryStopViewModel,
  ReviewViewModel,
  SimilarTourViewModel,
  MeetingPointViewModel,
  PdpFactItem,
  PdpAddon,
  PdpBookingQuestion,
  PdpLogistics,
  PdpGuideInfo,
  PdpAudioGuide,
} from '../lib/pdp-view-model';

interface UseTourPdpViewModelResult {
  vm: TourPdpViewModel | null;
  loading: boolean;
  reviews: ReviewViewModel[];
  setReviews: React.Dispatch<React.SetStateAction<ReviewViewModel[]>>;
  refreshReviews: () => void;
  /** Raw allTours array for backward-compat with SimilarToursSection */
  allTours: any[];
}

export function useTourPdpViewModel(t: (key: string) => string): UseTourPdpViewModelResult {
  const params = useParams();
  const paramId = params.id as string;

  const [raw, setRaw] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allTours, setAllTours] = useState<any[]>([]);
  const [reviews, setReviews] = useState<ReviewViewModel[]>([]);

  const uiText = useCallback(
    (key: string, fallback: string) => {
      const r = t(key);
      return !r || r === key ? fallback : humanizeLabel(r);
    },
    [t]
  );

  // Fetch tour data
  useEffect(() => {
    toursApi
      .get(paramId)
      .then((res) => setRaw(res.tour || res))
      .catch(() => setRaw(null))
      .finally(() => setLoading(false));
  }, [paramId]);

  // Fetch similar tours
  useEffect(() => {
    toursApi
      .list({ limit: '20' })
      .then((res: any) => setAllTours(res.tours || []))
      .catch(() => {});
  }, []);

  // Sync reviews from raw tour data
  useEffect(() => {
    if (raw) setReviews(normalizeReviews(raw.reviews || []));
  }, [raw]);

  const refreshReviews = useCallback(() => {
    if (!paramId) return;
    toursApi
      .get(paramId)
      .then((res) => {
        const tour = res.tour || res;
        setReviews(normalizeReviews(tour.reviews || []));
      })
      .catch(() => {});
  }, [paramId]);

  const vm = useMemo<TourPdpViewModel | null>(() => {
    if (!raw) return null;
    return buildViewModel(raw, allTours, reviews, paramId, uiText);
  }, [raw, allTours, reviews, paramId, uiText]);

  return { vm, loading, reviews, setReviews, refreshReviews, allTours };
}

// ─── Normalization Helpers ────────────────────────────────────────────────────

function buildViewModel(
  raw: any,
  allTours: any[],
  reviews: ReviewViewModel[],
  currentId: string,
  uiText: (key: string, fallback: string) => string
): TourPdpViewModel {
  const tourOptions = normalizeOptions(raw.options || raw.tourOptions || []);
  const defaultOption = tourOptions.find((o) => o.isDefault) || tourOptions[0] || null;

  const aboutActivity = {
    cancellation: String(raw.tourContent?.aboutActivity?.cancellation || 'Free cancellation'),
    ticketType: String(raw.tourContent?.aboutActivity?.ticketType || 'Mobile ticket'),
    confirmation: String(raw.tourContent?.aboutActivity?.confirmation || 'Instant confirmation'),
    pickup: String(
      raw.tourContent?.aboutActivity?.pickup ||
        (raw.meetingInfo?.meetingType === 'PICKUP_ONLY' ||
        raw.meetingInfo?.meetingType === 'MEET_OR_PICKUP'
          ? 'Pickup available'
          : 'Meet at starting point')
    ),
    accessibility: String(raw.tourContent?.aboutActivity?.accessibility || ''),
  };

  const availableLanguages = defaultOption?.languages?.length
    ? defaultOption.languages
    : (raw.guideInfo?.supportedLangs || []).map((l: any) => l.language);

  const aboutActivityItems: PdpFactItem[] = [
    {
      id: 'duration',
      icon: Clock,
      label: uiText('duration', 'Duration'),
      value: raw.durationText || raw.duration || '',
    },
    {
      id: 'language',
      icon: Languages,
      label: uiText('language', 'Language'),
      value: availableLanguages.join(', '),
    },
    {
      id: 'cancellation',
      icon: Check,
      label: uiText('cancellation', 'Cancellation'),
      value: aboutActivity.cancellation,
    },
    {
      id: 'ticket_type',
      icon: Ticket,
      label: uiText('ticket_type', 'Ticket type'),
      value: aboutActivity.ticketType,
    },
    {
      id: 'confirmation',
      icon: Check,
      label: uiText('confirmation', 'Confirmation'),
      value: aboutActivity.confirmation,
    },
    { id: 'pickup', icon: MapPin, label: uiText('pickup', 'Pickup'), value: aboutActivity.pickup },
    {
      id: 'accessibility',
      icon: Users,
      label: uiText('accessibility', 'Accessibility'),
      value: aboutActivity.accessibility,
    },
  ].filter((item) => item.value && item.value.trim().length > 0);

  const importantRaw = raw.tourContent?.important || {};

  const fromPrice = defaultOption?.price || raw.adultPrice || raw.price || raw.basePrice || 0;
  const discountPct = raw.adultDiscount || raw.basePriceDiscount || 0;

  return {
    identity: {
      id: String(raw.id),
      slug: raw.slug || String(raw.id),
      title: raw.title || '',
      subtitle: raw.subtitle || raw.shortDescription || null,
      categoryName: raw.category?.name || (typeof raw.category === 'string' ? raw.category : null),
      locationName: raw.location?.name || (typeof raw.location === 'string' ? raw.location : null),
    },
    trust: {
      rating: raw.rating || 0,
      reviewCount: Array.isArray(raw.reviews) ? raw.reviews.length : raw.reviewCount || 0,
      bookingCountLabel: null,
      badges: [raw.badge, raw.customTag].filter(Boolean),
      likelyToSellOut: false,
    },
    pricing: {
      fromPrice,
      originalFromPrice: discountPct > 0 ? fromPrice : null,
      otaPrice: raw.otaPrice || null,
      discountPct,
      pricingType: (raw.pricingType as 'PER_PERSON' | 'PER_GROUP' | 'PER_HOUR') || 'PER_PERSON',
      isGroupPackage: Boolean(raw.isGroupPackage),
      customTag: raw.customTag || null,
    },
    media: {
      hero: raw.mainImage || raw.image || null,
      gallery: [raw.mainImage || raw.image, ...(raw.gallery || [])].filter(Boolean),
      videoUrl: raw.videoUrl || null,
      verticalVideo: raw.verticalVideo || null,
      videos: raw.videos || [],
    },
    summary: {
      cancellationLabel: aboutActivity.cancellation || null,
      reserveNowPayLater: Boolean(defaultOption?.reserveNowPay),
      durationLabel: raw.durationText || raw.duration || null,
      guideLabel: availableLanguages.length > 0 ? availableLanguages.join(', ') : null,
      ticketTypeLabel: aboutActivity.ticketType || null,
      confirmationLabel: aboutActivity.confirmation || null,
      pickupLabel: aboutActivity.pickup || null,
      accessibilityLabel: aboutActivity.accessibility || null,
    },
    options: tourOptions,
    itinerary: normalizeItinerary(raw.itinerary),
    content: {
      aboutActivityItems,
      highlights: raw.highlights || [],
      descriptionHtml: raw.fullDesc || raw.description || null,
      inclusions: raw.inclusions || raw.includes || [],
      exclusions: raw.exclusions || raw.excludes || [],
      important: {
        whatToBring: (importantRaw.whatToBring || []).filter((s: string) => s?.trim()),
        notAllowed: (importantRaw.notAllowed || []).filter((s: string) => s?.trim()),
        notSuitableFor: (importantRaw.notSuitableFor || []).filter((s: string) => s?.trim()),
        knowBeforeYouGo: (importantRaw.knowBeforeYouGo || []).filter((s: string) => s?.trim()),
      },
    },
    logistics: normalizeLogistics(raw.meetingInfo),
    reviews,
    similarTours: normalizeSimilarTours(allTours, currentId),
    guideInfo: normalizeGuideInfo(raw.guideInfo),
    audioGuide: normalizeAudioGuide(raw.audioGuide || (raw.guideInfo as any)?.audioGuide),
    schedule: {
      availableDays: raw.schedule?.days || raw.availableDays || [0, 1, 2, 3, 4, 5, 6],
      slots: raw.schedule?.slots || [],
    },
    addons: normalizeAddons(raw.addons),
    bookingQuestions: normalizeBookingQuestions(raw.bookingQuestions),
    policyFaqs: [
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
          raw.meetingInfo?.pickupDetails ||
          uiText('faq_meeting_default', 'Meeting details are shared after booking.'),
      },
    ],
    _raw: raw,
  };
}

function normalizeOptions(raw: any[]): TourOptionViewModel[] {
  return raw.map((o: any) => ({
    id: String(o.id || ''),
    title: o.title || o.label || '',
    description: o.description || null,
    price: Number(o.price) || 0,
    childPrice: o.childPrice != null ? Number(o.childPrice) : null,
    originalPrice: o.originalPrice != null ? Number(o.originalPrice) : null,
    discountPct: Number(o.discountPct) || 0,
    pricingType: o.pricingType || 'PER_PERSON',
    isPopular: Boolean(o.isPopular),
    isDefault: Boolean(o.isDefault),
    languages: o.languages || [],
    timeSlots: o.timeSlots || [],
    summaryBullets: o.summaryBullets || [],
    availabilityNote: o.availabilityNote || null,
    cancellationHrs: o.cancellationHrs != null ? Number(o.cancellationHrs) : null,
    reserveNowPay: Boolean(o.reserveNowPay),
    meetingPoint: o.meetingPoint || null,
    sortOrder: Number(o.sortOrder) || 0,
    status: o.status || 'active',
  }));
}

function normalizeItinerary(raw: any[] | undefined): ItineraryStopViewModel[] {
  if (!raw || raw.length === 0) {
    return [
      {
        title: 'Meeting point',
        description: 'Kabatas Iskelesi',
        duration: '15 min before',
        label: 'Start',
        coords: [41.0337, 28.9921],
      },
      {
        title: 'Tour Experience',
        description: 'Enjoy the beautiful sights of Istanbul',
        duration: '2 hours',
        label: 'Stop',
        coords: [41.045, 29.015],
      },
      {
        title: 'Return',
        description: 'Back to original meeting point',
        duration: 'End of tour',
        label: 'Start',
        coords: [41.0337, 28.9921],
      },
    ];
  }
  return raw.map((item: any, idx: number) => ({
    title: humanizeLabel(String(item?.title || `Stop ${idx + 1}`)),
    description: String(item?.description || item?.desc || '').trim(),
    duration: humanizeLabel(String(item?.duration || 'Flexible')),
    label: humanizeLabel(String(item?.type || 'Stop')),
    coords:
      item?.coords ||
      (item?.lat !== undefined && item?.lng !== undefined ? [item.lat, item.lng] : null),
  }));
}

function normalizeReviews(raw: any[]): ReviewViewModel[] {
  return (raw || []).map((r: any) => ({
    id: String(r.id || ''),
    userName: r.user?.name || r.userName || 'Guest',
    overallRating: Number(r.overallRating) || 0,
    content: r.content || r.text || '',
    photos: r.images || r.photos?.map((p: any) => (typeof p === 'string' ? p : p.url)) || [],
    country: r.user?.country || r.country || null,
    createdAt: r.createdAt || null,
    adminReply: r.adminReply || null,
    adminReplyDate: r.adminReplyDate || null,
    adminName: r.adminName || null,
    user: r.user || null,
  }));
}

function normalizeSimilarTours(allTours: any[], currentId: string): SimilarTourViewModel[] {
  return allTours
    .filter((t: any) => String(t.id) !== currentId)
    .slice(0, 6)
    .map((t: any) => ({
      id: String(t.id),
      slug: t.slug || String(t.id),
      title: t.title || '',
      mainImage: t.mainImage || t.image || '',
      price: Number(t.price || t.adultPrice || t.basePrice) || 0,
      rating: Number(t.rating) || 0,
      reviewCount: Number(t.reviewCount) || 0,
      duration: t.durationText || t.duration || '',
      badge: t.badge || null,
    }));
}

function normalizeLogistics(meetingInfo: any): PdpLogistics {
  if (!meetingInfo) {
    return {
      meetingMode: 'unknown',
      pickupSummary: null,
      arrivalGuidance: null,
      meetingPoints: [],
    };
  }

  const modeMap: Record<string, PdpLogistics['meetingMode']> = {
    PICKUP_ONLY: 'pickup',
    MEETING_POINT: 'meeting_point',
    MEET_OR_PICKUP: 'meet_or_pickup',
    PRIVATE_TRANSFER: 'private_transfer',
  };

  return {
    meetingMode: modeMap[meetingInfo.meetingType] || 'unknown',
    pickupSummary: meetingInfo.pickupDetails || null,
    arrivalGuidance: null,
    meetingPoints: (meetingInfo.meetingPoints || []).map(
      (mp: any): MeetingPointViewModel => ({
        address: mp.address || '',
        instructions: mp.instructions || null,
        lat: mp.lat ?? null,
        lng: mp.lng ?? null,
      })
    ),
  };
}

function normalizeGuideInfo(raw: any): PdpGuideInfo {
  if (!raw) return { hasGuides: false, inPersonType: null, supportedLangs: [] };
  return {
    hasGuides: Boolean(raw.hasGuides),
    inPersonType: raw.inPersonType || null,
    supportedLangs: (raw.supportedLangs || []).map((l: any) => ({
      language: l.language || '',
      inPerson: Boolean(l.inPerson),
      audio: Boolean(l.audio),
      written: Boolean(l.written),
    })),
  };
}

function normalizeAudioGuide(raw: any): PdpAudioGuide {
  if (!raw) return { enabled: false, description: null, languages: [] };
  return {
    enabled: Boolean(raw.enabled),
    description: raw.description || null,
    languages: raw.languages || [],
  };
}

function normalizeAddons(raw: any[] | undefined): PdpAddon[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((addon: any, idx: number) => ({
    id: String(addon?.id || addon?.label || idx),
    label: String(addon?.label || `Addon ${idx + 1}`),
    price: Number(addon?.price) || 0,
    perPerson: Boolean(addon?.perPerson),
  }));
}

function normalizeBookingQuestions(raw: any[] | undefined): PdpBookingQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q: any) => {
      if (typeof q === 'string') return { question: q, required: true };
      return { question: String(q?.question || '').trim(), required: Boolean(q?.required) };
    })
    .filter((q) => q.question.length > 0);
}
