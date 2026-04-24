import { parsePickupGeofence, type GeoPoint, type PickupGeofence } from '@/lib/geofence';

export type CheckoutOption =
  | {
      id?: string;
      label: string;
      pricingType?: string;
      price?: number;
      childPrice?: number | null;
      infantPrice?: number | null;
      discountPct?: number | null;
      cancellationHrs?: number | null;
      scheduleSummary?: string | null;
      capacitySummary?: string | null;
      logisticsSummary?: string | null;
      pickupEnabled?: boolean;
      meetingPoint?: string | null;
      languages?: string[];
      travelerTypePricing?: Array<Record<string, unknown>>;
      bookingQuestions?: Array<{ question: string; required?: boolean }>;
      pickupGeofence?: PickupGeofence | null;
    }
  | undefined;

type CheckoutOptionInput = Partial<Omit<Exclude<CheckoutOption, undefined>, 'pickupGeofence'>> & {
  id?: string;
  label?: string;
  pickupGeofence?: unknown;
};

export interface CheckoutCartItemInput {
  id?: string | number;
  cartId?: string | number;
  tourId?: string | number;
  title?: string;
  image?: string;
  slug?: string;
  price?: number;
  total?: number;
  date?: string | null;
  time?: string | null;
  language?: string | null;
  option?: CheckoutOptionInput | string | null;
  addons?: string[] | null;
  bookingAnswers?: Record<string, string> | null;
  packageDiscount?: number;
  pricingType?: string;
  hours?: number;
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
}

export interface CheckoutCartItem {
  id: string;
  cartId: string;
  tourId: string;
  title: string;
  image: string;
  slug?: string;
  price: number;
  total: number;
  date: string;
  time?: string;
  language?: string;
  option?: CheckoutOption;
  addons: string[];
  bookingAnswers: Record<string, string>;
  pricingType: string;
  hours: number;
  adultCount: number;
  childCount: number;
  infantCount: number;
}

export interface CheckoutContactInput {
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
}

export const PICKUP_HOTEL_NAME_QUESTION = 'Hotel Name';
export const PICKUP_HOTEL_ADDRESS_QUESTION = 'Hotel Address';
export const PICKUP_LATITUDE_ANSWER = '__pickupLatitude';
export const PICKUP_LONGITUDE_ANSWER = '__pickupLongitude';
export const PICKUP_SYSTEM_QUESTIONS = [
  PICKUP_HOTEL_NAME_QUESTION,
  PICKUP_HOTEL_ADDRESS_QUESTION,
] as const;

export function getPickupSystemQuestions(option?: CheckoutOption) {
  return option?.pickupEnabled ? [...PICKUP_SYSTEM_QUESTIONS] : [];
}

export function hasRequiredPickupBookingAnswers(
  answers: Record<string, string> | null | undefined
) {
  return PICKUP_SYSTEM_QUESTIONS.every((question) => answers?.[question]?.trim());
}

export function getPickupCoordinateAnswers(
  answers: Record<string, string> | null | undefined
): GeoPoint | null {
  const lat = Number(answers?.[PICKUP_LATITUDE_ANSWER]);
  const lng = Number(answers?.[PICKUP_LONGITUDE_ANSWER]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function normalizeCheckoutOption(option?: CheckoutCartItemInput['option']): CheckoutOption {
  if (!option) return undefined;
  if (typeof option === 'string') {
    const label = option.trim();
    return label ? { label } : undefined;
  }

  const label = option.label?.trim();
  if (!label) return undefined;

  const normalized: Exclude<CheckoutOption, undefined> = { label };
  const id = option.id?.trim();
  if (id) normalized.id = id;
  if (option.pricingType) normalized.pricingType = option.pricingType;
  if (Number.isFinite(option.price)) normalized.price = Number(option.price);
  if (option.childPrice === null) {
    normalized.childPrice = null;
  } else if (Number.isFinite(option.childPrice)) {
    normalized.childPrice = Number(option.childPrice);
  }
  if (option.infantPrice === null) {
    normalized.infantPrice = null;
  } else if (Number.isFinite(option.infantPrice)) {
    normalized.infantPrice = Number(option.infantPrice);
  }
  if (option.discountPct === null) {
    normalized.discountPct = null;
  } else if (Number.isFinite(option.discountPct)) {
    normalized.discountPct = Number(option.discountPct);
  }
  if (option.cancellationHrs !== undefined) normalized.cancellationHrs = option.cancellationHrs;
  if (option.scheduleSummary !== undefined) normalized.scheduleSummary = option.scheduleSummary;
  if (option.capacitySummary !== undefined) normalized.capacitySummary = option.capacitySummary;
  if (option.logisticsSummary !== undefined) normalized.logisticsSummary = option.logisticsSummary;
  if (option.pickupEnabled !== undefined) normalized.pickupEnabled = option.pickupEnabled;
  if (option.meetingPoint !== undefined) normalized.meetingPoint = option.meetingPoint;
  if (Array.isArray(option.languages)) normalized.languages = option.languages.filter(Boolean);
  if (Array.isArray(option.travelerTypePricing)) {
    normalized.travelerTypePricing = option.travelerTypePricing;
  }
  if (Array.isArray(option.bookingQuestions)) normalized.bookingQuestions = option.bookingQuestions;
  const pickupGeofence = parsePickupGeofence(option.pickupGeofence);
  if (pickupGeofence) normalized.pickupGeofence = pickupGeofence;
  return normalized;
}

export function normalizeCheckoutCartItem(
  item: CheckoutCartItemInput,
  fallbackId?: string
): CheckoutCartItem {
  const cartId = String(item.cartId ?? item.id ?? fallbackId ?? Date.now());
  const tourId = String(item.tourId ?? item.id ?? '');
  const adultCount = Math.max(0, Number(item.adultCount ?? 1) || 0);
  const childCount = Math.max(0, Number(item.childCount ?? 0) || 0);
  const infantCount = Math.max(0, Number(item.infantCount ?? 0) || 0);
  const option = normalizeCheckoutOption(item.option);
  const bookingAnswers = item.bookingAnswers ?? {};
  const pricingType =
    item.pricingType ?? option?.pricingType ?? bookingAnswers.__pricingType__ ?? 'PER_PERSON';
  const answerHours = Number(bookingAnswers.__hours__);
  const hours = Math.max(
    0,
    Number(item.hours ?? (Number.isFinite(answerHours) ? answerHours : 0)) || 0
  );
  const total =
    Number.isFinite(item.total) && typeof item.total === 'number'
      ? item.total
      : Number(item.price ?? 0);

  return {
    id: cartId,
    cartId,
    tourId,
    title: item.title ?? '',
    image: item.image ?? '',
    slug: item.slug,
    price: Number(item.price ?? total ?? 0),
    total: Number(total || 0),
    date: item.date ?? '',
    time: item.time ?? undefined,
    language: item.language ?? undefined,
    option,
    addons: Array.isArray(item.addons) ? item.addons.filter(Boolean) : [],
    bookingAnswers,
    pricingType,
    hours,
    adultCount,
    childCount,
    infantCount,
  };
}

export function getCheckoutItemGuestCount(item: {
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
}): number {
  return (item.adultCount ?? 0) + (item.childCount ?? 0) + (item.infantCount ?? 0);
}
