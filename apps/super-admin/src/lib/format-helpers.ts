/**
 * Shared formatting utilities for the super-admin workspace.
 */

/**
 * Formats a byte count into a human-readable file size string.
 * Handles bytes, kilobytes, and megabytes correctly (no "0 KB" for small files).
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DEFAULT_CURRENCY_CODE = 'TRY';
const DEFAULT_NUMBER_LOCALE = 'en-US';
const DEFAULT_DATE_LOCALE = 'en-GB';
const SEALAND_TIME_ZONE = 'Europe/Istanbul';

const CURRENCY_ALIASES = new Map<string, string>([
  ['TL', 'TRY'],
  ['TRL', 'TRY'],
  ['TURKISH LIRA', 'TRY'],
  ['TURKISH LIRAS', 'TRY'],
  ['TURKISH LIRA (TRY)', 'TRY'],
  ['₺', 'TRY'],
]);

/**
 * Normalizes stored currency values before they reach Intl.NumberFormat.
 * Historical tour drafts may contain display labels such as "TL"; Intl expects
 * ISO 4217 codes and throws during Server Component render otherwise.
 */
export function normalizeCurrencyCode(value: string | null | undefined): string {
  const normalized = value?.trim().toUpperCase() ?? '';
  const candidate = CURRENCY_ALIASES.get(normalized) ?? normalized;

  if (!candidate) {
    return DEFAULT_CURRENCY_CODE;
  }

  try {
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: candidate,
      maximumFractionDigits: 0,
    }).format(0);
    return candidate;
  } catch {
    return DEFAULT_CURRENCY_CODE;
  }
}

export function formatCurrencyAmount(amount: number, currency?: string | null): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: normalizeCurrencyCode(currency),
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function formatInteger(value: number | null | undefined): string {
  const safeValue = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(DEFAULT_NUMBER_LOCALE, {
    maximumFractionDigits: 0,
  }).format(safeValue);
}

function toDate(value: Date | number | string | null | undefined): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number' || typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

export function formatSeaLandDate(
  value: Date | number | string | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toDate(value);
  if (!date) return '-';

  return new Intl.DateTimeFormat(DEFAULT_DATE_LOCALE, {
    timeZone: SEALAND_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...options,
  }).format(date);
}

export function formatSeaLandDateTime(value: Date | number | string | null | undefined): string {
  const date = toDate(value);
  if (!date) return '-';

  return new Intl.DateTimeFormat(DEFAULT_DATE_LOCALE, {
    timeZone: SEALAND_TIME_ZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
