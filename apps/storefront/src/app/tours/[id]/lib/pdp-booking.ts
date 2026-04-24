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
  const pricingType = option?.pricingType || vm.pricing.pricingType;

  if (pricingType === 'PER_HOUR') {
    const basePrice = option?.price || vm.pricing.basePrice || 0;
    const discount = option?.discountPct || (!option ? vm.pricing.basePriceDiscount : 0) || 0;
    return {
      totalPrice: counts.hours * Math.max(0, basePrice * (1 - discount / 100)) + addonsTotal,
      addonsTotal,
    };
  }

  if (isFixedUnitPricing(pricingType)) {
    const basePrice = option?.price || vm.pricing.basePrice || vm.pricing.adultPrice || 0;
    const discount = option?.discountPct || (!option ? vm.pricing.basePriceDiscount : 0) || 0;
    return {
      totalPrice: Math.max(0, basePrice * (1 - discount / 100)) + addonsTotal,
      addonsTotal,
    };
  }

  const adultPrice = option?.price || vm.pricing.adultPrice || 0;
  const adultDiscount = option?.discountPct || (!option ? vm.pricing.adultDiscount : 0) || 0;
  const childPrice = option?.childPrice || vm.pricing.childPrice || 0;
  const childDiscount = option?.discountPct || (!option ? vm.pricing.childDiscount : 0) || 0;
  const infantPrice = option?.infantPrice ?? vm.pricing.infantPrice ?? 0;
  const infantDiscount = option?.discountPct || (!option ? vm.pricing.infantDiscount : 0) || 0;

  return {
    totalPrice:
      counts.adult * Math.max(0, adultPrice * (1 - adultDiscount / 100)) +
      counts.child * Math.max(0, childPrice * (1 - childDiscount / 100)) +
      counts.infant * Math.max(0, infantPrice * (1 - infantDiscount / 100)) +
      addonsTotal,
    addonsTotal,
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

  return {
    tourId: vm.identity.id,
    title: vm.identity.title,
    image: vm.media.hero || '',
    price: activeOption?.price ?? vm.pricing.fromPrice,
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
