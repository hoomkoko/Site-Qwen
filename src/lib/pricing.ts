/**
 * Centralized pricing calculation for bookings and payments.
 * Single source of truth — used by /api/bookings and /api/payments/initialize.
 */

interface TourPricing {
  price: number;
  pricingType: string | null;
  adultPrice: number | null;
  childPrice: number | null;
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
