'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { State } from '@/lib/state';
import { formatPrice as fp, fetchLiveRates, getSupportedCurrencies } from '@/lib/currency';

interface CurrencyContextType {
  currency: string;
  setCurrency: (c: string) => void;
  formatPrice: (eurAmount: number) => string;
  currencies: string[];
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState('EUR');

  useEffect(() => {
    setCurrencyState(State.getCurrency());
    fetchLiveRates();
    const handler = (e: Event) => setCurrencyState((e as CustomEvent).detail);
    window.addEventListener('currencyChange', handler);
    return () => window.removeEventListener('currencyChange', handler);
  }, []);

  const setCurrency = useCallback((c: string) => {
    State.setCurrency(c);
    setCurrencyState(c);
  }, []);

  const formatPrice = useCallback((eurAmount: number) => fp(eurAmount, currency), [currency]);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice, currencies: getSupportedCurrencies() }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
}
