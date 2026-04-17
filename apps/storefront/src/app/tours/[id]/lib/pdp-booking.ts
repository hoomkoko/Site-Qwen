/* eslint-disable @typescript-eslint/no-explicit-any */
import type { TourPdpViewModel } from './pdp-view-model';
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

/**
 * Build the cart item payload from the current booking state.
 */
export function buildCartPayload(
  vm: TourPdpViewModel,
  booking: UseBookingSelectionResult
): Record<string, any> {
  return {
    tourId: vm.identity.id,
    title: vm.identity.title,
    image: vm.media.hero || '',
    price: vm.pricing.fromPrice,
    date: booking.bookDate,
    adultCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.adult,
    childCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.child,
    infantCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.infant,
    hours: vm.pricing.pricingType === 'PER_HOUR' ? booking.counts.hours : 0,
    pricingType: vm.pricing.pricingType || 'PER_PERSON',
    total: booking.totalPrice,
    time: booking.selectedTime || undefined,
    language: booking.selectedLang || undefined,
    option: booking.activeOption
      ? {
          id: booking.activeOption.id || undefined,
          label: booking.activeOption.title || String(booking.selectedOptionIdx + 1),
        }
      : undefined,
    addons: booking.selectedAddons?.length ? booking.selectedAddons : undefined,
    bookingAnswers: Object.keys(booking.bookingAnswers || {}).length
      ? booking.bookingAnswers
      : undefined,
  };
}
