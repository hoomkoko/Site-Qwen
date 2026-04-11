import { prisma } from '@/lib/prisma';

export interface DynamicPriceResult {
  basePrice: number;
  finalPrice: number;
  appliedRule: string | null;
  discount: number; // negative = surcharge (e.g. +20), positive = discount (e.g. -15)
}

/**
 * Calculate the dynamic price for a tour on a given date with a given group size.
 * Applies the highest-priority matching PricingRule.
 */
export async function calculateDynamicPrice(
  tourId: string,
  date: Date,
  groupSize: number
): Promise<DynamicPriceResult> {
  const tour = await prisma.tour.findUnique({
    where: { id: tourId },
    select: { price: true },
  });

  if (!tour) throw new Error(`Tour not found: ${tourId}`);

  const basePrice = tour.price;
  const now = new Date();
  const daysUntilTour = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Fetch all active rules for this tour (tour-specific + global)
  const rules = await prisma.pricingRule.findMany({
    where: {
      isActive: true,
      OR: [{ tourId }, { tourId: null }],
    },
    orderBy: { priority: 'desc' },
  });

  // Get current occupancy for this date if needed
  const availability = await prisma.tourAvailability.findFirst({
    where: { tourId, date: { equals: date } },
    select: { totalSlots: true, bookedSlots: true },
  });

  const occupancyRate =
    availability && availability.totalSlots > 0
      ? availability.bookedSlots / availability.totalSlots
      : 0;

  for (const rule of rules) {
    let matches = true;

    if (rule.startDate && date < rule.startDate) matches = false;
    if (rule.endDate && date > rule.endDate) matches = false;
    if (
      rule.minDaysBefore !== null &&
      rule.minDaysBefore !== undefined &&
      daysUntilTour < rule.minDaysBefore
    )
      matches = false;
    if (
      rule.maxDaysBefore !== null &&
      rule.maxDaysBefore !== undefined &&
      daysUntilTour > rule.maxDaysBefore
    )
      matches = false;
    if (
      rule.minOccupancy !== null &&
      rule.minOccupancy !== undefined &&
      occupancyRate < rule.minOccupancy
    )
      matches = false;
    if (
      rule.minGroupSize !== null &&
      rule.minGroupSize !== undefined &&
      groupSize < rule.minGroupSize
    )
      matches = false;
    if (
      rule.maxGroupSize !== null &&
      rule.maxGroupSize !== undefined &&
      groupSize > rule.maxGroupSize
    )
      matches = false;

    if (matches) {
      const finalPrice = Math.round(basePrice * rule.multiplier * 100) / 100;
      const discount = Math.round((basePrice - finalPrice) * 100) / 100;
      return {
        basePrice,
        finalPrice,
        appliedRule: rule.name,
        discount,
      };
    }
  }

  return { basePrice, finalPrice: basePrice, appliedRule: null, discount: 0 };
}
