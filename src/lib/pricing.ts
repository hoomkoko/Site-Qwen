/**
 * Centralized pricing calculation for bookings and payments.
 * Single source of truth used by checkout UI, /api/bookings, and /api/payments/initialize.
 */

interface TourPricing {
  price: number;
  pricingType: string | null;
  adultPrice: number | null;
  childPrice: number | null;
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
  if (tour.pricingType === "PER_PERSON") {
    const adultUnitPrice = tour.adultPrice ?? tour.price;
    const childUnitPrice = tour.childPrice ?? tour.price * 0.5;
    return adultUnitPrice * adultCount + childUnitPrice * childCount;
  }
  return tour.price;
}

export function calculatePromoDiscount(
  subtotal: number,
  promo?: PromoCalculationInput | null
): number {
  if (!promo || subtotal <= 0) return 0;

  const type = String(promo.discountType ?? "").toUpperCase();
  if (type === "PERCENTAGE" || type === "PERCENT") {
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
