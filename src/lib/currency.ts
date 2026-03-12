import { State } from './state';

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
    const response = await fetch('https://open.er-api.com/v6/latest/EUR');
    const data = await response.json();
    if (data && data.rates) {
      EXCHANGE_RATES = {
        EUR: 1,
        USD: data.rates.USD || 1.09,
        TRY: data.rates.TRY || 34.2,
        GBP: data.rates.GBP || 0.84,
      };
      console.log('SeaLand Engine: Live rates updated successfully.');
    }
  } catch {
    console.warn('SeaLand Engine: Rate fetch failed, using internal fallbacks.');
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

export function updateDOMPrices() {
  if (typeof document === 'undefined') return;
  const currency = State.getCurrency();
  document.querySelectorAll('[data-price-usd]').forEach((el) => {
    const usdAmount = parseFloat(el.getAttribute('data-price-usd') || '0');
    el.textContent = formatPrice(usdAmount, currency);
  });
}
