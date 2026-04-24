import { describe, expect, it } from 'vitest';

import { calculatePdpBookingTotal } from './pdp-booking';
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
    } as TourOptionViewModel;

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
    } as TourOptionViewModel;

    const total = calculatePdpBookingTotal({
      vm,
      option,
      counts: { adult: 4, child: 2, infant: 0, hours: 1 },
      selectedAddons: ['photo'],
    });

    expect(total).toEqual({ totalPrice: 325, addonsTotal: 25 });
  });
});
