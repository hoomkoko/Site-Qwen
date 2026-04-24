import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TourOptionsSection } from './TourOptionsSection';
import type { BookingCounts } from '../hooks/useBookingSelection';
import type { TourOptionViewModel, TourPdpViewModel } from '../lib/pdp-view-model';

const counts: BookingCounts = { adult: 2, child: 0, infant: 0, hours: 1 };

const vm = {
  identity: {
    id: 'tour-1',
    title: 'Bosphorus Cruise',
  },
  summary: {
    durationLabel: '2 hours',
  },
  pricing: {
    pricingType: 'PER_PERSON',
    adultPrice: 100,
    childPrice: 50,
    infantPrice: 0,
    adultDiscount: 0,
    childDiscount: 0,
    infantDiscount: 0,
    basePrice: 100,
    basePriceDiscount: 0,
    fromPrice: 100,
  },
  addons: [],
} as unknown as TourPdpViewModel;

function makeOption(partial: Partial<TourOptionViewModel>): TourOptionViewModel {
  return {
    id: 'option-1',
    title: 'Morning cruise',
    description: null,
    price: 100,
    childPrice: 50,
    infantPrice: 0,
    originalPrice: null,
    discountPct: 0,
    pricingType: 'PER_PERSON',
    isPopular: false,
    isDefault: false,
    languages: ['English'],
    timeSlots: ['09:00'],
    availableDays: [],
    summaryBullets: [],
    availabilityNote: null,
    cancellationHrs: null,
    reserveNowPay: true,
    meetingPoint: null,
    meetingOverride: null,
    sortOrder: 0,
    status: 'active',
    travelerTypePricing: [],
    pricingTiers: [],
    pricingDateBlocks: [],
    scheduleRules: null,
    capacityRules: null,
    policyOverrides: null,
    optionContent: null,
    pickupEnabled: false,
    pickupGeofence: null,
    pickupAreas: [],
    meetingAddresses: [],
    logisticsMode: null,
    logisticsSummary: null,
    scheduleSummary: null,
    availableFrom: null,
    availableUntil: null,
    blackoutDates: [],
    capacitySummary: null,
    cutoffLabel: null,
    addons: [],
    bookingQuestions: [],
    policySummary: {
      cancellation: null,
      weather: null,
      child: null,
      lateArrival: null,
      reschedule: null,
    },
    accessibilityLabel: null,
    guideMaterials: [],
    skipTheLineLabel: null,
    ...partial,
  };
}

describe('TourOptionsSection', () => {
  it('keeps option card start dates canonical while selected-date availability changes', () => {
    const options = [
      makeOption({
        id: 'morning',
        title: 'Morning cruise',
        availableFrom: '2026-05-01',
      }),
      makeOption({
        id: 'sunset',
        title: 'Sunset cruise',
        availableFrom: '2026-05-02',
      }),
    ];

    const html = renderToStaticMarkup(
      <TourOptionsSection
        vm={{ ...vm, options } as TourPdpViewModel}
        options={options}
        counts={counts}
        selectedTime="09:00"
        selectedLanguage="English"
        formatPrice={(value) => `$${value}`}
        availabilityChecked
        optionAvailability={{
          morning: { status: 'blocked', availableSlots: 0, note: 'Not available for this date.' },
          sunset: { status: 'available', availableSlots: 8, note: null },
        }}
        selectedOptionId="sunset"
        selectedDate="2026-04-30"
        onSelectOption={vi.fn()}
        onSelectTime={vi.fn()}
        onAddToCart={vi.fn()}
        onBookNow={vi.fn()}
      />
    );

    const firstCard = html.slice(html.indexOf('Morning cruise'), html.indexOf('Sunset cruise'));
    const secondCard = html.slice(html.indexOf('Sunset cruise'));

    expect(html).toContain('Thursday, April 30, 2026');
    expect(firstCard).toContain('Starts Friday, May 1, 2026');
    expect(secondCard).toContain('Starts Saturday, May 2, 2026');
    expect(firstCard).not.toContain('Thursday, April 30, 2026');
    expect(secondCard).not.toContain('Thursday, April 30, 2026');
    expect(html).toContain('data-availability="blocked"');
    expect(html).toContain('data-availability="available"');
  });

  it('uses the first bookable configured date when the recurrence start is skipped', () => {
    const options = [
      makeOption({
        id: 'saturday-run',
        title: 'Saturday cruise',
        availableFrom: '2026-05-01',
        availableDays: [6],
        blackoutDates: [{ startDate: '2026-05-02', endDate: '2026-05-02' }],
      }),
    ];

    const html = renderToStaticMarkup(
      <TourOptionsSection
        vm={{ ...vm, options } as TourPdpViewModel}
        options={options}
        counts={counts}
        selectedTime="09:00"
        selectedLanguage="English"
        formatPrice={(value) => `$${value}`}
        availabilityChecked
        optionAvailability={{
          'saturday-run': { status: 'available', availableSlots: 8, note: null },
        }}
        selectedOptionId="saturday-run"
        selectedDate="2026-05-01"
        onSelectOption={vi.fn()}
        onSelectTime={vi.fn()}
        onAddToCart={vi.fn()}
        onBookNow={vi.fn()}
      />
    );

    expect(html).toContain('Starts Saturday, May 9, 2026');
  });
});
