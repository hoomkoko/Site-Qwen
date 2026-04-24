import { describe, it, expect } from 'vitest';
import {
  calculateBookingPrice,
  calculateCheckoutItemSubtotal,
  calculatePromoDiscount,
  calculateCheckoutQuote,
  allocateQuoteAcrossItems,
} from '@/lib/pricing';

// ─── calculateBookingPrice ────────────────────────────────────────────────────

describe('calculateBookingPrice', () => {
  const tourPerPerson = {
    price: 100,
    pricingType: 'PER_PERSON',
    adultPrice: 120,
    childPrice: 60,
  };

  it('calculates per-person pricing with explicit adult and child prices', () => {
    expect(calculateBookingPrice(tourPerPerson, 2, 1)).toBe(300); // 2*120 + 1*60
  });

  it('falls back to tour.price for adult price when adultPrice is null', () => {
    const tour = { ...tourPerPerson, adultPrice: null };
    expect(calculateBookingPrice(tour, 2, 0)).toBe(200); // 2*100
  });

  it('falls back to tour.price * 0.5 for child price when childPrice is null', () => {
    const tour = { ...tourPerPerson, childPrice: null };
    expect(calculateBookingPrice(tour, 0, 2)).toBe(100); // 2*(100*0.5)
  });

  it('returns tour.price for non-PER_PERSON pricing regardless of counts', () => {
    const tour = { price: 500, pricingType: 'FLAT', adultPrice: 200, childPrice: 100 };
    expect(calculateBookingPrice(tour, 5, 5)).toBe(500);
  });

  it('returns tour.price for null pricingType', () => {
    const tour = { price: 250, pricingType: null, adultPrice: null, childPrice: null };
    expect(calculateBookingPrice(tour, 3, 2)).toBe(250);
  });

  it('handles zero adults and zero children', () => {
    expect(calculateBookingPrice(tourPerPerson, 0, 0)).toBe(0);
  });
});

describe('calculateCheckoutItemSubtotal', () => {
  it('uses selected option prices and discounts for checkout/cart totals', () => {
    const tour = {
      price: 100,
      pricingType: 'PER_PERSON',
      adultPrice: 100,
      childPrice: 50,
    };

    expect(
      calculateCheckoutItemSubtotal(tour, {
        adultCount: 2,
        childCount: 1,
        option: {
          pricingType: 'PER_PERSON',
          price: 200,
          childPrice: 0,
          discountPct: 25,
        },
      })
    ).toBe(300);
  });

  it('uses persisted hours for hourly option pricing', () => {
    const tour = {
      price: 100,
      pricingType: 'PER_PERSON',
      adultPrice: 100,
      childPrice: 50,
    };

    expect(
      calculateCheckoutItemSubtotal(tour, {
        hours: 3,
        option: {
          pricingType: 'PER_HOUR',
          price: 80,
          discountPct: 10,
        },
      })
    ).toBe(216);
  });
});

// ─── calculatePromoDiscount ───────────────────────────────────────────────────

describe('calculatePromoDiscount', () => {
  it('returns 0 when promo is null', () => {
    expect(calculatePromoDiscount(100, null)).toBe(0);
  });

  it('returns 0 when promo is undefined', () => {
    expect(calculatePromoDiscount(100, undefined)).toBe(0);
  });

  it('returns 0 when subtotal is 0', () => {
    expect(calculatePromoDiscount(0, { discountType: 'PERCENT', discountValue: 10 })).toBe(0);
  });

  it('calculates PERCENT discount correctly', () => {
    expect(calculatePromoDiscount(200, { discountType: 'PERCENT', discountValue: 10 })).toBe(20);
  });

  it('calculates PERCENTAGE discount correctly (alias)', () => {
    expect(calculatePromoDiscount(200, { discountType: 'PERCENTAGE', discountValue: 15 })).toBe(30);
  });

  it('calculates flat discount correctly', () => {
    expect(calculatePromoDiscount(200, { discountType: 'FIXED', discountValue: 50 })).toBe(50);
  });

  it('caps flat discount at subtotal', () => {
    expect(calculatePromoDiscount(30, { discountType: 'FIXED', discountValue: 50 })).toBe(30);
  });

  it('handles missing discountType as flat discount', () => {
    expect(calculatePromoDiscount(100, { discountValue: 25 })).toBe(25);
  });
});

// ─── calculateCheckoutQuote ───────────────────────────────────────────────────

describe('calculateCheckoutQuote', () => {
  it('calculates totals with no promo', () => {
    const quote = calculateCheckoutQuote(100);
    expect(quote.subtotal).toBe(100);
    expect(quote.promoDiscount).toBe(0);
    expect(quote.tax).toBe(8); // 100 * 0.08
    expect(quote.total).toBe(108);
  });

  it('applies percent promo before tax', () => {
    const quote = calculateCheckoutQuote(200, { discountType: 'PERCENT', discountValue: 10 });
    expect(quote.subtotal).toBe(200);
    expect(quote.promoDiscount).toBe(20);
    expect(quote.tax).toBe(14.4); // 180 * 0.08
    expect(quote.total).toBe(194.4);
  });

  it('clamps negative subtotals to 0', () => {
    const quote = calculateCheckoutQuote(-50);
    expect(quote.subtotal).toBe(0);
    expect(quote.total).toBe(0);
  });

  it('ensures promo does not exceed subtotal', () => {
    const quote = calculateCheckoutQuote(30, { discountType: 'FIXED', discountValue: 200 });
    expect(quote.promoDiscount).toBe(30);
    expect(quote.total).toBe(0);
  });

  it('rounds to 2 decimal places', () => {
    const quote = calculateCheckoutQuote(99.99, { discountType: 'PERCENT', discountValue: 10 });
    expect(quote.promoDiscount).toBe(10); // 99.99 * 0.1 = 9.999 → 10.00
    expect(Number.isFinite(quote.total)).toBe(true);
  });
});

// ─── allocateQuoteAcrossItems ─────────────────────────────────────────────────

describe('allocateQuoteAcrossItems', () => {
  it('returns equal allocations for equal line subtotals', () => {
    const quote = calculateCheckoutQuote(200);
    const allocations = allocateQuoteAcrossItems([100, 100], quote);
    expect(allocations).toHaveLength(2);
    expect(allocations[0].subtotal).toBe(100);
    expect(allocations[1].subtotal).toBe(100);
  });

  it('allocates totals that sum to the original quote total', () => {
    const quote = calculateCheckoutQuote(300, { discountType: 'PERCENT', discountValue: 10 });
    const allocations = allocateQuoteAcrossItems([100, 100, 100], quote);
    const sumTotal = allocations.reduce((s, a) => s + a.total, 0);
    expect(Math.abs(sumTotal - quote.total)).toBeLessThan(0.02); // penny rounding okay
  });

  it('handles empty line items', () => {
    const quote = calculateCheckoutQuote(0);
    expect(allocateQuoteAcrossItems([], quote)).toEqual([]);
  });

  it('assigns entire amount to first item when all weights are 0', () => {
    const quote = calculateCheckoutQuote(100);
    const allocations = allocateQuoteAcrossItems([0, 0], quote);
    const sumSubtotal = allocations.reduce((s, a) => s + a.subtotal, 0);
    expect(sumSubtotal).toBeCloseTo(quote.subtotal, 2);
  });
});
