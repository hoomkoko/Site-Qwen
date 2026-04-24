import { z } from 'zod';

export interface PhoneCountry {
  iso2: string;
  flag: string;
  label: string;
  dialCode: string;
  nationalPrefix?: string;
  minDigits: number;
  maxDigits: number;
}

export const CHECKOUT_PHONE_COUNTRIES: PhoneCountry[] = [
  {
    iso2: 'TR',
    flag: '🇹🇷',
    label: 'Turkey',
    dialCode: '+90',
    nationalPrefix: '5',
    minDigits: 10,
    maxDigits: 10,
  },
  { iso2: 'US', flag: '🇺🇸', label: 'United States', dialCode: '+1', minDigits: 10, maxDigits: 10 },
  {
    iso2: 'GB',
    flag: '🇬🇧',
    label: 'United Kingdom',
    dialCode: '+44',
    minDigits: 10,
    maxDigits: 11,
  },
  { iso2: 'DE', flag: '🇩🇪', label: 'Germany', dialCode: '+49', minDigits: 7, maxDigits: 13 },
  { iso2: 'FR', flag: '🇫🇷', label: 'France', dialCode: '+33', minDigits: 9, maxDigits: 9 },
  { iso2: 'NL', flag: '🇳🇱', label: 'Netherlands', dialCode: '+31', minDigits: 9, maxDigits: 9 },
  {
    iso2: 'AE',
    flag: '🇦🇪',
    label: 'United Arab Emirates',
    dialCode: '+971',
    minDigits: 8,
    maxDigits: 9,
  },
  { iso2: 'SA', flag: '🇸🇦', label: 'Saudi Arabia', dialCode: '+966', minDigits: 8, maxDigits: 9 },
  { iso2: 'RU', flag: '🇷🇺', label: 'Russia', dialCode: '+7', minDigits: 10, maxDigits: 10 },
];

export const DEFAULT_CHECKOUT_PHONE_COUNTRY = CHECKOUT_PHONE_COUNTRIES[0]!;

export function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

export function findPhoneCountry(iso2: string | null | undefined) {
  return (
    CHECKOUT_PHONE_COUNTRIES.find((country) => country.iso2 === iso2) ??
    DEFAULT_CHECKOUT_PHONE_COUNTRY
  );
}

export function normalizePhoneInput(country: PhoneCountry, nationalNumber: string) {
  const digits = digitsOnly(nationalNumber);
  return digits ? `${country.dialCode} ${digits}` : '';
}

export function parseCheckoutPhone(value: string) {
  const trimmed = value.trim();
  const country =
    CHECKOUT_PHONE_COUNTRIES.find((candidate) => trimmed.startsWith(`${candidate.dialCode} `)) ??
    CHECKOUT_PHONE_COUNTRIES.find((candidate) =>
      digitsOnly(trimmed).startsWith(candidate.dialCode.replace('+', ''))
    ) ??
    DEFAULT_CHECKOUT_PHONE_COUNTRY;
  const dialDigits = country.dialCode.replace('+', '');
  const rawDigits = digitsOnly(trimmed);
  const nationalNumber = rawDigits.startsWith(dialDigits)
    ? rawDigits.slice(dialDigits.length)
    : rawDigits;

  return { country, nationalNumber };
}

export function isValidNormalizedPhone(value: string) {
  const { country, nationalNumber } = parseCheckoutPhone(value);
  const normalized = normalizePhoneInput(country, nationalNumber);

  return (
    value.trim() === normalized &&
    nationalNumber.length >= country.minDigits &&
    nationalNumber.length <= country.maxDigits
  );
}

export const checkoutPhoneSchema = z
  .string()
  .min(3, 'Phone number is too short')
  .max(30)
  .refine(isValidNormalizedPhone, {
    message: 'Phone number does not match the expected format for the selected country',
  });
