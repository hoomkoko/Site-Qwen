const EXCHANGE_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.09,
  TRY: 34.2,
  GBP: 0.84,
};

const SYMBOLS: Record<string, string> = {
  EUR: '\u20AC',
  USD: '$',
  TRY: '\u20BA',
  GBP: '\u00A3',
};

const LOCALE_BY_LANGUAGE: Record<string, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  ru: 'ru-RU',
  es: 'es-ES',
  fr: 'fr-FR',
};

export async function fetchLiveRates() {
  try {
    const response = await fetch('/api/rates');
    const data = await response.json();

    if (data?.data?.rates) {
      const rates = data.data.rates as Record<string, number>;

      EXCHANGE_RATES.EUR = 1;
      EXCHANGE_RATES.USD = rates.USD || 1.09;
      EXCHANGE_RATES.TRY = rates.TRY || 34.2;
      EXCHANGE_RATES.GBP = rates.GBP || 0.84;
    }
  } catch {
    // Rate fetch failed silently; keep the local fallbacks.
  }
}

export function resolveLocale(localeOrLanguage = 'en-US'): string {
  const normalized = localeOrLanguage.trim();

  if (!normalized) return 'en-US';
  if (normalized.includes('-')) return normalized;

  return LOCALE_BY_LANGUAGE[normalized.toLowerCase()] || 'en-US';
}

export function getClientLocale(): string {
  if (typeof document !== 'undefined') {
    const documentLocale = document.documentElement.lang?.trim();
    if (documentLocale) return resolveLocale(documentLocale);
  }

  if (typeof navigator !== 'undefined') {
    const navigatorLocale = navigator.languages?.find(Boolean) || navigator.language;
    if (navigatorLocale) return resolveLocale(navigatorLocale);
  }

  return 'en-US';
}

export function formatPrice(eurAmount: number, targetCurrency = 'EUR', locale = 'en-US'): string {
  const rate = EXCHANGE_RATES[targetCurrency] || 1;
  const amount = Number.isFinite(eurAmount) ? eurAmount * rate : 0;

  return new Intl.NumberFormat(resolveLocale(locale), {
    style: 'currency',
    currency: targetCurrency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getSymbol(currency: string): string {
  return SYMBOLS[currency] || 'EUR';
}

export function getSupportedCurrencies(): string[] {
  return Object.keys(SYMBOLS);
}
