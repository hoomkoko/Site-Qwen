import { useReducer, useEffect, useMemo, useState } from 'react';
import { toursApi } from '@/lib/api-client';

/* eslint-disable @typescript-eslint/no-explicit-any */

type FetchState = { raw: any; loading: boolean };
type FetchAction = { type: 'start' } | { type: 'done'; payload: any } | { type: 'error' };

function fetchReducer(_state: FetchState, action: FetchAction): FetchState {
  switch (action.type) {
    case 'start':
      return { raw: null, loading: true };
    case 'done':
      return { raw: action.payload, loading: false };
    case 'error':
      return { raw: null, loading: false };
  }
}

export interface TourOption {
  id: string;
  tourId: string;
  title: string;
  description?: string | null;
  price: number;
  childPrice?: number | null;
  originalPrice?: number | null;
  discountPct?: number | null;
  pricingType: string;
  isPopular: boolean;
  isDefault?: boolean;
  greetingLang?: string | null;
  meetingPoint?: string | null;
  cancellationHrs?: number | null;
  reserveNowPay: boolean;
  languages?: string[];
  timeSlots?: string[];
  summaryBullets?: string[];
  availabilityNote?: string | null;
  sortOrder: number;
  status: string;
}

export interface TourData {
  id: string | number;
  slug?: string;
  title: string;
  subtitle?: string;
  shortDescription?: string;
  fullDesc?: string;
  description?: string;
  mainImage: string;
  image?: string;
  gallery: string[];
  videoUrl?: string;
  verticalVideo?: string;
  videos?: string[];
  badge?: string;
  customTag?: string;
  isGroupPackage?: boolean;
  packageTourIds?: string[];
  rating: number;
  reviewCount?: number;
  reviews: any[];
  reviews_count: number;
  location: string;
  category: string;
  duration: string;
  durationText?: string;
  pricingType?: string;
  adultPrice?: number;
  adultDiscount?: number;
  childPrice?: number;
  childDiscount?: number;
  infantPrice?: number;
  infantDiscount?: number;
  basePrice?: number;
  basePriceDiscount?: number;
  price?: number;
  otaPrice?: number;
  options?: any[];
  addons?: any[];
  bookingQuestions?: any[];
  schedule?: { days?: number[]; slots?: string[] };
  availableDays?: number[];
  inclusions?: string[];
  exclusions?: string[];
  includes?: string[];
  excludes?: string[];
  highlights?: string[];
  importantInfo?: string[];
  itinerary?: any[];
  meetingInfo?: {
    meetingType?: string;
    pickupDetails?: string;
    meetingPoints?: { address: string; instructions?: string; lat?: number; lng?: number }[];
  };
  tourContent?: {
    aboutActivity?: {
      cancellation?: string;
      ticketType?: string;
      confirmation?: string;
      pickup?: string;
      accessibility?: string;
    };
    important?: {
      whatToBring?: string[];
      notAllowed?: string[];
      notSuitableFor?: string[];
      knowBeforeYouGo?: string[];
    };
  };
  guideInfo?: {
    hasGuides?: boolean;
    inPersonType?: string;
    supportedLangs?: { language: string; inPerson?: boolean; audio?: boolean; written?: boolean }[];
  };
  audioGuide?: { enabled?: boolean; description?: string; languages?: string[] };
}

export interface UseTourDetailDataResult {
  tour: TourData | null;
  loading: boolean;
  allTours: any[];
}

export function useTourDetailData(paramId: string): UseTourDetailDataResult {
  const [{ raw, loading }, dispatch] = useReducer(fetchReducer, { raw: null, loading: true });
  const [allTours, setAllTours] = useState<any[]>([]);

  useEffect(() => {
    dispatch({ type: 'start' });
    toursApi
      .get(paramId)
      .then((res) => dispatch({ type: 'done', payload: res.tour || res }))
      .catch(() => dispatch({ type: 'error' }));
  }, [paramId]);

  useEffect(() => {
    toursApi
      .list({ limit: '20' })
      .then((res: any) => setAllTours(res.tours || []))
      .catch(() => {});
  }, []);

  const tour: TourData | null = useMemo(() => {
    if (!raw) return null;
    const defaultItinerary = [
      {
        title: 'Meeting point',
        desc: 'Kabatas Iskelesi',
        type: 'pin-start',
        duration: '15 min before',
        coords: [41.0337, 28.9921],
      },
      {
        title: 'Tour Experience',
        desc: 'Enjoy the beautiful sights of Istanbul',
        duration: '2 hours',
        coords: [41.045, 29.015],
      },
      {
        title: 'Return',
        desc: 'Back to original meeting point',
        type: 'pin-start',
        duration: 'End of tour',
        coords: [41.0337, 28.9921],
      },
    ];
    return {
      ...raw,
      reviews_count: Array.isArray(raw.reviews) ? raw.reviews.length : raw.reviewCount || 0,
      location: raw.location?.name || (typeof raw.location === 'string' ? raw.location : ''),
      category: raw.category?.name || (typeof raw.category === 'string' ? raw.category : ''),
      duration: raw.durationText || raw.duration || '',
      mainImage: raw.mainImage || raw.image || '',
      gallery: [raw.mainImage || raw.image, ...(raw.gallery || [])].filter(Boolean),
      reviews: raw.reviews || [],
      inclusions: raw.inclusions || raw.includes || [],
      exclusions: raw.exclusions || raw.excludes || [],
      highlights: raw.highlights || ['Premium Experience', 'Expert Local Guide', 'Bosphorus Views'],
      itinerary: raw.itinerary?.length > 0 ? raw.itinerary : defaultItinerary,
      tourContent: raw.tourContent || {},
      options: raw.tourOptions || [],
    };
  }, [raw]);

  return { tour, loading, allTours };
}
