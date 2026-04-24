import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TourBookingSidebar } from './TourBookingSidebar';
import type { UseBookingSelectionResult } from '../hooks/useBookingSelection';
import type { TourOptionViewModel, TourPdpViewModel } from '../lib/pdp-view-model';

const option = {
  id: 'option-1',
  title: 'Morning cruise',
  description: null,
  price: 120,
  childPrice: 80,
  infantPrice: 0,
  originalPrice: null,
  discountPct: 0,
  pricingType: 'PER_PERSON',
  isPopular: false,
  isDefault: true,
  languages: ['English'],
  timeSlots: ['09:00'],
  availableDays: [],
  summaryBullets: [],
  availabilityNote: null,
  cancellationHrs: 24,
  reserveNowPay: true,
  sortOrder: 0,
  status: 'ACTIVE',
  addons: [],
  blackoutDates: [],
  availableFrom: null,
  availableUntil: null,
} as unknown as TourOptionViewModel;

function makeVm() {
  return {
    identity: {
      id: 'tour-1',
      title: 'Bosphorus Cruise',
    },
    pricing: {
      fromPrice: 120,
      originalFromPrice: null,
      otaPrice: null,
      discountPct: 0,
      pricingType: 'PER_PERSON',
      isGroupPackage: false,
      customTag: null,
      adultPrice: 120,
      childPrice: 80,
      infantPrice: 0,
      basePrice: 120,
      adultDiscount: 0,
      childDiscount: 0,
      infantDiscount: 0,
      basePriceDiscount: 0,
    },
    summary: {
      cancellationLabel: 'Free cancellation until 24h before start',
      reserveNowPayLater: true,
    },
    options: [option],
    addons: [],
  } as unknown as TourPdpViewModel;
}

function makeBooking() {
  return {
    counts: { adult: 2, child: 0, infant: 0, hours: 1 },
    updateCount: vi.fn(),
    bookDate: '2026-05-10',
    setBookDate: vi.fn(),
    selectedOptionIdx: 0,
    setSelectedOptionIdx: vi.fn(),
    activeOption: option,
    availabilityChecked: false,
    setAvailabilityChecked: vi.fn(),
    selectedTime: '09:00',
    setSelectedTime: vi.fn(),
    selectedLang: 'English',
    setSelectedLang: vi.fn(),
    selectedAddons: [],
    setSelectedAddons: vi.fn(),
    bookingAnswers: {},
    setBookingAnswers: vi.fn(),
    timeSlots: ['09:00'],
    availableLanguages: ['English'],
    dateMin: '2026-05-01',
    dateMax: null,
    dateAvailableDays: [],
    dateBlackouts: [],
    totalPrice: 240,
    addonsTotal: 0,
    guestsOpen: false,
    dateOpen: false,
    langOpen: false,
    guestsPos: {},
    datePos: {},
    langPos: {},
    guestsPillRef: React.createRef<HTMLButtonElement>(),
    datePillRef: React.createRef<HTMLButtonElement>(),
    langPillRef: React.createRef<HTMLButtonElement>(),
    setGuestsOpen: vi.fn(),
    setDateOpen: vi.fn(),
    setLangOpen: vi.fn(),
    setGuestsPos: vi.fn(),
    setDatePos: vi.fn(),
    setLangPos: vi.fn(),
    closeAllDropdowns: vi.fn(),
  } as unknown as UseBookingSelectionResult;
}

describe('TourBookingSidebar', () => {
  it('renders the policy card below the availability card', () => {
    const html = renderToStaticMarkup(
      <TourBookingSidebar
        vm={makeVm()}
        booking={makeBooking()}
        formatPrice={(value) => `$${value}`}
        availabilityChecked={false}
        onAvailabilityCheck={vi.fn()}
        onResetAvailability={vi.fn()}
        uiText={(_, fallback) => fallback}
      />
    );

    expect(html.indexOf('data-booking-card')).toBeLessThan(
      html.indexOf('data-booking-policy-card')
    );
    expect(html).toContain('Free cancellation');
    expect(html).toContain('Cancel up to 24 hours in advance for a full refund');
    expect(html).toContain('Reserve now &amp; pay later');
    expect(html).toContain(
      'Keep your travel plans flexible - book your spot and pay nothing today'
    );
    expect(html).toContain('href="#faqs"');
  });
});
