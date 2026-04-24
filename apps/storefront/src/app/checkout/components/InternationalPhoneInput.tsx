'use client';

import { useMemo, useState } from 'react';

import {
  CHECKOUT_PHONE_COUNTRIES,
  findPhoneCountry,
  normalizePhoneInput,
  parseCheckoutPhone,
} from '@/lib/phone-validation';

interface InternationalPhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
}

export function InternationalPhoneInput({
  value,
  onChange,
  id = 'checkout-phone',
  required = false,
}: InternationalPhoneInputProps) {
  const parsed = useMemo(() => parseCheckoutPhone(value), [value]);
  const [countryIso, setCountryIso] = useState(parsed.country.iso2);
  const selectedCountry = value.trim().length > 0 ? parsed.country : findPhoneCountry(countryIso);
  const nationalNumber = parsed.nationalNumber;

  function commit(nextCountryIso: string, nextNationalNumber: string) {
    const nextCountry = findPhoneCountry(nextCountryIso);
    const nextValue = normalizePhoneInput(nextCountry, nextNationalNumber);
    onChange(nextValue);
  }

  return (
    <div className="co-phone-input">
      <label className="sr-only" htmlFor={`${id}-country`}>
        Phone country code
      </label>
      <select
        id={`${id}-country`}
        className="co-phone-country"
        value={selectedCountry.iso2}
        onChange={(event) => {
          setCountryIso(event.target.value);
          commit(event.target.value, nationalNumber);
        }}
        aria-label="Phone country code"
      >
        {CHECKOUT_PHONE_COUNTRIES.map((country) => (
          <option key={country.iso2} value={country.iso2}>
            {country.flag} {country.dialCode}
          </option>
        ))}
      </select>
      <input
        id={id}
        className="co-input co-phone-number"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={nationalNumber}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '');
          commit(selectedCountry.iso2, digits);
        }}
        placeholder={
          selectedCountry.nationalPrefix
            ? `${selectedCountry.nationalPrefix}${'0'.repeat(Math.max(0, selectedCountry.minDigits - 1))}`
            : 'Phone number'
        }
        required={required}
      />
    </div>
  );
}
