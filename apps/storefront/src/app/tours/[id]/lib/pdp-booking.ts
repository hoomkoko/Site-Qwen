/* eslint-disable @typescript-eslint/no-explicit-any */
import type { PdpAddon, TourOptionViewModel, TourPdpViewModel } from './pdp-view-model';
import type { UseBookingSelectionResult } from '../hooks/useBookingSelection';

/**
 * Validation result for booking submission.
 */
export interface BookingValidation {
  valid: boolean;
  errorKey?: string;
  errorFallback?: string;
}

/**
 * Validate booking state before cart submission.
 */
export function validateBooking(
  vm: TourPdpViewModel,
  booking: UseBookingSelectionResult
): BookingValidation {
  if (booking.availableLanguages.length > 0 && !booking.selectedLang) {
    return {
      valid: false,
      errorKey: 'select_language_first',
      errorFallback: 'Please select a language first.',
    };
  }
  return { valid: true };
}

export function resolveBookingAddons(
  vm: TourPdpViewModel,
  option: TourOptionViewModel | null
): PdpAddon[] {
  if (option) return option.addons;
  return vm.addons;
}

function isFixedUnitPricing(pricingType: string) {
  return (
    pricingType === 'PER_GROUP' ||
    pricingType === 'PER_VEHICLE' ||
    pricingType === 'PER_BOAT' ||
    pricingType === 'PER_TABLE' ||
    pricingType === 'PER_PACKAGE'
  );
}

function roundPrice(value: number) {
  return Math.round(value * 100) / 100;
}

export function getPdpPricingUnitLabel(pricingType: string) {
  const normalized = pricingType.toUpperCase();
  if (normalized === 'PER_GROUP') return '/ group';
  if (normalized === 'PER_VEHICLE') return '/ vehicle';
  if (normalized === 'PER_BOAT') return '/ boat';
  if (normalized === 'PER_TABLE') return '/ table';
  if (normalized === 'PER_PACKAGE') return '/ package';
  if (normalized === 'PER_HOUR') return '/ hour';
  return '/ person';
}

export function applyPdpDiscount(price: number, discountPct: number | null | undefined) {
  const safePrice = Number.isFinite(price) ? price : 0;
  const safeDiscount = Math.max(0, Math.min(100, discountPct ?? 0));
  return roundPrice(Math.max(0, safePrice * (1 - safeDiscount / 100)));
}

export function resolvePdpOptionPricing(vm: TourPdpViewModel, option: TourOptionViewModel | null) {
  const pricingType = option?.pricingType || vm.pricing.pricingType;
  const isFixedUnit = isFixedUnitPricing(pricingType);
  const isHourly = pricingType === 'PER_HOUR';
  const unitDiscountPct = option?.discountPct ?? vm.pricing.basePriceDiscount ?? 0;
  const personDiscountPct = option?.discountPct ?? vm.pricing.adultDiscount ?? 0;
  const unitBasePrice =
    option?.price ?? vm.pricing.basePrice ?? vm.pricing.adultPrice ?? vm.pricing.fromPrice ?? 0;
  const adultBasePrice = option?.price ?? vm.pricing.adultPrice ?? vm.pricing.fromPrice ?? 0;
  const childBasePrice = option?.childPrice ?? vm.pricing.childPrice ?? 0;
  const infantBasePrice = option?.infantPrice ?? vm.pricing.infantPrice ?? 0;
  const primaryBasePrice = isFixedUnit || isHourly ? unitBasePrice : adultBasePrice;
  const primaryDiscountPct = isFixedUnit || isHourly ? unitDiscountPct : personDiscountPct;

  return {
    pricingType,
    isFixedUnit,
    isHourly,
    unitBasePrice,
    unitPrice: applyPdpDiscount(unitBasePrice, unitDiscountPct),
    unitDiscountPct,
    adultBasePrice,
    adultPrice: applyPdpDiscount(adultBasePrice, personDiscountPct),
    adultDiscountPct: personDiscountPct,
    childBasePrice,
    childPrice: applyPdpDiscount(childBasePrice, option?.discountPct ?? vm.pricing.childDiscount),
    childDiscountPct: option?.discountPct ?? vm.pricing.childDiscount ?? 0,
    infantBasePrice,
    infantPrice: applyPdpDiscount(
      infantBasePrice,
      option?.discountPct ?? vm.pricing.infantDiscount
    ),
    infantDiscountPct: option?.discountPct ?? vm.pricing.infantDiscount ?? 0,
    primaryBasePrice,
    primaryPrice: applyPdpDiscount(primaryBasePrice, primaryDiscountPct),
    primaryDiscountPct,
  };
}

export function calculatePdpBookingTotal(params: {
  vm: TourPdpViewModel;
  option: TourOptionViewModel | null;
  counts: UseBookingSelectionResult['counts'];
  selectedAddons: string[];
}) {
  const { vm, option, counts, selectedAddons } = params;
  const optionAddons = resolveBookingAddons(vm, option);
  const addonsTotal = optionAddons.reduce((sum, addon) => {
    if (!selectedAddons.includes(addon.id)) return sum;
    return sum + (addon.perPerson ? addon.price * counts.adult : addon.price);
  }, 0);
  const pricing = resolvePdpOptionPricing(vm, option);

  if (pricing.isHourly) {
    return {
      totalPrice: roundPrice(counts.hours * pricing.unitPrice + addonsTotal),
      addonsTotal,
    };
  }

  if (pricing.isFixedUnit) {
    return {
      totalPrice: roundPrice(pricing.unitPrice + addonsTotal),
      addonsTotal,
    };
  }

  return {
    totalPrice: roundPrice(
      counts.adult * pricing.adultPrice +
        counts.child * pricing.childPrice +
        counts.infant * pricing.infantPrice +
        addonsTotal
    ),
    addonsTotal,
  };
}

export interface PdpBookingBreakdownRow {
  id: string;
  label: string;
  amount: number;
  muted?: boolean;
}

export function buildPdpBookingBreakdown(params: {
  vm: TourPdpViewModel;
  option: TourOptionViewModel | null;
  counts: UseBookingSelectionResult['counts'];
  selectedAddons: string[];
}): {
  rows: PdpBookingBreakdownRow[];
  addonsTotal: number;
  totalPrice: number;
  pricing: ReturnType<typeof resolvePdpOptionPricing>;
} {
  const { vm, option, counts, selectedAddons } = params;
  const pricing = resolvePdpOptionPricing(vm, option);
  const rows: PdpBookingBreakdownRow[] = [];

  if (pricing.isFixedUnit) {
    rows.push({
      id: 'unit',
      label: option?.title || vm.identity.title,
      amount: pricing.unitPrice,
    });
  } else if (pricing.isHourly) {
    rows.push({
      id: 'hours',
      label: `${counts.hours} hour${counts.hours === 1 ? '' : 's'}`,
      amount: counts.hours * pricing.unitPrice,
    });
  } else {
    if (counts.adult > 0) {
      rows.push({
        id: 'adult',
        label: `${counts.adult} Adult${counts.adult === 1 ? '' : 's'}`,
        amount: counts.adult * pricing.adultPrice,
      });
    }
    if (counts.child > 0) {
      rows.push({
        id: 'child',
        label: `${counts.child} Child${counts.child === 1 ? '' : 'ren'}`,
        amount: counts.child * pricing.childPrice,
        muted: pricing.childPrice === 0,
      });
    }
    if (counts.infant > 0) {
      rows.push({
        id: 'infant',
        label: `${counts.infant} Infant${counts.infant === 1 ? '' : 's'}`,
        amount: counts.infant * pricing.infantPrice,
        muted: pricing.infantPrice === 0,
      });
    }
  }

  const optionAddons = resolveBookingAddons(vm, option);
  const addonRows = optionAddons
    .filter((addon) => selectedAddons.includes(addon.id))
    .map((addon) => ({
      id: `addon-${addon.id}`,
      label: addon.perPerson ? `${addon.label} x ${counts.adult}` : addon.label,
      amount: addon.perPerson ? addon.price * counts.adult : addon.price,
    }));
  rows.push(...addonRows);

  const { totalPrice, addonsTotal } = calculatePdpBookingTotal(params);

  return {
    rows,
    addonsTotal,
    totalPrice,
    pricing,
  };
}

/**
 * Build the cart item payload from the current booking state.
 */
export function buildCartPayload(
  vm: TourPdpViewModel,
  booking: UseBookingSelectionResult
): Record<string, any> {
  const pricingType = booking.activeOption?.pricingType || vm.pricing.pricingType || 'PER_PERSON';
  const activeOption = booking.activeOption;
  const pricing = resolvePdpOptionPricing(vm, activeOption);

  return {
    tourId: vm.identity.id,
    title: vm.identity.title,
    image: vm.media.hero || '',
    price: pricing.primaryPrice,
    date: booking.bookDate,
    adultCount: pricingType === 'PER_HOUR' ? 0 : booking.counts.adult,
    childCount: pricingType === 'PER_HOUR' ? 0 : booking.counts.child,
    infantCount: pricingType === 'PER_HOUR' ? 0 : booking.counts.infant,
    hours: pricingType === 'PER_HOUR' ? booking.counts.hours : 0,
    pricingType,
    total: booking.totalPrice,
    time: booking.selectedTime || undefined,
    language: booking.selectedLang || undefined,
    option: activeOption
      ? {
          id: activeOption.id || undefined,
          label: activeOption.title || String(booking.selectedOptionIdx + 1),
          pricingType,
          price: activeOption.price,
          childPrice: activeOption.childPrice,
          infantPrice: activeOption.infantPrice,
          discountPct: activeOption.discountPct,
          cancellationHrs: activeOption.cancellationHrs,
          scheduleSummary: activeOption.scheduleSummary,
          capacitySummary: activeOption.capacitySummary,
          logisticsSummary: activeOption.logisticsSummary,
          pickupEnabled: activeOption.pickupEnabled,
          pickupGeofence: activeOption.pickupGeofence,
          meetingPoint: activeOption.meetingPoint,
          languages: activeOption.languages,
          travelerTypePricing: activeOption.travelerTypePricing,
          bookingQuestions: activeOption.bookingQuestions,
        }
      : undefined,
    addons: booking.selectedAddons?.length ? booking.selectedAddons : undefined,
    bookingAnswers: Object.keys(booking.bookingAnswers || {}).length
      ? booking.bookingAnswers
      : undefined,
  };
}
