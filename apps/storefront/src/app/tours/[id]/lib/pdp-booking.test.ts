import { describe, expect, it } from 'vitest';

import {
  buildPdpOptionPriceDisplay,
  buildPdpBookingBreakdown,
  calculatePdpBookingTotal,
  getPdpPricingUnitLabel,
  resolvePdpLowestOptionOffer,
  resolvePdpOptionPricing,
} from './pdp-booking';
import type { TourOptionViewModel, TourPdpViewModel } from './pdp-view-model';

const vm = {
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
  },
  addons: [],
} as unknown as TourPdpViewModel;

describe('PDP booking pricing', () => {
  it('uses option traveler prices and discounts for per-person totals', () => {
    const option = {
      price: 120,
      childPrice: 60,
      infantPrice: 0,
      discountPct: 10,
      pricingType: 'PER_PERSON',
      addons: [{ id: 'lunch', label: 'Lunch', price: 20, perPerson: true }],
    } as unknown as TourOptionViewModel;

    const total = calculatePdpBookingTotal({
      vm,
      option,
      counts: { adult: 2, child: 1, infant: 1, hours: 1 },
      selectedAddons: ['lunch'],
    });

    expect(total).toEqual({ totalPrice: 310, addonsTotal: 40 });
  });

  it('treats package-style pricing as one fixed unit instead of multiplying by guests', () => {
    const option = {
      price: 300,
      childPrice: null,
      infantPrice: null,
      discountPct: 0,
      pricingType: 'PER_PACKAGE',
      addons: [{ id: 'photo', label: 'Photo package', price: 25, perPerson: false }],
    } as unknown as TourOptionViewModel;

    const total = calculatePdpBookingTotal({
      vm,
      option,
      counts: { adult: 4, child: 2, infant: 0, hours: 1 },
      selectedAddons: ['photo'],
    });

    expect(total).toEqual({ totalPrice: 325, addonsTotal: 25 });
  });

  it('keeps explicit free child pricing instead of falling back to the tour child price', () => {
    const option = {
      price: 100,
      childPrice: 0,
      infantPrice: 0,
      discountPct: 0,
      pricingType: 'PER_PERSON',
      addons: [],
    } as unknown as TourOptionViewModel;

    const total = calculatePdpBookingTotal({
      vm,
      option,
      counts: { adult: 1, child: 2, infant: 0, hours: 1 },
      selectedAddons: [],
    });

    expect(total).toEqual({ totalPrice: 100, addonsTotal: 0 });
  });

  it('resolves the same discounted option price used by PDP cards and totals', () => {
    const option = {
      price: 200,
      childPrice: 80,
      infantPrice: 0,
      discountPct: 25,
      pricingType: 'PER_PERSON',
      addons: [],
    } as unknown as TourOptionViewModel;

    const pricing = resolvePdpOptionPricing(vm, option);

    expect(pricing).toMatchObject({
      primaryBasePrice: 200,
      primaryPrice: 150,
      adultPrice: 150,
      childPrice: 60,
      infantPrice: 0,
    });
  });

  it('builds deterministic display rows from the same calculator inputs', () => {
    const option = {
      title: 'Sunset option',
      price: 120,
      childPrice: 0,
      infantPrice: 0,
      discountPct: 0,
      pricingType: 'PER_PERSON',
      addons: [{ id: 'lunch', label: 'Lunch', price: 20, perPerson: true }],
    } as unknown as TourOptionViewModel;

    const breakdown = buildPdpBookingBreakdown({
      vm,
      option,
      counts: { adult: 2, child: 1, infant: 1, hours: 1 },
      selectedAddons: ['lunch'],
    });

    expect(breakdown.rows).toEqual([
      { id: 'adult', label: '2 Adults', amount: 240 },
      { id: 'child', label: '1 Child', amount: 0, muted: true },
      { id: 'infant', label: '1 Infant', amount: 0, muted: true },
      { id: 'addon-lunch', label: 'Lunch x 2', amount: 40 },
    ]);
    expect(breakdown.totalPrice).toBe(280);
    expect(breakdown.addonsTotal).toBe(40);
  });

  it('uses a single unit label helper for option cards and booking summary', () => {
    expect(getPdpPricingUnitLabel('PER_PERSON')).toBe('/ person');
    expect(getPdpPricingUnitLabel('PER_PACKAGE')).toBe('/ package');
    expect(getPdpPricingUnitLabel('PER_HOUR')).toBe('/ hour');
  });

  it('builds option card prices from the current traveler mix', () => {
    const option = {
      price: 120,
      childPrice: 60,
      infantPrice: 0,
      discountPct: 10,
      pricingType: 'PER_PERSON',
      addons: [],
      blackoutDates: [],
      availableDays: [],
    } as unknown as TourOptionViewModel;

    const display = buildPdpOptionPriceDisplay({
      vm,
      option,
      counts: { adult: 2, child: 1, infant: 1, hours: 1 },
    });

    expect(display.totalPrice).toBe(270);
    expect(display.baseTotalPrice).toBe(300);
    expect(display.hasDiscount).toBe(true);
  });

  it('resolves the lowest available from-price offer for the active date and guests', () => {
    const options = [
      {
        id: 'blocked-cheap',
        title: 'Blocked cheap',
        price: 50,
        childPrice: 25,
        infantPrice: 0,
        discountPct: 0,
        pricingType: 'PER_PERSON',
        languages: ['English'],
        availableDays: [],
        availableFrom: null,
        availableUntil: null,
        blackoutDates: [],
        sortOrder: 1,
        addons: [],
      },
      {
        id: 'available-mid',
        title: 'Available mid',
        price: 90,
        childPrice: 30,
        infantPrice: 0,
        discountPct: 0,
        pricingType: 'PER_PERSON',
        languages: ['English'],
        availableDays: [],
        availableFrom: null,
        availableUntil: null,
        blackoutDates: [],
        sortOrder: 2,
        addons: [],
      },
      {
        id: 'available-expensive',
        title: 'Available expensive',
        price: 120,
        childPrice: 60,
        infantPrice: 0,
        discountPct: 0,
        pricingType: 'PER_PERSON',
        languages: ['Spanish'],
        availableDays: [],
        availableFrom: null,
        availableUntil: null,
        blackoutDates: [],
        sortOrder: 3,
        addons: [],
      },
    ] as unknown as TourOptionViewModel[];
    const offer = resolvePdpLowestOptionOffer({
      vm: { ...vm, options } as TourPdpViewModel,
      counts: { adult: 2, child: 1, infant: 0, hours: 1 },
      selectedDate: '2026-05-20',
      selectedLanguage: 'English',
      availabilityChecked: true,
      optionAvailability: {
        'blocked-cheap': { status: 'blocked', availableSlots: 0, note: null },
        'available-mid': { status: 'available', availableSlots: 10, note: null },
        'available-expensive': { status: 'available', availableSlots: 10, note: null },
      },
    });

    expect(offer?.option.id).toBe('available-mid');
    expect(offer?.display.totalPrice).toBe(210);
  });
});
