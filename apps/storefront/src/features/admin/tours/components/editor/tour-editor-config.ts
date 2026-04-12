export interface ProductState {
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
  verticalVideo?: string;
  customTag?: string;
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

export function serializeProductSnapshot(product: ProductState) {
  return JSON.stringify(product);
}

export const defaultState = (): ProductState => ({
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

export const categories = [
  { value: 'yacht', label: 'Yacht Cruise' },
  { value: 'city', label: 'City Tour' },
  { value: 'cultural', label: 'Cultural Experience' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'food', label: 'Food & Drink' },
  { value: 'private', label: 'Private Tour' },
];

export const sectionLabels: Record<string, string> = {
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
