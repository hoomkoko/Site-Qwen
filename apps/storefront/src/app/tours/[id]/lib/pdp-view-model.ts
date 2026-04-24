// ─── Normalized PDP View Model ───────────────────────────────────────────────
// Every section component consumes slices of this model.
// Raw API data is normalized once in useTourPdpViewModel and never accessed
// directly by section components.

import type { LucideIcon } from 'lucide-react';
import type { PickupGeofence } from '@/lib/geofence';

// ─── Sub-models ──────────────────────────────────────────────────────────────

export interface PdpIdentity {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  categoryName: string | null;
  locationName: string | null;
}

export interface PdpTrust {
  rating: number;
  reviewCount: number;
  bookingCountLabel: string | null;
  badges: string[];
  likelyToSellOut: boolean;
}

export interface PdpPricing {
  fromPrice: number;
  originalFromPrice: number | null;
  otaPrice: number | null;
  discountPct: number;
  pricingType:
    | 'PER_PERSON'
    | 'PER_GROUP'
    | 'PER_VEHICLE'
    | 'PER_BOAT'
    | 'PER_TABLE'
    | 'PER_PACKAGE'
    | 'PER_HOUR';
  isGroupPackage: boolean;
  customTag: string | null;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  basePrice: number;
  adultDiscount: number;
  childDiscount: number;
  infantDiscount: number;
  basePriceDiscount: number;
}

export interface PdpMedia {
  hero: string | null;
  gallery: string[];
  videoUrl: string | null;
  verticalVideo: string | null;
  videos: string[];
}

export interface PdpSummary {
  cancellationLabel: string | null;
  reserveNowPayLater: boolean;
  durationLabel: string | null;
  guideLabel: string | null;
  ticketTypeLabel: string | null;
  confirmationLabel: string | null;
  pickupLabel: string | null;
  accessibilityLabel: string | null;
}

export interface PdpFactItem {
  id: string;
  icon: LucideIcon;
  label: string;
  value: string;
}

export interface PdpTravelerPrice {
  travelerType: string;
  label: string;
  price: number | null;
  isFree: boolean;
  ageRangeId: string | null;
  minAge?: number | null;
  maxAge?: number | null;
  permitted?: boolean;
  mustBeAccompanied?: boolean;
}

export interface PdpPricingTier {
  label: string;
  amount: number;
  kind: string;
  description: string | null;
  appliesTo: string | null;
  minPartySize: number | null;
  maxPartySize: number | null;
  commissionPercent?: number | null;
  payout?: number | null;
}

export interface PdpPickupArea {
  label: string | null;
  address: string | null;
  note: string | null;
}

export interface PdpPolicySummary {
  cancellation: string | null;
  weather: string | null;
  child: string | null;
  lateArrival: string | null;
  reschedule: string | null;
}

export interface PdpBlackoutDate {
  startDate: string;
  endDate: string | null;
}

export interface TourOptionViewModel {
  id: string;
  title: string;
  description: string | null;
  price: number;
  childPrice: number | null;
  infantPrice: number | null;
  originalPrice: number | null;
  discountPct: number;
  pricingType: string;
  isPopular: boolean;
  isDefault: boolean;
  languages: string[];
  timeSlots: string[];
  availableDays: number[];
  summaryBullets: string[];
  availabilityNote: string | null;
  cancellationHrs: number | null;
  reserveNowPay: boolean;
  meetingPoint: string | null;
  meetingOverride: Record<string, unknown> | null;
  sortOrder: number;
  status: string;
  travelerTypePricing: PdpTravelerPrice[];
  pricingTiers: PdpPricingTier[];
  pricingDateBlocks: Record<string, unknown>[];
  scheduleRules: Record<string, unknown> | null;
  capacityRules: Record<string, unknown> | null;
  policyOverrides: Record<string, unknown> | null;
  optionContent: Record<string, unknown> | null;
  pickupEnabled: boolean;
  pickupGeofence: PickupGeofence | null;
  pickupAreas: PdpPickupArea[];
  meetingAddresses: MeetingPointViewModel[];
  logisticsMode: string | null;
  logisticsSummary: string | null;
  scheduleSummary: string | null;
  availableFrom: string | null;
  availableUntil: string | null;
  blackoutDates: PdpBlackoutDate[];
  capacitySummary: string | null;
  cutoffLabel: string | null;
  addons: PdpAddon[];
  bookingQuestions: PdpBookingQuestion[];
  policySummary: PdpPolicySummary;
  accessibilityLabel: string | null;
  guideMaterials: string[];
  skipTheLineLabel: string | null;
}

export interface ItineraryStopViewModel {
  title: string;
  description: string;
  info?: string | null;
  duration: string;
  label: string;
  coords: [number, number] | null;
}

export interface MeetingPointViewModel {
  address: string;
  instructions: string | null;
  lat: number | null;
  lng: number | null;
}

export interface ReviewViewModel {
  id: string;
  userName: string;
  overallRating: number;
  content: string;
  photos: string[];
  country: string | null;
  createdAt: string | null;
  adminReply: string | null;
  adminReplyDate: string | null;
  adminName: string | null;
  user: { name?: string; country?: string } | null;
}

export interface SimilarTourViewModel {
  id: string;
  slug: string;
  title: string;
  mainImage: string;
  price: number;
  rating: number;
  reviewCount: number;
  duration: string;
  badge: string | null;
}

export interface PdpContent {
  aboutActivityItems: PdpFactItem[];
  highlights: string[];
  descriptionHtml: string | null;
  inclusions: string[];
  exclusions: string[];
  important: {
    whatToBring: string[];
    notAllowed: string[];
    notSuitableFor: string[];
    knowBeforeYouGo: string[];
  };
}

export interface PdpLogistics {
  meetingMode: 'pickup' | 'meeting_point' | 'meet_or_pickup' | 'private_transfer' | 'unknown';
  pickupSummary: string | null;
  arrivalGuidance: string | null;
  meetingPoints: MeetingPointViewModel[];
  pickupAreas: PdpPickupArea[];
  meetingPointPhotoUrl: string | null;
  pickupTimingNote: string | null;
  pickupConfirmationNote: string | null;
  dropoffDetails: string | null;
}

export interface PdpGuideInfo {
  hasGuides: boolean;
  inPersonType: string | null;
  supportedLangs: {
    language: string;
    inPerson: boolean;
    audio: boolean;
    written: boolean;
  }[];
}

export interface PdpAudioGuide {
  enabled: boolean;
  description: string | null;
  languages: string[];
}

export interface PdpSchedule {
  availableDays: number[];
  slots: string[];
  availableFrom: string | null;
  availableUntil: string | null;
  blackoutDates: PdpBlackoutDate[];
}

export interface PdpBookingQuestion {
  question: string;
  required: boolean;
  appliesToOptionId?: string | null;
}

export interface PdpAddon {
  id: string;
  label: string;
  price: number;
  perPerson: boolean;
  pricingMode?: string | null;
  appliesToOptionId?: string | null;
}

// ─── Root View Model ─────────────────────────────────────────────────────────

export interface TourPdpViewModel {
  identity: PdpIdentity;
  trust: PdpTrust;
  pricing: PdpPricing;
  media: PdpMedia;
  summary: PdpSummary;
  options: TourOptionViewModel[];
  itinerary: ItineraryStopViewModel[];
  content: PdpContent;
  logistics: PdpLogistics;
  reviews: ReviewViewModel[];
  similarTours: SimilarTourViewModel[];
  guideInfo: PdpGuideInfo;
  audioGuide: PdpAudioGuide;
  schedule: PdpSchedule;
  addons: PdpAddon[];
  bookingQuestions: PdpBookingQuestion[];
  policyFaqs: { q: string; a: string }[];
}

// ─── Section Presence ────────────────────────────────────────────────────────

export interface PdpSectionPresence {
  quickFacts: boolean;
  aboutActivity: boolean;
  options: boolean;
  itinerary: boolean;
  highlights: boolean;
  description: boolean;
  includesExcludes: boolean;
  meeting: boolean;
  important: boolean;
  customerPhotos: boolean;
  reviews: boolean;
  similarTours: boolean;
  guideOptions: boolean;
  audioGuide: boolean;
  packageInclusions: boolean;
  faqs: boolean;
}

export function getSectionPresence(vm: TourPdpViewModel): PdpSectionPresence {
  return {
    quickFacts: Boolean(vm.summary.durationLabel || vm.summary.cancellationLabel),
    aboutActivity: vm.content.aboutActivityItems.length > 0,
    options: vm.options.length > 0,
    itinerary: vm.itinerary.length > 0,
    highlights: vm.content.highlights.length > 0,
    description: Boolean(vm.content.descriptionHtml),
    includesExcludes: vm.content.inclusions.length > 0 || vm.content.exclusions.length > 0,
    meeting:
      vm.logistics.meetingPoints.length > 0 ||
      vm.logistics.pickupAreas.length > 0 ||
      Boolean(
        vm.logistics.pickupSummary ||
        vm.logistics.arrivalGuidance ||
        vm.logistics.pickupTimingNote ||
        vm.logistics.pickupConfirmationNote ||
        vm.logistics.dropoffDetails
      ),
    important: Object.values(vm.content.important).some((items) => items.length > 0),
    customerPhotos: vm.reviews.some((r) => r.photos.length > 0),
    reviews: vm.reviews.length > 0,
    similarTours: vm.similarTours.length > 0,
    guideOptions: vm.guideInfo.hasGuides && vm.guideInfo.supportedLangs.length > 0,
    audioGuide: vm.audioGuide.enabled,
    packageInclusions: vm.pricing.isGroupPackage,
    faqs: vm.policyFaqs.length > 0,
  };
}
