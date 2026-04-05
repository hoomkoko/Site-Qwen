'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import {
  formatPrice as fp,
  fetchLiveRates,
  getClientLocale,
  getSupportedCurrencies,
} from '@/lib/currency';

const CURRENCY_KEY = 'sealand_currency';

interface CurrencyContextType {
  currency: string;
  setCurrency: (c: string) => void;
  formatPrice: (eurAmount: number) => string;
  currencies: string[];
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState(() => {
    if (typeof window === 'undefined') return 'EUR';
    return localStorage.getItem(CURRENCY_KEY) || 'EUR';
  });

  useEffect(() => {
    void fetchLiveRates();
  }, []);

  const setCurrency = useCallback((c: string) => {
    localStorage.setItem(CURRENCY_KEY, c);
    setCurrencyState(c);
  }, []);

  const formatPrice = useCallback(
    (eurAmount: number) => fp(eurAmount, currency, getClientLocale()),
    [currency]
  );

  return (
    <CurrencyContext.Provider
      value={{ currency, setCurrency, formatPrice, currencies: getSupportedCurrencies() }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
}
