let EXCHANGE_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.09,
  TRY: 34.2,
  GBP: 0.84,
};

const SYMBOLS: Record<string, string> = {
  EUR: '€',
  USD: '$',
  TRY: '₺',
  GBP: '£',
};

export async function fetchLiveRates() {
  try {
    const response = await fetch('/api/rates');
    const data = await response.json();
    if (data?.data?.rates) {
      const rates = data.data.rates as Record<string, number>;
      EXCHANGE_RATES = {
        EUR: 1,
        USD: rates.USD || 1.09,
        TRY: rates.TRY || 34.2,
        GBP: rates.GBP || 0.84,
      };
    }
  } catch {
    // Rate fetch failed silently — using internal fallbacks
  }
}

export function formatPrice(eurAmount: number, targetCurrency = 'EUR'): string {
  const rate = EXCHANGE_RATES[targetCurrency] || 1;
  const amount = eurAmount * rate;
  const symbol = SYMBOLS[targetCurrency] || '€';

  if (targetCurrency === 'TRY') {
    return `${Math.round(amount)} ${symbol}`;
  }
  return `${symbol}${amount.toFixed(0)}`;
}

export function getSymbol(currency: string): string {
  return SYMBOLS[currency] || '€';
}

export function getSupportedCurrencies(): string[] {
  return Object.keys(SYMBOLS);
}

