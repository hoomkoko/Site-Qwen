import { describe, expect, it } from 'vitest';

import {
  getCheckoutItemGuestCount,
  getPickupCoordinateAnswers,
  getPickupSystemQuestions,
  hasRequiredPickupBookingAnswers,
  normalizeCheckoutCartItem,
  normalizeCheckoutOption,
  PICKUP_LATITUDE_ANSWER,
  PICKUP_LONGITUDE_ANSWER,
} from '@/lib/checkout';

describe('normalizeCheckoutOption', () => {
  it('returns undefined for empty option values', () => {
    expect(normalizeCheckoutOption()).toBeUndefined();
    expect(normalizeCheckoutOption(null)).toBeUndefined();
    expect(normalizeCheckoutOption('   ')).toBeUndefined();
    expect(normalizeCheckoutOption({ id: 'option-1' })).toBeUndefined();
  });

  it('normalizes string option labels', () => {
    expect(normalizeCheckoutOption('  Morning Tour  ')).toEqual({
      label: 'Morning Tour',
    });
  });

  it('normalizes object options and trims id/label', () => {
    expect(
      normalizeCheckoutOption({
        id: '  option-1  ',
        label: '  English Guide  ',
        pricingType: 'PER_PERSON',
        price: 150,
        childPrice: 0,
        infantPrice: null,
        discountPct: 10,
      })
    ).toEqual({
      id: 'option-1',
      label: 'English Guide',
      pricingType: 'PER_PERSON',
      price: 150,
      childPrice: 0,
      infantPrice: null,
      discountPct: 10,
    });
  });
});

describe('normalizeCheckoutCartItem', () => {
  it('normalizes checkout item fields and guest counts', () => {
    const item = normalizeCheckoutCartItem(
      {
        cartId: 101,
        tourId: 555,
        title: 'Bosphorus Sunset Cruise',
        image: '/images/sunset.jpg',
        slug: 'bosphorus-sunset-cruise',
        price: 120,
        total: Number.NaN,
        date: '2026-05-01',
        time: '18:00',
        language: 'en',
        option: { id: '  opt-1 ', label: '  VIP Deck ' },
        addons: ['hotel_pickup', '', 'tea'],
        bookingAnswers: { dietary: 'vegetarian' },
        pricingType: 'PER_HOUR',
        hours: 2,
        adultCount: 2,
        childCount: 1,
        infantCount: -2,
      },
      'fallback-item-id'
    );

    expect(item).toEqual({
      id: '101',
      cartId: '101',
      tourId: '555',
      title: 'Bosphorus Sunset Cruise',
      image: '/images/sunset.jpg',
      slug: 'bosphorus-sunset-cruise',
      price: 120,
      total: 120,
      date: '2026-05-01',
      time: '18:00',
      language: 'en',
      option: { id: 'opt-1', label: 'VIP Deck' },
      addons: ['hotel_pickup', 'tea'],
      bookingAnswers: { dietary: 'vegetarian' },
      pricingType: 'PER_HOUR',
      hours: 2,
      adultCount: 2,
      childCount: 1,
      infantCount: 0,
    });
  });

  it('falls back to id/fallback id and default values when fields are missing', () => {
    const item = normalizeCheckoutCartItem({
      id: 'local-id',
      price: 90,
    });

    expect(item.id).toBe('local-id');
    expect(item.cartId).toBe('local-id');
    expect(item.tourId).toBe('local-id');
    expect(item.adultCount).toBe(1);
    expect(item.childCount).toBe(0);
    expect(item.infantCount).toBe(0);
    expect(item.pricingType).toBe('PER_PERSON');
    expect(item.hours).toBe(0);
    expect(item.option).toBeUndefined();
    expect(item.addons).toEqual([]);
    expect(item.bookingAnswers).toEqual({});
    expect(item.total).toBe(90);
  });

  it('keeps provided total when it is a finite number', () => {
    const item = normalizeCheckoutCartItem({
      id: 'line-1',
      tourId: 'tour-1',
      price: 120,
      total: 250,
    });

    expect(item.price).toBe(120);
    expect(item.total).toBe(250);
  });
});

describe('getCheckoutItemGuestCount', () => {
  it('returns the sum of adult, child, and infant counts', () => {
    expect(
      getCheckoutItemGuestCount({
        adultCount: 2,
        childCount: 1,
        infantCount: 1,
      })
    ).toBe(4);
  });

  it('treats missing counts as zero', () => {
    expect(getCheckoutItemGuestCount({})).toBe(0);
  });
});

describe('pickup checkout questions', () => {
  it('adds hotel questions only for pickup-enabled options', () => {
    expect(getPickupSystemQuestions({ label: 'Pickup', pickupEnabled: true })).toEqual([
      'Hotel Name',
      'Hotel Address',
    ]);
    expect(getPickupSystemQuestions({ label: 'Meeting point', pickupEnabled: false })).toEqual([]);
    expect(getPickupSystemQuestions()).toEqual([]);
  });

  it('requires hotel name and hotel address answers for pickup bookings', () => {
    expect(
      hasRequiredPickupBookingAnswers({
        'Hotel Name': 'Pera Palace',
        'Hotel Address': 'Mesrutiyet Cd. No:52',
      })
    ).toBe(true);
    expect(hasRequiredPickupBookingAnswers({ 'Hotel Name': 'Pera Palace' })).toBe(false);
  });

  it('normalizes pickup geofence and coordinate answers', () => {
    const item = normalizeCheckoutCartItem({
      tourId: 'tour-1',
      title: 'Bosphorus',
      option: {
        id: 'option-1',
        label: 'Hotel pickup',
        pickupEnabled: true,
        pickupGeofence: {
          type: 'circle',
          center: { lat: '41.0082', lng: '28.9784' },
          radiusMeters: '650',
        },
      },
      bookingAnswers: {
        [PICKUP_LATITUDE_ANSWER]: '41.0083',
        [PICKUP_LONGITUDE_ANSWER]: '28.9785',
      },
    });

    expect(item.option?.pickupGeofence).toEqual({
      type: 'circle',
      center: { lat: 41.0082, lng: 28.9784 },
      radiusMeters: 650,
    });
    expect(getPickupCoordinateAnswers(item.bookingAnswers)).toEqual({
      lat: 41.0083,
      lng: 28.9785,
    });
  });
});
