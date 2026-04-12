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
  if (booking.timeSlots.length > 0 && !booking.selectedTime) {
    return {
      valid: false,
      errorKey: 'select_time_first',
      errorFallback: 'Please select a time slot first.',
    };
  }
  if (booking.availableLanguages.length > 0 && !booking.selectedLang) {
    return {
      valid: false,
      errorKey: 'select_language_first',
      errorFallback: 'Please select a language first.',
    };
  }
  const missingRequired = vm.bookingQuestions.filter(
    (q) => q.required && !(booking.bookingAnswers[q.question] || '').trim()
  );
  if (missingRequired.length > 0) {
    return {
      valid: false,
      errorKey: 'complete_required_info',
      errorFallback: 'Please complete the required booking information.',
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
  const raw = vm._raw;
  return {
    tourId: vm.identity.id,
    title: vm.identity.title,
    image: vm.media.hero || '',
    price: raw?.price || vm.pricing.fromPrice,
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
    addons: booking.selectedAddons,
    bookingAnswers: booking.bookingAnswers,
  };
}
