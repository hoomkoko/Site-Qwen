import { useState, useEffect, useMemo } from 'react';
import { toursApi } from '@/lib/api-client';

/* eslint-disable @typescript-eslint/no-explicit-any */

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
  const [raw, setRaw]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allTours, setAllTours] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    toursApi.get(paramId)
      .then(res => setRaw(res.tour || res))
      .catch(() => setRaw(null))
      .finally(() => setLoading(false));
  }, [paramId]);

  useEffect(() => {
    toursApi.list({ limit: '20' }).then((res: any) => setAllTours(res.tours || [])).catch(() => {});
  }, []);

  const tour: TourData | null = useMemo(() => {
    if (!raw) return null;
    const defaultItinerary = [
      { title: 'Meeting point', desc: 'Kabatas Iskelesi', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ];
    return {
      ...raw,
      reviews_count: Array.isArray(raw.reviews) ? raw.reviews.length : (raw.reviewCount || 0),
      location:  raw.location?.name  || (typeof raw.location  === 'string' ? raw.location  : ''),
      category:  raw.category?.name  || (typeof raw.category  === 'string' ? raw.category  : ''),
      duration:  raw.durationText || raw.duration || '',
      mainImage: raw.mainImage || raw.image || '',
      gallery:   [raw.mainImage || raw.image, ...(raw.gallery || [])].filter(Boolean),
      reviews:   raw.reviews || [],
      inclusions:  raw.inclusions || raw.includes || [],
      exclusions:  raw.exclusions || raw.excludes || [],
      highlights:  raw.highlights || ['Premium Experience', 'Expert Local Guide', 'Bosphorus Views'],
      itinerary:   raw.itinerary?.length > 0 ? raw.itinerary : defaultItinerary,
      tourContent: raw.tourContent || {},
    };
  }, [raw]);

  return { tour, loading, allTours };
}
