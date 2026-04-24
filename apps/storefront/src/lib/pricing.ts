/**
 * Centralized pricing calculation for bookings and payments.
 * Single source of truth used by checkout UI, /api/bookings, and /api/payments/initialize.
 */

interface TourPricing {
  price: number;
  pricingType: string | null;
  adultPrice: number | null;
  adultDiscount?: number | null;
  childPrice: number | null;
  childDiscount?: number | null;
  infantPrice?: number | null;
  infantDiscount?: number | null;
  basePriceDiscount?: number | null;
}

interface CheckoutPricingOption {
  price?: number | null;
  childPrice?: number | null;
  infantPrice?: number | null;
  discountPct?: number | null;
  pricingType?: string | null;
}

interface CheckoutPricingItem {
  adultCount?: number | null;
  childCount?: number | null;
  infantCount?: number | null;
  hours?: number | null;
  pricingType?: string | null;
  option?: CheckoutPricingOption | null;
  bookingAnswers?: Record<string, string> | null;
}

export const BOOKING_TAX_RATE = 0.08;

export interface PromoCalculationInput {
  discountType?: string | null;
  discountValue: number;
}

export interface CheckoutQuote {
  subtotal: number;
  promoDiscount: number;
  tax: number;
  total: number;
}

export function calculateBookingPrice(
  tour: TourPricing,
  adultCount: number,
  childCount: number
): number {
  if (tour.pricingType === 'PER_PERSON') {
    const adultUnitPrice = tour.adultPrice ?? tour.price;
    const childUnitPrice = tour.childPrice ?? tour.price * 0.5;
    return adultUnitPrice * adultCount + childUnitPrice * childCount;
  }
  return tour.price;
}

export function applyBookingDiscount(
  price: number,
  discountPct: number | null | undefined
): number {
  const safeDiscount = Math.max(0, Math.min(100, discountPct ?? 0));
  return roundCurrency(Math.max(0, price * (1 - safeDiscount / 100)));
}

export function calculateCheckoutItemSubtotal(
  tour: TourPricing,
  item: CheckoutPricingItem
): number {
  const pricingType =
    item.option?.pricingType ??
    item.pricingType ??
    item.bookingAnswers?.__pricingType__ ??
    tour.pricingType ??
    'PER_PERSON';
  const adultCount = Math.max(0, item.adultCount ?? 1);
  const childCount = Math.max(0, item.childCount ?? 0);
  const infantCount = Math.max(0, item.infantCount ?? 0);
  const answerHours = Number(item.bookingAnswers?.__hours__);
  const hours = Math.max(1, item.hours ?? (Number.isFinite(answerHours) ? answerHours : 1));
  const optionDiscount = item.option?.discountPct;

  const unitBasePrice = item.option?.price ?? tour.price ?? tour.adultPrice ?? 0;
  const adultBasePrice = item.option?.price ?? tour.adultPrice ?? tour.price ?? 0;
  const childBasePrice = item.option?.childPrice ?? tour.childPrice ?? tour.price * 0.5;
  const infantBasePrice = item.option?.infantPrice ?? tour.infantPrice ?? 0;

  if (isFixedUnitPricing(pricingType)) {
    return applyBookingDiscount(unitBasePrice, optionDiscount ?? tour.basePriceDiscount);
  }

  if (pricingType === 'PER_HOUR') {
    return roundCurrency(
      hours * applyBookingDiscount(unitBasePrice, optionDiscount ?? tour.basePriceDiscount)
    );
  }

  const adultUnitPrice = applyBookingDiscount(adultBasePrice, optionDiscount ?? tour.adultDiscount);
  const childUnitPrice = applyBookingDiscount(childBasePrice, optionDiscount ?? tour.childDiscount);
  const infantUnitPrice = applyBookingDiscount(
    infantBasePrice,
    optionDiscount ?? tour.infantDiscount
  );

  return roundCurrency(
    adultCount * adultUnitPrice + childCount * childUnitPrice + infantCount * infantUnitPrice
  );
}

function isFixedUnitPricing(pricingType: string | null | undefined) {
  return (
    pricingType === 'PER_GROUP' ||
    pricingType === 'PER_VEHICLE' ||
    pricingType === 'PER_BOAT' ||
    pricingType === 'PER_TABLE' ||
    pricingType === 'PER_PACKAGE'
  );
}

export function calculatePromoDiscount(
  subtotal: number,
  promo?: PromoCalculationInput | null
): number {
  if (!promo || subtotal <= 0) return 0;

  const type = String(promo.discountType ?? '').toUpperCase();
  if (type === 'PERCENTAGE' || type === 'PERCENT') {
    return roundCurrency((subtotal * promo.discountValue) / 100);
  }

  return roundCurrency(Math.min(subtotal, promo.discountValue));
}

export function calculateCheckoutQuote(
  subtotal: number,
  promo?: PromoCalculationInput | null
): CheckoutQuote {
  const safeSubtotal = roundCurrency(Math.max(0, subtotal));
  const promoDiscount = roundCurrency(
    Math.min(safeSubtotal, calculatePromoDiscount(safeSubtotal, promo))
  );
  const taxableSubtotal = roundCurrency(Math.max(0, safeSubtotal - promoDiscount));
  const tax = roundCurrency(taxableSubtotal * BOOKING_TAX_RATE);
  const total = roundCurrency(taxableSubtotal + tax);

  return {
    subtotal: safeSubtotal,
    promoDiscount,
    tax,
    total,
  };
}

export function allocateQuoteAcrossItems(
  lineSubtotals: number[],
  quote: CheckoutQuote
): Array<{ subtotal: number; promoDiscount: number; tax: number; total: number }> {
  const safeSubtotals = lineSubtotals.map((value) => roundCurrency(Math.max(0, value)));
  const subtotalAllocations = allocateByWeight(safeSubtotals, quote.subtotal);
  const discountAllocations = allocateByWeight(safeSubtotals, quote.promoDiscount);
  const taxableAllocations = subtotalAllocations.map((lineSubtotal, index) =>
    roundCurrency(Math.max(0, lineSubtotal - discountAllocations[index]))
  );
  const taxAllocations = allocateByWeight(taxableAllocations, quote.tax);
  const totalAllocations = taxableAllocations.map((taxableSubtotal, index) =>
    roundCurrency(taxableSubtotal + taxAllocations[index])
  );

  return subtotalAllocations.map((lineSubtotal, index) => ({
    subtotal: lineSubtotal,
    promoDiscount: discountAllocations[index],
    tax: taxAllocations[index],
    total: totalAllocations[index],
  }));
}

function allocateByWeight(values: number[], target: number): number[] {
  if (values.length === 0) return [];

  const totalWeight = values.reduce((sum, value) => sum + value, 0);
  if (totalWeight <= 0) {
    const zeros = new Array(values.length).fill(0);
    if (target > 0) zeros[0] = roundCurrency(target);
    return zeros;
  }

  const raw = values.map((value) => (value / totalWeight) * target);
  const floored = raw.map((value) => Math.floor(value * 100) / 100);
  let remainder = Math.round((target - floored.reduce((sum, value) => sum + value, 0)) * 100);

  const withFractions = raw
    .map((value, index) => ({
      index,
      fraction: value - floored[index],
    }))
    .sort((a, b) => b.fraction - a.fraction);

  for (let i = 0; i < withFractions.length && remainder > 0; i += 1) {
    floored[withFractions[i].index] += 0.01;
    remainder -= 1;
  }

  return floored.map(roundCurrency);
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
