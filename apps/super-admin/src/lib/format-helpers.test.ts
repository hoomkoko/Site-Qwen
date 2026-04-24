import { describe, expect, it } from 'vitest';

import { formatCurrencyAmount, normalizeCurrencyCode } from './format-helpers';

describe('format-helpers', () => {
  it('normalizes historical Turkish lira labels to an Intl-safe currency code', () => {
    expect(normalizeCurrencyCode('TL')).toBe('TRY');
    expect(normalizeCurrencyCode('₺')).toBe('TRY');
    expect(normalizeCurrencyCode('not-a-currency')).toBe('TRY');
  });

  it('formats currency amounts without throwing for invalid stored currency values', () => {
    expect(() => formatCurrencyAmount(120, 'TL')).not.toThrow();
    expect(formatCurrencyAmount(120, 'TL')).toBe(formatCurrencyAmount(120, 'TRY'));
  });
});
